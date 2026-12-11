import { NextResponse } from "next/server";
import { clearAdminSessionCookie } from "@/src/lib/adminAuth";
import { verifySameOrigin } from "@/src/lib/verifySameOrigin";

export async function POST(request: Request) {
  const csrfError = verifySameOrigin(request);
  if (csrfError) return csrfError;

  await clearAdminSessionCookie();
  return NextResponse.json({ ok: true });
}
