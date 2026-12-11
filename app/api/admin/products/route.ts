import { NextResponse } from "next/server";
import { prisma } from "@/src/lib/prisma";
import { getAdminSession } from "@/src/lib/adminAuth";
import { productInputSchema } from "@/src/lib/adminValidators";
import { revalidateStorefront } from "@/src/lib/revalidateStorefront";
import { getSafeErrorMessage } from "@/src/lib/safeApiError";
import {
  allocateBarcodePrefixInMemory,
  buildSerialUnitRows,
} from "@/src/lib/serialBarcodes";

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

    const { variants, colorImages, ...productData } = parsed.data;

    // Normalize per-color images & ensure main product.images always has cover photos for cards/catalogs
    const normalizedColorImages: Record<string, string[]> | null =
      colorImages && Object.keys(colorImages).length > 0
        ? Object.fromEntries(
            Object.entries(colorImages)
              .map(([k, arr]) => [k.trim(), arr.filter(Boolean)] as const)
              .filter(([k, arr]) => k.length > 0 && arr.length > 0)
          )
        : null;

    const mergedImages =
      productData.images.length > 0
        ? productData.images
        : normalizedColorImages
          ? Array.from(
              new Set(
                Object.values(normalizedColorImages)
                  .map((arr) => arr[0])
                  .filter(Boolean)
              )
            )
          : [];

    // Preload validation & uniqueness sets outside the transaction in parallel (1 round-trip!)
    const [categoryExists, slugCollision, existingVariants] = await Promise.all([
      prisma.category.findUnique({
        where: { id: productData.categoryId },
        select: { id: true },
      }),
      prisma.product.findUnique({
        where: { slug: productData.slug },
        select: { id: true },
      }),
      prisma.productVariant.findMany({
        select: { sku: true, barcode: true, barcodePrefix: true },
      }),
    ]);

    if (!categoryExists) {
      return NextResponse.json(
        { error: "Please select a valid category before saving." },
        { status: 400 }
      );
    }

    const uniqueSlug = slugCollision
      ? `${productData.slug}-${String(Date.now()).slice(-4)}`
      : productData.slug;

    // Allocate all SKUs, base barcodes, and unique numeric prefixes in memory (0 loop queries)
    const usedSkus = new Set(existingVariants.map((v) => v.sku.toUpperCase()));
    const usedBarcodes = new Set(
      existingVariants.map((v) => v.barcode.toUpperCase())
    );
    const reservedPrefixes = new Set(
      existingVariants
        .map((v) => v.barcodePrefix)
        .filter((p): p is string => Boolean(p))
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

      const barcodePrefix = allocateBarcodePrefixInMemory(reservedPrefixes);

      return {
        option1Value: v.option1Value || null,
        option2Value: v.option2Value || null,
        colorHex: v.colorHex || null,
        variantImage: v.variantImage || null,
        sku,
        barcode,
        barcodePrefix,
        nextSerial: Math.max(0, v.stock) + 1,
        costPrice: v.costPrice ?? null,
        regularPrice: v.regularPrice ?? null,
        salePrice: v.salePrice ?? null,
        stock: v.stock,
        lowStockThreshold: v.lowStockThreshold,
        batchCode: v.batchCode || productData.batchCode || null,
        isActive: v.isActive,
      };
    });

    // Ultra-fast 2-query transaction: 1 product+variants insert + 1 batch ProductUnit.createMany
    const created = await prisma.$transaction(
      async (tx) => {
        const product = await tx.product.create({
          data: {
            ...productData,
            images: mergedImages,
            colorImages:
              normalizedColorImages &&
              Object.keys(normalizedColorImages).length > 0
                ? normalizedColorImages
                : undefined,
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

        const allUnitRows = product.variants.flatMap((variant) =>
          variant.stock > 0 && variant.barcodePrefix
            ? buildSerialUnitRows(
                variant.id,
                variant.barcodePrefix,
                1,
                variant.stock
              )
            : []
        );

        if (allUnitRows.length > 0) {
          await tx.productUnit.createMany({ data: allUnitRows });
        }

        return product;
      },
      { maxWait: 10000, timeout: 25000 }
    );

    revalidateStorefront([created.slug]);
    return NextResponse.json({ product: created }, { status: 201 });
  } catch (err) {
    console.error("[api/admin/products POST]", err);
    const message = getSafeErrorMessage(err, "Failed to save product.");
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
