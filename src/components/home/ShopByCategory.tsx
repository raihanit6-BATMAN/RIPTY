"use client";

import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { EditorialHeading } from "@/src/components/ui/EditorialHeading";
import type { LiveCategoryCard } from "@/src/lib/storefront";

const CATEGORY_CARDS = [
  {
    label: "SNEAKERS",
    count: "01",
    href: "/shop/sneakers",
    image:
      "https://images.unsplash.com/photo-1595950653106-6c9ebd614d3a?auto=format&fit=crop&w=1000&q=85",
    alt: "DREEVV curated sneakers collection",
  },
  {
    label: "GARMENTS",
    count: "02",
    href: "/shop/garments",
    image:
      "https://images.unsplash.com/photo-1556821840-3a63f95609a7?auto=format&fit=crop&w=1000&q=85",
    alt: "DREEVV heavyweight streetwear garments",
  },
  {
    label: "JERSEYS",
    count: "03",
    href: "/shop/jerseys",
    image:
      "https://images.unsplash.com/photo-1577212017184-80cc0da11082?auto=format&fit=crop&w=1000&q=85",
    alt: "DREEVV player-issue football jerseys",
  },
  {
    label: "CAPS & GEAR",
    count: "04",
    href: "/shop/accessories",
    image:
      "https://images.unsplash.com/photo-1588850561407-ed78c282e89b?auto=format&fit=crop&w=1000&q=85",
    alt: "DREEVV structured caps and everyday accessories",
  },
] as const;

export function ShopByCategory({
  liveCategories,
}: {
  liveCategories?: LiveCategoryCard[] | null;
} = {}) {
  const cards =
    liveCategories && liveCategories.length >= 4
      ? liveCategories
      : CATEGORY_CARDS;
  return (
    <section
      aria-labelledby="shop-by-category-heading"
      className="w-full bg-[#FFF7F8] py-16 text-[#0A0A0A] md:py-24"
    >
      <div className="mx-auto w-full max-w-[1680px] px-4 md:px-10">
        {/* Big Readable 2-Line Stacked Display Header */}
        <div className="mb-10 border-b-2 border-[#E11D2E]/15 pb-6 md:mb-12">
          <EditorialHeading
            id="shop-by-category-heading"
            eyebrow="CURATED FLOOR"
            line1="SHOP BY"
            line2="CATEGORY"
            sticker="4 Departments"
          />
        </div>

        {/* 4 Equal Editorial Category Cards in One Desktop Row */}
        <div className="grid grid-cols-2 gap-3 md:gap-4 lg:grid-cols-4">
          {cards.map((card) => (
            <Link
              key={card.label}
              href={card.href}
              className="group relative aspect-[4/4.8] w-full overflow-hidden rounded-none border-2 border-transparent bg-[#F0F0F0] transition-all duration-200 hover:border-[#E11D2E] active:scale-[0.99] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#E11D2E]"
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={card.image}
                alt={card.alt}
                loading="lazy"
                decoding="async"
                className="h-full w-full object-cover object-center transition-transform duration-700 ease-out group-hover:scale-[1.05]"
              />

              {/* Subtle bottom scrim for crisp contrast */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-0 bottom-0 h-32 bg-gradient-to-t from-black/55 via-black/20 to-transparent"
              />

              {/* Top-Left Red Index Pill */}
              <span className="absolute top-3 left-3 z-10 rounded-full bg-[#E11D2E] px-2.5 py-0.5 font-mono text-[10px] font-bold tracking-[0.14em] text-white">
                {card.count}
              </span>

              {/* Signature Bottom Label Bar: White -> Crimson Red Wipe on Hover */}
              <div className="absolute inset-x-3 bottom-3 z-10 flex items-center justify-between bg-[#FFFFFF] px-3.5 py-2.5 text-[#0A0A0A] shadow-md transition-colors duration-300 group-hover:bg-[#E11D2E] group-hover:text-white sm:inset-x-4 sm:bottom-4 sm:px-4">
                <span className="font-display text-xl leading-none font-black tracking-[0.03em] uppercase sm:text-2xl">
                  {card.label}
                </span>
                <ArrowUpRight
                  className="h-4 w-4 shrink-0 transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                  strokeWidth={2.3}
                />
              </div>
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}
