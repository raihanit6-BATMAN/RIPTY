"use client";

import { useRef } from "react";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import {
  motion,
  useReducedMotion,
  useScroll,
  useSpring,
  useTransform,
} from "framer-motion";
import { EditorialHeading } from "@/src/components/ui/EditorialHeading";
import { PRODUCTS, type Product } from "@/src/data/products";
import type {
  CategoryBentoImages,
  LiveCategoryCard,
} from "@/src/lib/storefront";

const DEFAULT_BENTO_IMAGES: Required<CategoryBentoImages> = {
  menClothing:
    "https://images.unsplash.com/photo-1556821840-3a63f95609a7?auto=format&fit=crop&w=1000&q=85",
  accessories:
    "https://images.unsplash.com/photo-1588850561407-ed78c282e89b?auto=format&fit=crop&w=1000&q=85",
  sneakers:
    "https://images.unsplash.com/photo-1595950653106-6c9ebd614d3a?auto=format&fit=crop&w=1200&q=85",
  womenClothing:
    "https://images.unsplash.com/photo-1515886657613-9f3515b0c78f?auto=format&fit=crop&w=1000&q=85",
  sale:
    "https://images.unsplash.com/photo-1577212017184-80cc0da11082?auto=format&fit=crop&w=1000&q=85",
};

interface BentoCardConfig {
  id: keyof CategoryBentoImages;
  pill: string;
  pillVariant: "white" | "black";
  title: string;
  href: string;
  image: string;
  alt: string;
  meta: string;
  surfaceBg: string;
  isCrimson?: boolean;
  gridClass: string;
  isTall?: boolean;
}

function isClothingCategory(category: Product["category"]): boolean {
  return category === "Garments" || category === "Jerseys";
}

function isAccessoryCategory(category: Product["category"]): boolean {
  return category === "Accessories" || category === "Caps";
}

export function ShopByCategory({
  liveProducts,
  bentoImages,
}: {
  liveCategories?: LiveCategoryCard[] | null;
  liveProducts?: Product[];
  bentoImages?: CategoryBentoImages | null;
} = {}) {
  const gridRef = useRef<HTMLDivElement>(null);
  const prefersReducedMotion = useReducedMotion();

  const { scrollYProgress } = useScroll({
    target: gridRef,
    offset: ["start end", "end start"],
  });

  const smoothProgress = useSpring(scrollYProgress, {
    stiffness: 135,
    damping: 26,
    mass: 0.22,
  });

  // Starts zoomed in (1.24x) as the section enters; smoothly zooms out to 1.0x scrolling down (~30% faster),
  // and automatically reverses (1.0x -> 1.24x) when scrolling back up.
  const photoScale = useTransform(smoothProgress, [0.04, 0.55], [1.24, 1]);

  const catalog =
    liveProducts && liveProducts.length > 0 ? liveProducts : PRODUCTS;

  const menClothingCount = catalog.filter(
    (p) =>
      isClothingCategory(p.category) &&
      (p.gender === "men" || p.gender === "unisex")
  ).length;

  const womenClothingCount = catalog.filter(
    (p) =>
      isClothingCategory(p.category) &&
      (p.gender === "women" || p.gender === "unisex")
  ).length;

  const sneakersCount = catalog.filter((p) => p.category === "Sneakers").length;

  const accessoriesCount = catalog.filter((p) =>
    isAccessoryCategory(p.category)
  ).length;

  const saleCount = catalog.filter(
    (p) => typeof p.originalPrice === "number" && p.originalPrice > p.price
  ).length;

  const cards: BentoCardConfig[] = [
    {
      id: "menClothing",
      pill: "Men's Clothing",
      pillVariant: "white",
      title: "Discover Our Latest Men's Streetwear Edit",
      href: "/shop?gender=men&category=clothing",
      image: bentoImages?.menClothing || DEFAULT_BENTO_IMAGES.menClothing,
      alt: "DREEVV Men's Clothing collection",
      meta: `${menClothingCount} Products · DREEVV`,
      surfaceBg: "bg-[#A6A8AB]",
      gridClass:
        "lg:col-start-1 lg:row-start-1 min-h-[200px] sm:min-h-[250px] lg:h-full lg:min-h-[320px] xl:min-h-[350px]",
    },
    {
      id: "sneakers",
      pill: "Sneakers",
      pillVariant: "white",
      title: "Elevate Your Rotation: Latest Limited Sneakers",
      href: "/shop?category=sneakers",
      image: bentoImages?.sneakers || DEFAULT_BENTO_IMAGES.sneakers,
      alt: "DREEVV curated sneakers collection",
      meta: `${sneakersCount} Products · Curated Floor`,
      surfaceBg: "bg-[#18181B]",
      gridClass:
        "order-first col-span-2 min-h-[220px] sm:min-h-[280px] lg:order-none lg:col-span-1 lg:col-start-2 lg:row-start-1 lg:row-span-2 lg:h-full lg:min-h-[642px] xl:min-h-[702px]",
      isTall: true,
    },
    {
      id: "womenClothing",
      pill: "Women's Clothing",
      pillVariant: "black",
      title: "Clean Silhouettes: Women's Studio Collection",
      href: "/shop?gender=women&category=clothing",
      image: bentoImages?.womenClothing || DEFAULT_BENTO_IMAGES.womenClothing,
      alt: "DREEVV Women's Clothing collection",
      meta: `${womenClothingCount} Products · DREEVV`,
      surfaceBg: "bg-[#CFC8BE]",
      gridClass:
        "lg:col-start-3 lg:row-start-1 min-h-[200px] sm:min-h-[250px] lg:h-full lg:min-h-[320px] xl:min-h-[350px]",
    },
    {
      id: "accessories",
      pill: "Accessories",
      pillVariant: "black",
      title: "Complete Your Fit with Everyday Essentials",
      href: "/shop?category=accessories",
      image: bentoImages?.accessories || DEFAULT_BENTO_IMAGES.accessories,
      alt: "DREEVV caps and everyday accessories",
      meta: `${accessoriesCount} Products · Studio Gear`,
      surfaceBg: "bg-[#DFC3A6]",
      gridClass:
        "lg:col-start-1 lg:row-start-2 min-h-[200px] sm:min-h-[250px] lg:h-full lg:min-h-[320px] xl:min-h-[350px]",
    },
    {
      id: "sale",
      pill: "Sale",
      pillVariant: "white",
      title: "Limited Price Drops: Shop Active Markdowns",
      href: "/shop?sale=true",
      image: bentoImages?.sale || DEFAULT_BENTO_IMAGES.sale,
      alt: "DREEVV Sale and hot drops",
      meta:
        saleCount > 0
          ? `${saleCount} Products · Hot Drops`
          : "Hot Drops · DREEVV",
      surfaceBg: "bg-[#18181B]",
      gridClass:
        "lg:col-start-3 lg:row-start-2 min-h-[200px] sm:min-h-[250px] lg:h-full lg:min-h-[320px] xl:min-h-[350px]",
    },
  ];

  return (
    <section
      aria-labelledby="shop-by-category-heading"
      className="w-full bg-[#F4F4F5] py-10 text-[#0A0A0A] md:py-14"
    >
      <div className="w-full max-w-none px-4 sm:px-6 lg:px-8">
        {/* Single-Line Scroll-Synced Display Header (Preserved Scroll Wave & Hover Wipe) */}
        <div className="mb-4 md:mb-5">
          <EditorialHeading
            id="shop-by-category-heading"
            eyebrow="CURATED FLOOR"
            line1="SHOP BY"
            line2="CATEGORY"
            sticker="5 Departments"
            singleLine
          />
        </div>

        {/* 5-Card Bento Grid: Mobile 1 Featured + 2x2 Compact Grid; Desktop 2 Left + 1 Tall Center + 2 Right */}
        <div
          ref={gridRef}
          className="grid grid-cols-2 gap-[2px] lg:grid-cols-3 lg:grid-rows-2"
        >
          {cards.map((card) => (
            <Link
              key={card.id}
              href={card.href}
              className={`group relative flex w-full flex-col justify-between overflow-hidden rounded-none ${card.surfaceBg} ${card.gridClass} transition-shadow duration-300 hover:shadow-[0_18px_40px_rgba(10,10,10,0.14)] active:scale-[0.998] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#E11D2E]`}
            >
              {/* Scroll-Linked Bidirectional Zoom Wrapper (Zoomed-in 1.24x -> Zoomed-out 1.0x on scroll down; reverses on scroll up) */}
              <motion.div
                style={prefersReducedMotion ? undefined : { scale: photoScale }}
                className="pointer-events-none absolute inset-0 will-change-transform"
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={card.image}
                  alt={card.alt}
                  loading="lazy"
                  decoding="async"
                  className={`h-full w-full object-cover object-center transition-transform duration-700 ease-out group-hover:scale-[1.04] ${
                    card.isCrimson ? "opacity-45 mix-blend-luminosity" : ""
                  }`}
                />
              </motion.div>

              {/* Subtle Gradient Scrim for Crisp Editorial Contrast */}
              <div
                aria-hidden="true"
                className={`pointer-events-none absolute inset-0 ${
                  card.isCrimson
                    ? "bg-gradient-to-t from-[#B91220]/95 via-[#E11D2E]/60 to-[#E11D2E]/35"
                    : "bg-gradient-to-t from-black/75 via-black/25 to-black/15"
                }`}
              />

              {/* Top Bar: Micro Product Count + Subtle Corner Arrow */}
              <div className="relative z-10 flex items-center justify-between p-3 sm:p-5">
                <span className="truncate pr-2 text-[10px] font-medium tracking-[0.02em] text-white/90 drop-shadow-xs sm:text-[11px]">
                  {card.meta}
                </span>
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-white/15 text-white backdrop-blur-md transition-all duration-300 group-hover:bg-[#E11D2E] group-hover:text-white sm:h-8 sm:w-8">
                  <ArrowUpRight
                    className="h-3.5 w-3.5 transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 sm:h-4 sm:w-4"
                    strokeWidth={2.2}
                  />
                </span>
              </div>

              {/* Bottom Editorial Content: Pill Tag + 2-Line Title */}
              <div className="relative z-10 p-3 pt-8 sm:p-5 sm:pt-16">
                <span
                  className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-[10px] font-semibold tracking-[0.01em] shadow-xs transition-colors duration-300 sm:px-3 sm:py-1 sm:text-[11px] ${
                    card.pillVariant === "white"
                      ? "bg-white text-[#0A0A0A] group-hover:bg-[#0A0A0A] group-hover:text-white"
                      : "bg-[#0A0A0A] text-white group-hover:bg-white group-hover:text-[#0A0A0A]"
                  }`}
                >
                  {card.pill}
                </span>

                <h3
                  className={`mt-2 max-w-[95%] font-sans font-semibold tracking-[-0.02em] text-white drop-shadow-xs sm:mt-2.5 sm:max-w-[92%] ${
                    card.isTall
                      ? "text-base leading-[1.2] sm:text-2xl"
                      : "line-clamp-2 text-[13px] leading-[1.25] sm:text-[18px]"
                  }`}
                >
                  {card.title}
                </h3>
              </div>
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}
