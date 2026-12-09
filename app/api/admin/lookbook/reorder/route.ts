import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/src/lib/prisma";
import { getAdminSession } from "@/src/lib/adminAuth";
import { revalidateStorefront } from "@/src/lib/revalidateStorefront";

const reorderSchema = z.object({
  orderedIds: z.array(z.string().min(1)).min(1),
});

export async function PATCH(request: Request) {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await request.json();
    const parsed = reorderSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid reorder payload" },
        { status: 400 }
      );
    }

    await prisma.$transaction(
      parsed.data.orderedIds.map((lookId, idx) =>
        prisma.look.update({
          where: { id: lookId },
          data: { sortOrder: idx },
        })
      )
    );

    revalidateStorefront();
    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("[api/admin/lookbook/reorder PATCH]", err);
    return NextResponse.json(
      { error: "Could not reorder looks" },
      { status: 400 }
    );
  }
}
