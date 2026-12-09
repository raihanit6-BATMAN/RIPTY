import { NextResponse } from "next/server";
import { prisma } from "@/src/lib/prisma";
import { getAdminSession } from "@/src/lib/adminAuth";
import { collectionInputSchema } from "@/src/lib/adminValidators";
import { revalidateStorefront } from "@/src/lib/revalidateStorefront";

export async function GET() {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const collections = await prisma.collection.findMany({
    include: { _count: { select: { products: true } } },
    orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
  });

  return NextResponse.json({ collections });
}

export async function POST(request: Request) {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await request.json();
    const parsed = collectionInputSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid collection" },
        { status: 400 }
      );
    }

    const created = await prisma.collection.create({
      data: {
        name: parsed.data.name,
        slug: parsed.data.slug,
        season: parsed.data.season,
        status: parsed.data.status,
        startsAt: parsed.data.startsAt ? new Date(parsed.data.startsAt) : null,
        endsAt: parsed.data.endsAt ? new Date(parsed.data.endsAt) : null,
        bannerImage: parsed.data.bannerImage || null,
        sortOrder: parsed.data.sortOrder,
      },
    });

    revalidateStorefront();
    return NextResponse.json({ collection: created }, { status: 201 });
  } catch (err) {
    console.error("[api/admin/collections POST]", err);
    return NextResponse.json(
      { error: "Failed to create collection (slug must be unique)" },
      { status: 400 }
    );
  }
}
