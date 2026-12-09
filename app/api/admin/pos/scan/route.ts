import { NextResponse } from "next/server";
import { prisma } from "@/src/lib/prisma";
import { getAdminSession } from "@/src/lib/adminAuth";

function resolveVariantImage(
  variantImage: string | null,
  productImages: unknown
): string | null {
  if (variantImage) return variantImage;
  if (Array.isArray(productImages)) {
    const first = productImages.find((x): x is string => typeof x === "string");
    if (first) return first;
  }
  return null;
}

const variantProductSelect = {
  id: true,
  name: true,
  categoryId: true,
  category: { select: { name: true } },
  regularPrice: true,
  salePrice: true,
  images: true,
} as const;

function formatVariantDto(v: {
  id: string;
  productId: string;
  option1Value: string | null;
  option2Value: string | null;
  sku: string;
  barcode: string;
  stock: number;
  regularPrice: number | null;
  salePrice: number | null;
  variantImage: string | null;
  product: {
    id: string;
    name: string;
    categoryId: string;
    category?: { name: string };
    regularPrice: number;
    salePrice: number | null;
    images: unknown;
  };
}) {
  const effectiveRegular = v.regularPrice ?? v.product.regularPrice;
  const effectiveSale = v.salePrice ?? v.product.salePrice;
  return {
    id: v.id,
    productId: v.productId,
    productName: v.product.name,
    categoryName: v.product.category?.name ?? "",
    variantLabel:
      [v.option1Value, v.option2Value].filter(Boolean).join(" / ") || "Default",
    sku: v.sku,
    barcode: v.barcode,
    stock: v.stock,
    unitPrice: effectiveSale ?? effectiveRegular,
    regularPrice: effectiveRegular,
    salePrice: effectiveSale,
    image: resolveVariantImage(v.variantImage, v.product.images),
  };
}

async function buildVariantScanPayload(
  variant: Parameters<typeof formatVariantDto>[0],
  scannedUnit: { id: string; barcode: string; serialNumber: number } | null
) {
  const [siblingsRaw, relatedRaw] = await Promise.all([
    prisma.productVariant.findMany({
      where: { productId: variant.productId, isActive: true },
      include: { product: { select: variantProductSelect } },
      orderBy: { option2Value: "asc" },
    }),
    prisma.productVariant.findMany({
      where: {
        isActive: true,
        stock: { gt: 0 },
        productId: { not: variant.productId },
        product: { isActive: true },
      },
      include: { product: { select: variantProductSelect } },
      orderBy: { stock: "desc" },
      take: 18,
    }),
  ]);

  const seenProducts = new Set<string>();
  const sortedRelated = [...relatedRaw].sort((a, b) => {
    const aSame = a.product.categoryId === variant.product.categoryId ? 1 : 0;
    const bSame = b.product.categoryId === variant.product.categoryId ? 1 : 0;
    return bSame - aSame;
  });
  const related: ReturnType<typeof formatVariantDto>[] = [];
  for (const r of sortedRelated) {
    if (seenProducts.has(r.productId)) continue;
    seenProducts.add(r.productId);
    related.push(formatVariantDto(r));
    if (related.length >= 6) break;
  }

  return {
    scannedUnit,
    variant: formatVariantDto(variant),
    siblings: siblingsRaw.map(formatVariantDto),
    related,
  };
}

export async function GET(request: Request) {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const code = searchParams.get("code")?.trim();
  const q = searchParams.get("q")?.trim();
  const catalog = searchParams.get("catalog");

  // Full POS clickable catalog preload + merchant payment numbers
  if (catalog === "1") {
    const [variants, categories, settings] = await Promise.all([
      prisma.productVariant.findMany({
        where: { isActive: true, product: { isActive: true } },
        include: { product: { select: variantProductSelect } },
        orderBy: [{ stock: "desc" }, { product: { name: "asc" } }],
        take: 120,
      }),
      prisma.category.findMany({
        where: { isActive: true },
        select: { id: true, name: true },
        orderBy: { sortOrder: "asc" },
      }),
      prisma.storeSetting.findUnique({ where: { id: "default" } }),
    ]);

    return NextResponse.json({
      variants: variants.map(formatVariantDto),
      categories,
      bkashNumber: settings?.bkashNumber ?? "",
      nagadNumber: settings?.nagadNumber ?? "",
    });
  }

  // Exact scan lookup: check serialized ProductUnit FIRST, then fallback to variant barcode/SKU
  if (code) {
    const unit = await prisma.productUnit.findFirst({
      where: { barcode: { equals: code, mode: "insensitive" } },
      include: {
        variant: {
          include: { product: { select: variantProductSelect } },
        },
      },
    });

    if (unit) {
      if (unit.status === "SOLD") {
        let invoiceLabel = "";
        if (unit.orderId) {
          const order = await prisma.order.findUnique({
            where: { id: unit.orderId },
            select: { invoiceNo: true },
          });
          if (order?.invoiceNo) {
            invoiceLabel = ` — Invoice #${order.invoiceNo}`;
          }
        }
        return NextResponse.json(
          {
            error: `Already Sold${invoiceLabel}`,
            status: "SOLD",
            barcode: unit.barcode,
          },
          { status: 409 }
        );
      }

      if (unit.status === "REMOVED") {
        return NextResponse.json(
          {
            error: `This barcode unit (${unit.barcode}) is inactive/removed`,
            status: "REMOVED",
          },
          { status: 409 }
        );
      }

      if (!unit.variant.isActive) {
        return NextResponse.json(
          { error: `Variant for serial ${unit.barcode} is inactive` },
          { status: 409 }
        );
      }

      const payload = await buildVariantScanPayload(unit.variant, {
        id: unit.id,
        barcode: unit.barcode,
        serialNumber: unit.serialNumber,
      });
      return NextResponse.json(payload);
    }

    // Fallback: manual catalog card click or legacy variant barcode/SKU
    const variant = await prisma.productVariant.findFirst({
      where: {
        isActive: true,
        OR: [
          { barcode: { equals: code, mode: "insensitive" } },
          { sku: { equals: code, mode: "insensitive" } },
          { id: code },
        ],
      },
      include: { product: { select: variantProductSelect } },
    });

    if (!variant) {
      return NextResponse.json(
        { error: `Barcode "${code}" not found` },
        { status: 404 }
      );
    }

    const payload = await buildVariantScanPayload(variant, null);
    return NextResponse.json(payload);
  }

  // Live manual search
  if (q && q.length >= 1) {
    const matches = await prisma.productVariant.findMany({
      where: {
        isActive: true,
        OR: [
          { barcode: { contains: q, mode: "insensitive" } },
          { barcodePrefix: { contains: q, mode: "insensitive" } },
          { sku: { contains: q, mode: "insensitive" } },
          { product: { name: { contains: q, mode: "insensitive" } } },
          { units: { some: { barcode: { contains: q, mode: "insensitive" } } } },
        ],
      },
      include: { product: { select: variantProductSelect } },
      take: 15,
      orderBy: { stock: "desc" },
    });

    return NextResponse.json({
      variants: matches.map(formatVariantDto),
    });
  }

  return NextResponse.json({ variants: [] });
}
