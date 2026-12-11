import { NextResponse } from "next/server";
import { getAdminSession } from "@/src/lib/adminAuth";
import { verifySameOrigin } from "@/src/lib/verifySameOrigin";

const MAX_FILE_BYTES = 4 * 1024 * 1024; // 4MB
const ALLOWED_TYPES = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/avif",
  "image/gif",
]);
const ALLOWED_EXTENSIONS = new Set([
  ".jpg",
  ".jpeg",
  ".png",
  ".webp",
  ".avif",
  ".gif",
]);

function hasAllowedExtension(filename: string): boolean {
  const dotIdx = filename.lastIndexOf(".");
  if (dotIdx === -1) return false;
  const ext = filename.slice(dotIdx).toLowerCase();
  return ALLOWED_EXTENSIONS.has(ext);
}

/**
 * Protected image upload endpoint for `/admin/products`.
 * Validates MIME type, file extension, and size (<= 4MB) and returns a
 * ready-to-use Data URL fallback when Cloudinary unsigned preset is not configured.
 */
export async function POST(request: Request) {
  const csrfError = verifySameOrigin(request);
  if (csrfError) return csrfError;

  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const formData = await request.formData();
    const file = formData.get("file");

    if (!(file instanceof File)) {
      return NextResponse.json(
        { error: "No image file provided" },
        { status: 400 }
      );
    }

    if (!ALLOWED_TYPES.has(file.type) || !hasAllowedExtension(file.name)) {
      return NextResponse.json(
        { error: "Unsupported image type. Use JPG, PNG, WebP, AVIF, or GIF." },
        { status: 400 }
      );
    }

    if (file.size <= 0 || file.size > MAX_FILE_BYTES) {
      return NextResponse.json(
        { error: "Image must be between 1 byte and 4MB." },
        { status: 400 }
      );
    }

    const buffer = Buffer.from(await file.arrayBuffer());
    const base64 = buffer.toString("base64");
    const dataUrl = `data:${file.type};base64,${base64}`;

    return NextResponse.json({
      url: dataUrl,
      name: file.name,
      size: file.size,
    });
  } catch (err) {
    console.error("[api/admin/upload POST]", err);
    return NextResponse.json(
      { error: "Failed to process image upload" },
      { status: 500 }
    );
  }
}
