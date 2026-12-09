import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/src/lib/prisma";
import { getAdminSession } from "@/src/lib/adminAuth";
import { revalidateStorefront } from "@/src/lib/revalidateStorefront";

const lookUpdateSchema = z.object({
  title: z.string().trim().min(1).max(80).optional(),
  subtitle: z.string().trim().max(120).nullable().optional(),
  modelImage: z.string().trim().min(1).optional(),
  bundleDiscountPercent: z.coerce.number().int().min(0).max(50).optional(),
  isActive: z.boolean().optional(),
  hotspots: z
    .array(
      z.object({
        pinNumber: z.coerce.number().int().min(1),
        xPercent: z.coerce.number().min(0).max(100),
        yPercent: z.coerce.number().min(0).max(100),
        productId: z.string().min(1, "Each pin must be linked to a product"),
      })
    )
    .optional(),
});

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await context.params;

  try {
    const body = await request.json();
    const parsed = lookUpdateSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid look update" },
        { status: 400 }
      );
    }

    const d = parsed.data;

    const updated = await prisma.$transaction(
      async (tx) => {
        if (d.hotspots !== undefined) {
          await tx.lookHotspot.deleteMany({ where: { lookId: id } });
        }

        return tx.look.update({
          where: { id },
          data: {
            ...(d.title !== undefined ? { title: d.title } : {}),
            ...(d.subtitle !== undefined ? { subtitle: d.subtitle || null } : {}),
            ...(d.modelImage !== undefined ? { modelImage: d.modelImage } : {}),
            ...(d.bundleDiscountPercent !== undefined
              ? { bundleDiscountPercent: d.bundleDiscountPercent }
              : {}),
            ...(d.isActive !== undefined ? { isActive: d.isActive } : {}),
            ...(d.hotspots !== undefined
              ? {
                  hotspots: {
                    create: d.hotspots.map((h, idx) => ({
                      pinNumber: idx + 1,
                      xPercent: h.xPercent,
                      yPercent: h.yPercent,
                      productId: h.productId,
                    })),
                  },
                }
              : {}),
          },
          include: {
            hotspots: {
              orderBy: { pinNumber: "asc" },
            },
          },
        });
      },
      { maxWait: 10000, timeout: 25000 }
    );

    revalidateStorefront();
    return NextResponse.json({ look: updated });
  } catch (err) {
    console.error("[api/admin/lookbook/[id] PATCH]", err);
    return NextResponse.json(
      { error: "Could not update look. Ensure all pins are linked to products." },
      { status: 400 }
    );
  }
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await context.params;
  try {
    await prisma.look.delete({ where: { id } });
    revalidateStorefront();
    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("[api/admin/lookbook/[id] DELETE]", err);
    return NextResponse.json(
      { error: "Could not delete look" },
      { status: 400 }
    );
  }
}
