import { NextResponse } from "next/server";
import { prisma } from "@/src/lib/prisma";
import { getAdminSession } from "@/src/lib/adminAuth";

export async function GET(request: Request) {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const code = searchParams.get("code")?.trim();
  const q = searchParams.get("q")?.trim();

  if (code) {
    const variant = await prisma.productVariant.findFirst({
      where: {
        isActive: true,
        OR: [
          { barcode: { equals: code, mode: "insensitive" } },
          { sku: { equals: code, mode: "insensitive" } },
        ],
      },
      include: {
        product: {
          select: {
            id: true,
            name: true,
            costPrice: true,
            regularPrice: true,
            salePrice: true,
            images: true,
          },
        },
      },
    });

    if (!variant) {
      return NextResponse.json(
        { error: `Barcode "${code}" not found` },
        { status: 404 }
      );
    }

    const effectiveRegular = variant.regularPrice ?? variant.product.regularPrice;
    const effectiveSale = variant.salePrice ?? variant.product.salePrice;
    const unitPrice = effectiveSale ?? effectiveRegular;

    return NextResponse.json({
      variant: {
        id: variant.id,
        productId: variant.productId,
        productName: variant.product.name,
        variantLabel:
          [variant.option1Value, variant.option2Value]
            .filter(Boolean)
            .join(" / ") || "Default",
        sku: variant.sku,
        barcode: variant.barcode,
        stock: variant.stock,
        unitPrice,
        regularPrice: effectiveRegular,
        salePrice: effectiveSale,
      },
    });
  }

  if (q && q.length >= 1) {
    const matches = await prisma.productVariant.findMany({
      where: {
        isActive: true,
        OR: [
          { barcode: { contains: q, mode: "insensitive" } },
          { sku: { contains: q, mode: "insensitive" } },
          { product: { name: { contains: q, mode: "insensitive" } } },
        ],
      },
      include: {
        product: {
          select: {
            id: true,
            name: true,
            regularPrice: true,
            salePrice: true,
          },
        },
      },
      take: 15,
      orderBy: { stock: "desc" },
    });

    return NextResponse.json({
      variants: matches.map((v) => {
        const effectiveRegular = v.regularPrice ?? v.product.regularPrice;
        const effectiveSale = v.salePrice ?? v.product.salePrice;
        return {
          id: v.id,
          productId: v.productId,
          productName: v.product.name,
          variantLabel:
            [v.option1Value, v.option2Value].filter(Boolean).join(" / ") ||
            "Default",
          sku: v.sku,
          barcode: v.barcode,
          stock: v.stock,
          unitPrice: effectiveSale ?? effectiveRegular,
          regularPrice: effectiveRegular,
          salePrice: effectiveSale,
        };
      }),
    });
  }

  return NextResponse.json({ variants: [] });
}
