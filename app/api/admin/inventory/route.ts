import { NextResponse } from "next/server";
import { prisma } from "@/src/lib/prisma";
import { getAdminSession } from "@/src/lib/adminAuth";
import { inventoryAdjustSchema } from "@/src/lib/adminValidators";
import { revalidateStorefront } from "@/src/lib/revalidateStorefront";
import {
  mintUnitsForVariant,
  removeAvailableUnits,
} from "@/src/lib/serialBarcodes";

export async function GET() {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const [variants, logs] = await Promise.all([
    prisma.productVariant.findMany({
      include: {
        product: { select: { id: true, name: true, slug: true, costPrice: true } },
      },
      orderBy: [{ stock: "asc" }, { sku: "asc" }],
    }),
    prisma.inventoryLog.findMany({
      include: {
        variant: {
          include: { product: { select: { name: true } } },
        },
        adminUser: { select: { name: true, email: true } },
      },
      orderBy: { createdAt: "desc" },
      take: 50,
    }),
  ]);

  return NextResponse.json({ variants, logs });
}

export async function POST(request: Request) {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await request.json();
    const parsed = inventoryAdjustSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid adjustment" },
        { status: 400 }
      );
    }

    const { variantId, change, reason, note } = parsed.data;

    const result = await prisma.$transaction(async (tx) => {
      const existing = await tx.productVariant.findUnique({
        where: { id: variantId },
      });
      if (!existing) {
        throw new Error("Variant not found");
      }

      const nextStock = Math.max(0, existing.stock + change);
      const actualDelta = nextStock - existing.stock;

      const updatedVariant = await tx.productVariant.update({
        where: { id: variantId },
        data: { stock: nextStock },
      });

      let mintedBarcodes: string[] = [];
      if (actualDelta > 0) {
        const minted = await mintUnitsForVariant(tx, variantId, actualDelta);
        mintedBarcodes = minted.createdBarcodes;
      } else if (actualDelta < 0) {
        await removeAvailableUnits(tx, variantId, Math.abs(actualDelta));
      }

      const log = await tx.inventoryLog.create({
        data: {
          variantId,
          change: actualDelta,
          reason,
          note: note || null,
          adminUserId: session.sub,
        },
      });

      return { variant: updatedVariant, log, mintedBarcodes };
    }, { maxWait: 10000, timeout: 25000 });

    revalidateStorefront();
    return NextResponse.json(result, { status: 201 });
  } catch (err) {
    console.error("[api/admin/inventory POST]", err);
    return NextResponse.json(
      { error: "Failed to adjust inventory" },
      { status: 400 }
    );
  }
}
