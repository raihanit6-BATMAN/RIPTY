import { NextResponse } from "next/server";
import { prisma } from "@/src/lib/prisma";
import { getAdminSession } from "@/src/lib/adminAuth";

/**
 * Returns products, their variants, and every AVAILABLE ProductUnit (ordered by serialNumber)
 * so `/admin/barcodes` prints 1 unique serialized sticker per physical piece.
 */
export async function GET() {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const products = await prisma.product.findMany({
    select: {
      id: true,
      name: true,
      regularPrice: true,
      salePrice: true,
      variants: {
        where: { isActive: true },
        select: {
          id: true,
          option1Value: true,
          option2Value: true,
          sku: true,
          barcode: true,
          barcodePrefix: true,
          nextSerial: true,
          regularPrice: true,
          salePrice: true,
          stock: true,
          units: {
            where: { status: "AVAILABLE" },
            select: {
              id: true,
              serialNumber: true,
              barcode: true,
              printedAt: true,
              createdAt: true,
            },
            orderBy: { serialNumber: "asc" },
          },
        },
        orderBy: { sku: "asc" },
      },
    },
    orderBy: { createdAt: "desc" },
  });

  let totalAvailableUnits = 0;
  let totalUnprintedUnits = 0;
  let variantsNeedingBackfill = 0;
  let unitsNeedingBackfill = 0;

  for (const p of products) {
    for (const v of p.variants) {
      totalAvailableUnits += v.units.length;
      totalUnprintedUnits += v.units.filter((u) => !u.printedAt).length;
      const missing = Math.max(0, v.stock - v.units.length);
      if (missing > 0) {
        variantsNeedingBackfill += 1;
        unitsNeedingBackfill += missing;
      }
    }
  }

  return NextResponse.json({
    products,
    summary: {
      totalAvailableUnits,
      totalUnprintedUnits,
      variantsNeedingBackfill,
      unitsNeedingBackfill,
    },
  });
}
