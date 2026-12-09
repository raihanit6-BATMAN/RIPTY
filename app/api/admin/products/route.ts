import { NextResponse } from "next/server";
import { prisma } from "@/src/lib/prisma";
import { getAdminSession } from "@/src/lib/adminAuth";
import { productInputSchema } from "@/src/lib/adminValidators";
import { revalidateStorefront } from "@/src/lib/revalidateStorefront";

function makeShortNumericBarcode(seed = 0) {
  const yy = String(new Date().getFullYear()).slice(-2);
  const rand = String(Math.floor(100000 + Math.random() * 899999));
  const tail = String((Date.now() + seed) % 100).padStart(2, "0");
  return `${yy}${rand}${tail}`;
}

export async function GET(request: Request) {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const q = searchParams.get("q")?.trim();
  const categoryId = searchParams.get("categoryId")?.trim();
  const collectionId = searchParams.get("collectionId")?.trim();
  const gender = searchParams.get("gender")?.trim();

  const products = await prisma.product.findMany({
    where: {
      ...(q
        ? {
            OR: [
              { name: { contains: q, mode: "insensitive" } },
              { brand: { contains: q, mode: "insensitive" } },
              { slug: { contains: q, mode: "insensitive" } },
              { batchCode: { contains: q, mode: "insensitive" } },
            ],
          }
        : {}),
      ...(categoryId ? { categoryId } : {}),
      ...(collectionId ? { collectionId } : {}),
      ...(gender === "MEN" || gender === "WOMEN" || gender === "UNISEX"
        ? { gender }
        : {}),
    },
    include: {
      category: { select: { id: true, name: true, slug: true } },
      collection: { select: { id: true, name: true, slug: true } },
      variants: true,
    },
    orderBy: { createdAt: "desc" },
  });

  return NextResponse.json({ products });
}

export async function POST(request: Request) {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await request.json();
    const parsed = productInputSchema.safeParse(body);
    if (!parsed.success) {
      const firstIssue = parsed.error.issues[0];
      const field = firstIssue?.path?.join(".");
      return NextResponse.json(
        {
          error: firstIssue?.message
            ? `${firstIssue.message}${field ? ` (${field})` : ""}`
            : "Please check required product fields",
        },
        { status: 400 }
      );
    }

    const { variants, ...productData } = parsed.data;

    // Verify category exists to give clear message
    const categoryExists = await prisma.category.findUnique({
      where: { id: productData.categoryId },
      select: { id: true },
    });
    if (!categoryExists) {
      return NextResponse.json(
        { error: "Please select a valid category before saving." },
        { status: 400 }
      );
    }

    // 1. Auto-deduplicate slug server-side (never reject valid products on slug clash)
    let uniqueSlug = productData.slug;
    const slugCollision = await prisma.product.findUnique({
      where: { slug: uniqueSlug },
      select: { id: true },
    });
    if (slugCollision) {
      uniqueSlug = `${productData.slug}-${String(Date.now()).slice(-4)}`;
    }

    // 2. Auto-deduplicate SKU & Code-128 numeric barcode across all variants
    const existingVariants = await prisma.productVariant.findMany({
      select: { sku: true, barcode: true },
    });
    const usedSkus = new Set(existingVariants.map((v) => v.sku.toUpperCase()));
    const usedBarcodes = new Set(
      existingVariants.map((v) => v.barcode.toUpperCase())
    );

    const safeVariants = variants.map((v, idx) => {
      let sku = v.sku.trim();
      if (!sku || usedSkus.has(sku.toUpperCase())) {
        const suffix = String(Date.now()).slice(-4) + String(idx + 1);
        sku = `${sku || "DRV-VAR"}-${suffix}`;
      }
      usedSkus.add(sku.toUpperCase());

      let barcode = v.barcode.trim();
      if (!barcode || usedBarcodes.has(barcode.toUpperCase())) {
        do {
          barcode = makeShortNumericBarcode(idx);
        } while (usedBarcodes.has(barcode.toUpperCase()));
      }
      usedBarcodes.add(barcode.toUpperCase());

      return {
        option1Value: v.option1Value || null,
        option2Value: v.option2Value || null,
        colorHex: v.colorHex || null,
        variantImage: v.variantImage || null,
        sku,
        barcode,
        costPrice: v.costPrice ?? null,
        regularPrice: v.regularPrice ?? null,
        salePrice: v.salePrice ?? null,
        stock: v.stock,
        lowStockThreshold: v.lowStockThreshold,
        batchCode: v.batchCode || productData.batchCode || null,
        isActive: v.isActive,
      };
    });

    const created = await prisma.product.create({
      data: {
        ...productData,
        slug: uniqueSlug,
        description: productData.description || null,
        brand: productData.brand || null,
        collectionId: productData.collectionId || null,
        batchCode: productData.batchCode || null,
        salePrice: productData.salePrice ?? null,
        option1Name: productData.option1Name || null,
        option2Name: productData.option2Name || null,
        variants: { create: safeVariants },
      },
      include: { variants: true },
    });

    revalidateStorefront([created.slug]);
    return NextResponse.json({ product: created }, { status: 201 });
  } catch (err) {
    console.error("[api/admin/products POST]", err);
    const message =
      err instanceof Error ? err.message : "Failed to save product.";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
