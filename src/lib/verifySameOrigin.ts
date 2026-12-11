import { NextResponse } from "next/server";

function collectAllowedHosts(request: Request): Set<string> {
  const hosts = new Set<string>();

  const forwardedHost = request.headers.get("x-forwarded-host");
  if (forwardedHost) {
    for (const part of forwardedHost.split(",")) {
      const cleaned = part.trim().toLowerCase();
      if (cleaned) hosts.add(cleaned);
    }
  }

  const host = request.headers.get("host");
  if (host) {
    for (const part of host.split(",")) {
      const cleaned = part.trim().toLowerCase();
      if (cleaned) hosts.add(cleaned);
    }
  }

  return hosts;
}

/**
 * Vercel-safe CSRF same-origin guard for state-changing admin POST endpoints.
 * Compares `Origin` (or `Referer` fallback) host against `x-forwarded-host` / `host`
 * so localhost, `*.vercel.app` previews, and production custom domains work seamlessly.
 */
export function verifySameOrigin(request: Request): NextResponse | null {
  const allowedHosts = collectAllowedHosts(request);
  if (allowedHosts.size === 0) {
    return NextResponse.json(
      { error: "Forbidden: missing host header" },
      { status: 403 }
    );
  }

  const sourceHeader =
    request.headers.get("origin") || request.headers.get("referer");
  if (!sourceHeader) {
    return NextResponse.json(
      { error: "Forbidden: missing Origin or Referer header" },
      { status: 403 }
    );
  }

  let sourceUrl: URL;
  try {
    sourceUrl = new URL(sourceHeader);
  } catch {
    return NextResponse.json(
      { error: "Forbidden: invalid Origin header" },
      { status: 403 }
    );
  }

  if (sourceUrl.protocol !== "http:" && sourceUrl.protocol !== "https:") {
    return NextResponse.json(
      { error: "Forbidden: unsupported origin scheme" },
      { status: 403 }
    );
  }

  if (!allowedHosts.has(sourceUrl.host.toLowerCase())) {
    return NextResponse.json(
      { error: "Forbidden: cross-site request blocked" },
      { status: 403 }
    );
  }

  return null;
}
