import { NextResponse } from "next/server";
import { prisma } from "@/src/lib/prisma";
import { getAdminSession } from "@/src/lib/adminAuth";
import { mintUnitsForVariant } from "@/src/lib/serialBarcodes";

/**
 * Idempotent admin endpoint that backfills unique sequential ProductUnit
 * barcodes for every existing variant where `stock > availableUnitsCount`.
 * Never duplicates any existing barcode or resets `nextSerial`.
 */
export async function POST() {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const summary = await prisma.$transaction(async (tx) => {
      const variants = await tx.productVariant.findMany({
        select: {
          id: true,
          stock: true,
          barcodePrefix: true,
          _count: {
            select: {
              units: { where: { status: "AVAILABLE" } },
            },
          },
        },
        orderBy: { id: "asc" },
      });

      const reservedPrefixes = new Set(
        variants
          .map((v) => v.barcodePrefix)
          .filter((p): p is string => Boolean(p))
      );

      let variantsUpdated = 0;
      let unitsCreated = 0;

      for (const v of variants) {
        const missing = Math.max(0, v.stock - v._count.units);
        if (missing > 0 || !v.barcodePrefix) {
          const minted = await mintUnitsForVariant(
            tx,
            v.id,
            missing,
            reservedPrefixes
          );
          variantsUpdated += 1;
          unitsCreated += minted.createdBarcodes.length;
        }
      }

      return { variantsUpdated, unitsCreated };
    });

    return NextResponse.json({
      ...summary,
      message:
        summary.unitsCreated > 0
          ? `Generated ${summary.unitsCreated} unique serialized barcode(s) across ${summary.variantsUpdated} variant(s).`
          : "All in-stock units already have unique serialized barcodes.",
    });
  } catch (err) {
    console.error("[api/admin/barcodes/backfill-units POST]", err);
    return NextResponse.json(
      { error: "Failed to backfill serialized barcode units" },
      { status: 500 }
    );
  }
}
