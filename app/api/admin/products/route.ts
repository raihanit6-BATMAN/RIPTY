import { NextResponse } from "next/server";
import { prisma } from "@/src/lib/prisma";
import { getAdminSession } from "@/src/lib/adminAuth";
import { productInputSchema } from "@/src/lib/adminValidators";
import { revalidateStorefront } from "@/src/lib/revalidateStorefront";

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
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid product payload" },
        { status: 400 }
      );
    }

    const { variants, ...productData } = parsed.data;

    const created = await prisma.product.create({
      data: {
        ...productData,
        description: productData.description || null,
        brand: productData.brand || null,
        collectionId: productData.collectionId || null,
        batchCode: productData.batchCode || null,
        salePrice: productData.salePrice ?? null,
        option1Name: productData.option1Name || null,
        option2Name: productData.option2Name || null,
        variants: {
          create: variants.map((v) => ({
            option1Value: v.option1Value || null,
            option2Value: v.option2Value || null,
            colorHex: v.colorHex || null,
            variantImage: v.variantImage || null,
            sku: v.sku,
            barcode: v.barcode,
            costPrice: v.costPrice ?? null,
            regularPrice: v.regularPrice ?? null,
            salePrice: v.salePrice ?? null,
            stock: v.stock,
            lowStockThreshold: v.lowStockThreshold,
            batchCode: v.batchCode || productData.batchCode || null,
            isActive: v.isActive,
          })),
        },
      },
      include: { variants: true },
    });

    revalidateStorefront([created.slug]);
    return NextResponse.json({ product: created }, { status: 201 });
  } catch (err) {
    console.error("[api/admin/products POST]", err);
    return NextResponse.json(
      { error: "Failed to create product (check unique slug/SKU/barcode)" },
      { status: 400 }
    );
  }
}
