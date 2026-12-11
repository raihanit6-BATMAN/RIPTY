import { NextResponse } from "next/server";
import { prisma } from "@/src/lib/prisma";
import { getAdminSession } from "@/src/lib/adminAuth";
import { verifySameOrigin } from "@/src/lib/verifySameOrigin";
import {
  allocateBarcodePrefixInMemory,
  buildSerialUnitRows,
} from "@/src/lib/serialBarcodes";

const UNIT_BATCH_SIZE = 250;
const VARIANT_UPDATE_CHUNK = 20;

/**
 * Fast, idempotent admin endpoint that generates unique sequential ProductUnit
 * barcodes for all existing in-stock variants where `stock > availableUnitsCount`.
 * Uses in-memory prefix allocation + batched `createMany` so 800+ units complete
 * quickly on Vercel + Neon without hitting interactive transaction timeouts.
 */
export async function POST(request: Request) {
  const csrfError = verifySameOrigin(request);
  if (csrfError) return csrfError;

  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const variants = await prisma.productVariant.findMany({
      select: {
        id: true,
        stock: true,
        barcodePrefix: true,
        nextSerial: true,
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

    const variantUpdates: {
      id: string;
      barcodePrefix: string;
      nextSerial: number;
    }[] = [];
    const allNewUnitRows: {
      variantId: string;
      serialNumber: number;
      barcode: string;
      status: string;
    }[] = [];

    for (const v of variants) {
      const missing = Math.max(0, v.stock - v._count.units);
      if (missing === 0 && v.barcodePrefix) continue;

      const prefix =
        v.barcodePrefix ?? allocateBarcodePrefixInMemory(reservedPrefixes);
      const startSerial = Math.max(1, v.nextSerial);

      if (missing > 0) {
        allNewUnitRows.push(
          ...buildSerialUnitRows(v.id, prefix, startSerial, missing)
        );
      }

      variantUpdates.push({
        id: v.id,
        barcodePrefix: prefix,
        nextSerial: startSerial + missing,
      });
    }

    if (variantUpdates.length === 0) {
      return NextResponse.json({
        variantsUpdated: 0,
        unitsCreated: 0,
        message: "All in-stock items already have unique barcodes.",
      });
    }

    // 1. Update variant prefixes & monotonic nextSerial counters in fast parallel chunks
    for (let i = 0; i < variantUpdates.length; i += VARIANT_UPDATE_CHUNK) {
      const chunk = variantUpdates.slice(i, i + VARIANT_UPDATE_CHUNK);
      await prisma.$transaction(
        chunk.map((u) =>
          prisma.productVariant.update({
            where: { id: u.id },
            data: {
              barcodePrefix: u.barcodePrefix,
              nextSerial: u.nextSerial,
            },
          })
        )
      );
    }

    // 2. Insert all ProductUnit rows in fast createMany batches of 250
    let unitsCreated = 0;
    for (let i = 0; i < allNewUnitRows.length; i += UNIT_BATCH_SIZE) {
      const chunk = allNewUnitRows.slice(i, i + UNIT_BATCH_SIZE);
      const res = await prisma.productUnit.createMany({
        data: chunk,
        skipDuplicates: true,
      });
      unitsCreated += res.count;
    }

    return NextResponse.json({
      variantsUpdated: variantUpdates.length,
      unitsCreated,
      message: `Created ${unitsCreated} unique barcodes across ${variantUpdates.length} product sizes.`,
    });
  } catch (err) {
    console.error("[api/admin/barcodes/backfill-units POST]", err);
    return NextResponse.json(
      { error: "Could not create missing barcodes. Please try again." },
      { status: 500 }
    );
  }
}
