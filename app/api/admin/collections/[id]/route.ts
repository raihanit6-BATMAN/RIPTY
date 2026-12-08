import { NextResponse } from "next/server";
import { prisma } from "@/src/lib/prisma";
import { getAdminSession } from "@/src/lib/adminAuth";
import { collectionInputSchema } from "@/src/lib/adminValidators";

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
    const parsed = collectionInputSchema.partial().safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid collection update" },
        { status: 400 }
      );
    }

    const updated = await prisma.collection.update({
      where: { id },
      data: {
        ...(parsed.data.name !== undefined ? { name: parsed.data.name } : {}),
        ...(parsed.data.slug !== undefined ? { slug: parsed.data.slug } : {}),
        ...(parsed.data.season !== undefined
          ? { season: parsed.data.season }
          : {}),
        ...(parsed.data.status !== undefined
          ? { status: parsed.data.status }
          : {}),
        ...(parsed.data.startsAt !== undefined
          ? {
              startsAt: parsed.data.startsAt
                ? new Date(parsed.data.startsAt)
                : null,
            }
          : {}),
        ...(parsed.data.endsAt !== undefined
          ? { endsAt: parsed.data.endsAt ? new Date(parsed.data.endsAt) : null }
          : {}),
        ...(parsed.data.bannerImage !== undefined
          ? { bannerImage: parsed.data.bannerImage || null }
          : {}),
        ...(parsed.data.sortOrder !== undefined
          ? { sortOrder: parsed.data.sortOrder }
          : {}),
      },
    });

    return NextResponse.json({ collection: updated });
  } catch (err) {
    console.error("[api/admin/collections PATCH]", err);
    return NextResponse.json(
      { error: "Failed to update collection" },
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
    await prisma.collection.delete({ where: { id } });
    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("[api/admin/collections DELETE]", err);
    return NextResponse.json(
      { error: "Failed to delete collection" },
      { status: 400 }
    );
  }
}
