import { NextResponse } from "next/server";
import { prisma } from "@/src/lib/prisma";
import { getAdminSession } from "@/src/lib/adminAuth";
import { verifySameOrigin } from "@/src/lib/verifySameOrigin";

/**
 * Converts legacy long (>14 char) alphanumeric barcodes into compact 10-digit
 * numeric Code-128C barcodes (e.g., 2600010401) for 3x faster phone camera &
 * budget laser scanner readability.
 */
export async function POST(request: Request) {
  const csrfError = verifySameOrigin(request);
  if (csrfError) return csrfError;

  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const allVariants = await prisma.productVariant.findMany({
      select: { id: true, barcode: true },
      orderBy: { id: "asc" },
    });

    const existingSet = new Set(allVariants.map((v) => v.barcode));
    const longVariants = allVariants.filter((v) => v.barcode.length > 14);

    if (longVariants.length === 0) {
      return NextResponse.json({
        updatedCount: 0,
        message: "All barcodes are already short (<= 14 chars).",
      });
    }

    const yy = String(new Date().getFullYear()).slice(-2);
    let seq = 1001;

    await prisma.$transaction(async (tx) => {
      for (const v of longVariants) {
        let candidate = "";
        do {
          candidate = `${yy}${String(seq).padStart(8, "0")}`;
          seq += 1;
        } while (existingSet.has(candidate));

        existingSet.add(candidate);
        await tx.productVariant.update({
          where: { id: v.id },
          data: { barcode: candidate },
        });
      }
    });

    return NextResponse.json({
      updatedCount: longVariants.length,
      message: `Shortened ${longVariants.length} long barcode(s) into 10-digit numeric Code-128C codes.`,
    });
  } catch (err) {
    console.error("[api/admin/barcodes/shorten POST]", err);
    return NextResponse.json(
      { error: "Failed to shorten barcodes" },
      { status: 500 }
    );
  }
}
