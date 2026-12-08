import { NextResponse } from "next/server";
import { prisma } from "@/src/lib/prisma";
import { setAdminSessionCookie, verifyPassword } from "@/src/lib/adminAuth";
import { loginSchema } from "@/src/lib/adminValidators";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const parsed = loginSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid credentials" },
        { status: 400 }
      );
    }

    const email = parsed.data.email.trim().toLowerCase();
    const user = await prisma.adminUser.findUnique({ where: { email } });

    if (!user || !verifyPassword(parsed.data.password, user.passwordHash)) {
      return NextResponse.json(
        { error: "Invalid email or password" },
        { status: 401 }
      );
    }

    await setAdminSessionCookie({
      sub: user.id,
      email: user.email,
      name: user.name,
      role: user.role,
    });

    return NextResponse.json({
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
        role: user.role,
      },
    });
  } catch (err) {
    console.error("[admin/auth/login] Error:", err);
    return NextResponse.json(
      { error: "Authentication service unavailable. Check DATABASE_URL." },
      { status: 500 }
    );
  }
}
