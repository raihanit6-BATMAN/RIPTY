import { NextResponse } from "next/server";
import { prisma } from "@/src/lib/prisma";
import { getAdminSession } from "@/src/lib/adminAuth";
import { categoryInputSchema } from "@/src/lib/adminValidators";
import { revalidateStorefront } from "@/src/lib/revalidateStorefront";

export async function GET() {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const categories = await prisma.category.findMany({
    include: {
      parent: { select: { id: true, name: true } },
      _count: { select: { products: true } },
    },
    orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
  });

  return NextResponse.json({ categories });
}

export async function POST(request: Request) {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await request.json();
    const parsed = categoryInputSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid category" },
        { status: 400 }
      );
    }

    const created = await prisma.category.create({
      data: {
        ...parsed.data,
        parentId: parsed.data.parentId || null,
        image: parsed.data.image || null,
        tagline: parsed.data.tagline || null,
      },
    });

    revalidateStorefront();
    return NextResponse.json({ category: created }, { status: 201 });
  } catch (err) {
    console.error("[api/admin/categories POST]", err);
    return NextResponse.json(
      { error: "Failed to create category (slug must be unique)" },
      { status: 400 }
    );
  }
}
