import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/src/lib/prisma";
import { getAdminSession } from "@/src/lib/adminAuth";

const markPrintedSchema = z.object({
  unitIds: z.array(z.string().min(1)).min(1).max(500),
});

export async function POST(request: Request) {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await request.json();
    const parsed = markPrintedSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid unit IDs" },
        { status: 400 }
      );
    }

    const updated = await prisma.productUnit.updateMany({
      where: {
        id: { in: parsed.data.unitIds },
        status: "AVAILABLE",
      },
      data: { printedAt: new Date() },
    });

    return NextResponse.json({ ok: true, markedCount: updated.count });
  } catch (err) {
    console.error("[api/admin/barcodes/mark-printed POST]", err);
    return NextResponse.json(
      { error: "Failed to mark barcode stickers as printed" },
      { status: 500 }
    );
  }
}
