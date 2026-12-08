import Link from "next/link";
import type { ReactNode } from "react";

interface BrandLogoMarqueeProps {
  logos?: string[];
}

interface FallbackBrandEntry {
  id: string;
  name: string;
  href: string;
  mark: ReactNode;
}

const FALLBACK_BRAND_MARKS: readonly FallbackBrandEntry[] = [
  {
    id: "nike",
    name: "NIKE",
    href: "/shop/sneakers?sub=Nike",
    mark: (
      <svg viewBox="0 0 32 14" fill="currentColor" className="h-3.5 w-7">
        <path d="M8.1 13.3C4.6 13.3 2.1 11.7 2.1 8.8c0-2.1 1.4-4.7 3.8-7.4-.9 2.1-1.1 3.8-.3 5 1 1.4 3.3 1.7 6.8.7L29.9 2 12.6 12.1c-1.6.8-3.1 1.2-4.5 1.2z" />
      </svg>
    ),
  },
  {
    id: "real-madrid",
    name: "REAL MADRID",
    href: "/shop/jerseys?sub=Real+Madrid",
    mark: (
      <svg
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        className="h-5 w-5"
      >
        <path d="M7 7l2.5-3L12 6.5 14.5 4 17 7H7z" />
        <circle cx="12" cy="14.5" r="5.5" />
        <path d="M8.5 11l7 7" />
      </svg>
    ),
  },
  {
    id: "adidas",
    name: "ADIDAS",
    href: "/shop/sneakers?sub=Adidas",
    mark: (
      <svg viewBox="0 0 28 18" fill="currentColor" className="h-4 w-6">
        <polygon points="3,17 7.5,17 5,11.5 1.2,13.6" />
        <polygon points="9.8,17 14.3,17 10,7.5 6.2,9.6" />
        <polygon points="16.6,17 21.2,17 15,3.2 11.2,5.3" />
      </svg>
    ),
  },
  {
    id: "fc-barcelona",
    name: "FC BARCELONA",
    href: "/shop/jerseys?sub=FC+Barcelona",
    mark: (
      <svg
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        className="h-5 w-5"
      >
        <path d="M5 5h14v7.5c0 4.5-3.5 7.2-7 8.5-3.5-1.3-7-4-7-8.5V5z" />
        <path d="M5 11.5h14M12 5v6.5" />
      </svg>
    ),
  },
  {
    id: "new-balance",
    name: "NEW BALANCE",
    href: "/shop/sneakers?sub=New+Balance",
    mark: (
      <svg viewBox="0 0 28 16" fill="currentColor" className="h-3.5 w-6">
        <path d="M2 14L6.5 2h3.2L13 10.2 16.2 2h3.1L14.8 14h-3L8.5 5.6 5.2 14H2zm18.2 0L24.5 2H27l-4.3 12h-2.5z" />
      </svg>
    ),
  },
  {
    id: "manchester-united",
    name: "MANCHESTER UNITED",
    href: "/shop/jerseys?sub=Premier+League",
    mark: (
      <svg
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        className="h-5 w-5"
      >
        <path d="M6 4h12l1 8c0 4.5-3.2 7.2-7 8.8C8.2 19.2 5 16.5 5 12l1-8z" />
        <path d="M12 8v8M9 10.5h6" />
      </svg>
    ),
  },
  {
    id: "jordan",
    name: "JORDAN",
    href: "/shop/sneakers",
    mark: (
      <svg
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        className="h-5 w-5"
      >
        <polygon points="12,3 21,12 12,21 3,12" />
        <circle cx="12" cy="12" r="2.5" fill="currentColor" />
      </svg>
    ),
  },
  {
    id: "arsenal",
    name: "ARSENAL",
    href: "/shop/jerseys?sub=Retro+Classics",
    mark: (
      <svg
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        className="h-5 w-5"
      >
        <path d="M5 4h14v8.2c0 4.3-3.1 7-7 8.8-3.9-1.8-7-4.5-7-8.8V4z" />
        <path d="M7.5 13h9M10.5 15.5a1.8 1.8 0 100-3.6 1.8 1.8 0 000 3.6z" />
      </svg>
    ),
  },
  {
    id: "bayern-munich",
    name: "BAYERN MUNICH",
    href: "/shop/jerseys",
    mark: (
      <svg
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        className="h-5 w-5"
      >
        <circle cx="12" cy="12" r="8.5" />
        <circle cx="12" cy="12" r="5" />
        <path d="M9.5 9.5l5 5M14.5 9.5l-5 5" />
      </svg>
    ),
  },
];

function formatLogoAlt(src: string): string {
  const filename = decodeURIComponent(src.split("/").pop() ?? "Brand logo");
  const base = filename
    .replace(/\.[^.]+$/, "")
    .replace(/[-_]+logo$/i, "")
    .replace(/[-_]+\d+$/g, "")
    .replace(/[-_]+/g, " ")
    .trim();

  if (!base) return "Brand logo";
  return base.replace(/\b\w/g, (char) => char.toUpperCase());
}

function getLogoScaleClass(src: string): string {
  const lower = decodeURIComponent(src).toLowerCase();
  if (lower.includes("calvin") || /\bck\b/.test(lower)) {
    return "scale-[1.45]";
  }
  if (
    lower.includes("new-balance") ||
    lower.includes("newbalance") ||
    /\bnb\b/.test(lower)
  ) {
    return "scale-[1.35]";
  }
  if (lower.includes("north") || lower.includes("tnf")) {
    return "scale-[1.35]";
  }
  if (lower.includes("madrid") || lower.includes("real")) {
    return "scale-[1.3]";
  }
  if (lower.includes("adidas")) {
    return "scale-[1.3]";
  }
  return "";
}

export function BrandLogoMarquee({ logos = [] }: BrandLogoMarqueeProps) {
  const hasImageLogos = logos.length > 0;

  // Ensure even a small number of logos fills ultrawide screens seamlessly before duplicating the track
  const repeatCount = hasImageLogos
    ? Math.max(1, Math.ceil(10 / logos.length))
    : 1;
  const expandedLogos = hasImageLogos
    ? Array.from({ length: repeatCount }, () => logos).flat()
    : [];

  return (
    <section
      aria-label="Curated footwear brands and football clubs"
      className="relative z-20 mb-0 w-full overflow-x-clip border-t border-[#E11D2E]/15 bg-[#FFFFFF] pt-8 pb-2 text-[#0A0A0A] md:pt-10 md:pb-3"
    >
      <div className="animate-dreevv-logo-reel-ltr flex items-center hover:[animation-play-state:running]">
        {[0, 1].map((trackIdx) => (
          <div
            key={trackIdx}
            aria-hidden={trackIdx === 1 ? "true" : undefined}
            className="flex shrink-0 items-center"
          >
            {hasImageLogos
              ? expandedLogos.map((logoSrc, idx) => {
                  const scaleClass = getLogoScaleClass(logoSrc);
                  return (
                    <div
                      key={`${trackIdx}-${idx}-${logoSrc}`}
                      className="mx-10 flex shrink-0 items-center justify-center overflow-visible py-2 md:mx-14"
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={logoSrc}
                        alt={trackIdx === 1 ? "" : formatLogoAlt(logoSrc)}
                        loading="lazy"
                        decoding="async"
                        className={`h-9 w-auto max-w-[140px] object-contain opacity-100 grayscale-0 sm:h-11 md:h-12 ${scaleClass}`}
                      />
                    </div>
                  );
                })
              : FALLBACK_BRAND_MARKS.map((entry) => (
                  <div
                    key={`${trackIdx}-${entry.id}`}
                    className="flex shrink-0 items-center"
                  >
                    <Link
                      href={entry.href}
                      tabIndex={trackIdx === 1 ? -1 : undefined}
                      className="flex items-center gap-3 px-8 text-[#0A0A0A] opacity-100 md:px-11"
                    >
                      <span aria-hidden="true" className="shrink-0">
                        {entry.mark}
                      </span>
                      <span className="font-display text-base leading-none font-black tracking-[-0.03em] uppercase md:text-lg">
                        {entry.name}
                      </span>
                    </Link>
                    <span
                      aria-hidden="true"
                      className="h-1 w-1 rounded-full bg-neutral-300"
                    />
                  </div>
                ))}
          </div>
        ))}
      </div>
    </section>
  );
}
