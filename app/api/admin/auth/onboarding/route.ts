import { NextResponse } from "next/server";
import { prisma } from "@/src/lib/prisma";
import { getAdminSession } from "@/src/lib/adminAuth";

export async function PATCH() {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    await prisma.adminUser.update({
      where: { id: session.sub },
      data: { hasSeenPosGuide: true },
    });
    return NextResponse.json({ ok: true, hasSeenPosGuide: true });
  } catch (err) {
    console.error("[api/admin/auth/onboarding PATCH]", err);
    return NextResponse.json(
      { error: "Could not save guide status" },
      { status: 500 }
    );
  }
}
