import { NextResponse } from "next/server";
import { prisma } from "@/src/lib/prisma";
import { getAdminSession } from "@/src/lib/adminAuth";

const ALLOWED_DATA_IMAGE_MIMES = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/avif",
  "image/gif",
]);

function optimizeCloudinaryUrl(url: string): string {
  if (
    url.includes("res.cloudinary.com") &&
    url.includes("/image/upload/") &&
    !url.includes("/w_")
  ) {
    return url.replace(
      "/image/upload/",
      "/image/upload/w_240,h_240,c_fill,q_auto,f_auto/"
    );
  }
  return url;
}

export async function GET(
  request: Request,
  context: { params: Promise<{ variantId: string }> }
) {
  const session = await getAdminSession();
  if (!session) {
    return new NextResponse("Unauthorized", { status: 401 });
  }

  const { variantId } = await context.params;
  if (!variantId) {
    return new NextResponse("Not Found", { status: 404 });
  }

  const variant = await prisma.productVariant.findUnique({
    where: { id: variantId },
    select: {
      variantImage: true,
      option1Value: true,
      product: {
        select: {
          images: true,
          colorImages: true,
        },
      },
    },
  });

  if (!variant) {
    return new NextResponse("Not Found", { status: 404 });
  }

  // Resolve best image: variantImage -> colorImages[color][0] -> product.images[0]
  let rawSrc: string | null = variant.variantImage || null;

  if (
    !rawSrc &&
    variant.option1Value &&
    variant.product.colorImages &&
    typeof variant.product.colorImages === "object" &&
    !Array.isArray(variant.product.colorImages)
  ) {
    const colorMap = variant.product.colorImages as Record<string, unknown>;
    const matchKey = Object.keys(colorMap).find(
      (k) => k.trim().toLowerCase() === variant.option1Value!.trim().toLowerCase()
    );
    const arr = matchKey ? colorMap[matchKey] : null;
    if (Array.isArray(arr)) {
      const first = arr.find((x): x is string => typeof x === "string" && x.length > 0);
      if (first) rawSrc = first;
    }
  }

  if (!rawSrc && Array.isArray(variant.product.images)) {
    const first = variant.product.images.find(
      (x): x is string => typeof x === "string" && x.length > 0
    );
    if (first) rawSrc = first;
  }

  if (!rawSrc) {
    return new NextResponse("No Image", { status: 404 });
  }

  // Serve base64 data URLs as cached binary image responses (strict raster MIME allowlist — blocks SVG XSS)
  if (rawSrc.startsWith("data:image/")) {
    const commaIdx = rawSrc.indexOf(",");
    if (commaIdx > 0) {
      const header = rawSrc.slice(5, commaIdx);
      const mime = (header.split(";")[0] || "").trim().toLowerCase();
      if (!ALLOWED_DATA_IMAGE_MIMES.has(mime)) {
        return new NextResponse("Unsupported Image Type", { status: 415 });
      }
      const base64 = rawSrc.slice(commaIdx + 1);
      const buf = Buffer.from(base64, "base64");
      return new NextResponse(buf, {
        status: 200,
        headers: {
          "Content-Type": mime,
          "X-Content-Type-Options": "nosniff",
          "Cache-Control": "private, max-age=86400, immutable",
        },
      });
    }
  }

  // Redirect external/Cloudinary URLs with lightweight thumbnail transform
  if (rawSrc.startsWith("http://") || rawSrc.startsWith("https://")) {
    const optimized = optimizeCloudinaryUrl(rawSrc);
    const res = NextResponse.redirect(optimized, 302);
    res.headers.set("Cache-Control", "private, max-age=86400");
    return res;
  }

  // Local public path only (block protocol-relative //evil.com open redirects)
  if (rawSrc.startsWith("/") && !rawSrc.startsWith("//")) {
    return NextResponse.redirect(new URL(rawSrc, request.url), 302);
  }

  return new NextResponse("Unsupported Image", { status: 404 });
}
