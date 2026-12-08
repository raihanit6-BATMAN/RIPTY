import { NextResponse } from "next/server";
import { getAdminSession } from "@/src/lib/adminAuth";

/**
 * Cloudinary-ready image upload hook.
 * Configure CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, and CLOUDINARY_API_SECRET in `.env`
 * to enable signed server-side uploads; otherwise admins can paste hosted image URLs directly.
 */
export async function POST() {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const cloudName = process.env.CLOUDINARY_CLOUD_NAME;
  const apiKey = process.env.CLOUDINARY_API_KEY;
  const apiSecret = process.env.CLOUDINARY_API_SECRET;

  if (!cloudName || !apiKey || !apiSecret) {
    return NextResponse.json(
      {
        error:
          "Cloudinary env vars not configured yet. Add CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, and CLOUDINARY_API_SECRET to .env, or paste direct image URLs.",
      },
      { status: 501 }
    );
  }

  return NextResponse.json({
    ready: true,
    cloudName,
  });
}
