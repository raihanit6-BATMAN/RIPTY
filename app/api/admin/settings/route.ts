import { NextResponse } from "next/server";
import { prisma } from "@/src/lib/prisma";
import { getAdminSession } from "@/src/lib/adminAuth";
import { storeSettingsSchema } from "@/src/lib/adminValidators";
import { revalidateStorefront } from "@/src/lib/revalidateStorefront";

export async function GET() {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const settings = await prisma.storeSetting.upsert({
    where: { id: "default" },
    update: {},
    create: { id: "default" },
  });

  return NextResponse.json({ settings });
}

export async function PATCH(request: Request) {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await request.json();
    const parsed = storeSettingsSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid settings payload" },
        { status: 400 }
      );
    }

    const updated = await prisma.storeSetting.upsert({
      where: { id: "default" },
      update: {
        ...parsed.data,
        heroVideoUrl: parsed.data.heroVideoUrl ?? "",
      },
      create: {
        id: "default",
        ...parsed.data,
        heroVideoUrl: parsed.data.heroVideoUrl ?? "",
      },
    });

    revalidateStorefront();
    return NextResponse.json({ settings: updated });
  } catch (err) {
    console.error("[api/admin/settings PATCH]", err);
    return NextResponse.json(
      { error: "Failed to save store settings" },
      { status: 400 }
    );
  }
}
