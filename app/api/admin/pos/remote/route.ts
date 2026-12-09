import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/src/lib/prisma";
import { getAdminSession } from "@/src/lib/adminAuth";

const pushScanSchema = z.object({
  pairCode: z.string().trim().min(4).max(12),
  barcode: z.string().trim().min(2).max(64),
});

/**
 * Laptop POS polls `GET /api/admin/pos/remote?code=4829` every 1200ms while paired.
 * Atomically returns and marks unconsumed scans as consumed.
 */
export async function GET(request: Request) {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const code = searchParams.get("code")?.trim();
  if (!code) {
    return NextResponse.json({ scans: [] });
  }

  const scans = await prisma.$transaction(async (tx) => {
    const pending = await tx.posRemoteScan.findMany({
      where: { pairCode: code, consumed: false },
      orderBy: { createdAt: "asc" },
      take: 10,
    });
    if (pending.length > 0) {
      await tx.posRemoteScan.updateMany({
        where: { id: { in: pending.map((s) => s.id) } },
        data: { consumed: true },
      });
    }
    return pending;
  });

  return NextResponse.json({
    scans: scans.map((s) => ({ id: s.id, barcode: s.barcode })),
  });
}

/**
 * Phone scanner (`/admin/pos/remote`) sends scanned barcodes straight to the paired PC counter.
 */
export async function POST(request: Request) {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await request.json();
    const parsed = pushScanSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid scan payload" },
        { status: 400 }
      );
    }

    const created = await prisma.posRemoteScan.create({
      data: {
        pairCode: parsed.data.pairCode,
        barcode: parsed.data.barcode,
      },
    });

    return NextResponse.json({ ok: true, id: created.id }, { status: 201 });
  } catch (err) {
    console.error("[api/admin/pos/remote POST]", err);
    return NextResponse.json(
      { error: "Failed to transmit scan to PC counter" },
      { status: 500 }
    );
  }
}
