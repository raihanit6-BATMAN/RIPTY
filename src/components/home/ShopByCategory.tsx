"use client";

import { useRef } from "react";
import Link from "next/link";
import {
  motion,
  useReducedMotion,
  useScroll,
  useSpring,
  useTransform,
} from "framer-motion";
import { EditorialHeading } from "@/src/components/ui/EditorialHeading";
import { EditorialPhotoReveal } from "@/src/components/ui/EditorialCardReveal";
import type { Product } from "@/src/data/products";
import type {
  CategoryBentoImages,
  LiveCategoryCard,
} from "@/src/lib/storefront";

const DEFAULT_EDITORIAL_CARDS = {
  sneakers: "/images/editorial/card-sneakers.jpg",
  heels: "/images/flagship/card-heels.jpg",
  slides: "/images/flagship/card-slides.jpg",
  boots: "/images/flagship/card-boots.jpg",
  bags: "/images/flagship/card-bags.jpg",
  ridingGear: "/images/editorial/card-riding.jpg",
  accessories: "/images/editorial/card-accessories.jpg",
  sale: "/images/flagship/card-new.jpg",
} as const;

interface EditorialPortraitCategory {
  id: string;
  label: string;
  href: string;
  image: string;
  alt: string;
  badge?: string;
  badgeTone?: "light" | "crimson";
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
  const stripRef = useRef<HTMLDivElement>(null);
  const prefersReducedMotion = useReducedMotion();

  const { scrollYProgress } = useScroll({
    target: stripRef,
    offset: ["start end", "end start"],
  });

  const smoothProgress = useSpring(scrollYProgress, {
    stiffness: 135,
    damping: 26,
    mass: 0.22,
  });

  // Preserved bidirectional scroll-synced subtle studio zoom
  const photoScale = useTransform(smoothProgress, [0.04, 0.58], [1.1, 1]);

  const catalog = liveProducts ?? [];

  const sneakersCount = catalog.filter((p) => p.category === "Sneakers").length;
  const heelsCount = catalog.filter((p) => p.category === "Heels").length;
  const slidesCount = catalog.filter((p) => p.category === "Slides").length;
  const bootsCount = catalog.filter((p) => p.category === "Boots").length;
  const bagsCount = catalog.filter((p) => p.category === "Bags").length;

  const accessoriesCount = catalog.filter((p) =>
    isAccessoryCategory(p.category)
  ).length;

  const saleCount = catalog.filter(
    (p) => typeof p.originalPrice === "number" && p.originalPrice > p.price
  ).length;

  const cards: EditorialPortraitCategory[] = [
    {
      id: "sneakers",
      label: "Sneakers",
      href: "/shop?category=sneakers",
      image: bentoImages?.sneakers || DEFAULT_EDITORIAL_CARDS.sneakers,
      alt: "DREEVV Master-Grade Sneakers",
      badge: sneakersCount > 0 ? `${sneakersCount} Pairs` : "Footwear",
      badgeTone: "light",
    },
    {
      id: "heels",
      label: "Women's Heels",
      href: "/shop?category=heels",
      image: bentoImages?.womenClothing || DEFAULT_EDITORIAL_CARDS.heels,
      alt: "DREEVV Women's Heels & Stiletto Pumps",
      badge: heelsCount > 0 ? `${heelsCount} Styles` : "New Edit",
      badgeTone: "crimson",
    },
    {
      id: "slides",
      label: "Slides & Clogs",
      href: "/shop?category=slides",
      image: DEFAULT_EDITORIAL_CARDS.slides,
      alt: "DREEVV Slides, Clogs & Comfort Mules",
      badge: slidesCount > 0 ? `${slidesCount} Pairs` : "Comfort",
      badgeTone: "light",
    },
    {
      id: "boots",
      label: "Boots",
      href: "/shop?category=boots",
      image: DEFAULT_EDITORIAL_CARDS.boots,
      alt: "DREEVV Chelsea & Ankle Boots",
      badge: bootsCount > 0 ? `${bootsCount} Styles` : "Leather",
      badgeTone: "light",
    },
    {
      id: "bags",
      label: "Bags & Carry",
      href: "/shop?category=bags",
      image: DEFAULT_EDITORIAL_CARDS.bags,
      alt: "DREEVV Side Bags, Chest Slings & Gym Duffles",
      badge: bagsCount > 0 ? `${bagsCount} Styles` : "Carry",
      badgeTone: "light",
    },
    {
      id: "riding-gear",
      label: "Riding Gear",
      href: "/shop?category=riding-gear",
      image: DEFAULT_EDITORIAL_CARDS.ridingGear,
      alt: "DREEVV Alpinestars Protective Riding Jackets & Pants",
      badge: "Level 2",
      badgeTone: "light",
    },
    {
      id: "accessories",
      label: "Accessories & Care",
      href: "/shop?category=accessories",
      image: bentoImages?.accessories || DEFAULT_EDITORIAL_CARDS.accessories,
      alt: "DREEVV Designer Belts, Sunglasses & Shoe Cleaners",
      badge: accessoriesCount > 0 ? "Essentials" : undefined,
      badgeTone: "light",
    },
    {
      id: "sale",
      label: "New & Archive",
      href: "/shop?collection=new",
      image: bentoImages?.sale || DEFAULT_EDITORIAL_CARDS.sale,
      alt: "DREEVV New Drops & Archive Reductions",
      badge: saleCount > 0 ? "Drop 01" : "New",
      badgeTone: "crimson",
    },
  ];

  const loopTrack = prefersReducedMotion ? cards : [...cards, ...cards];

  return (
    <section
      aria-labelledby="shop-by-category-heading"
      className="w-full overflow-hidden bg-[#F4F4F5] py-10 text-[#0A0A0A] md:py-14"
    >
      <div className="mx-auto w-full max-w-[1680px] px-3 sm:px-6 md:px-10">
        {/* Centered Single-Line Scroll-Synced Display Header (100% Preserved Scroll Wave & Hover Wipe) */}
        <div className="mb-5 flex justify-center md:mb-7">
          <EditorialHeading
            id="shop-by-category-heading"
            line1="SHOP BY"
            line2="CATEGORY"
            sticker="8 Collections"
            align="center"
            singleLine
            compactMobile
          />
        </div>
      </div>

      {/* Myriad-Style Continuous Editorial 3:4 Portrait Category Strip */}
      <div
        ref={stripRef}
        className={
          prefersReducedMotion
            ? "no-scrollbar flex gap-3 overflow-x-auto px-3 sm:gap-4 sm:px-6 md:px-10"
            : "w-full overflow-hidden"
        }
      >
        <div
          className={
            prefersReducedMotion
              ? "flex gap-3 sm:gap-4"
              : "animate-dreevv-product-reel gap-3 pl-3 sm:gap-4 sm:pl-4"
          }
        >
          {loopTrack.map((card, idx) => {
            const isDuplicate = !prefersReducedMotion && idx >= cards.length;
            return (
              <Link
                key={`${card.id}-${idx}`}
                href={card.href}
                tabIndex={isDuplicate ? -1 : undefined}
                aria-hidden={isDuplicate ? "true" : undefined}
                className="group flex w-[178px] shrink-0 flex-col focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#E11D2E] sm:w-[228px] lg:w-[256px]"
              >
                {/* Clean Light-Studio 3:4 Portrait Canvas (Zero Dark Gradient Overlay) */}
                <div className="relative aspect-[3/4] w-full overflow-hidden rounded-none bg-[#ECEFF1]">
                  {card.badge && (
                    <span
                      className={`pointer-events-none absolute top-2.5 left-2.5 z-10 px-2 py-0.5 font-sans text-[10.5px] leading-tight font-medium tracking-[0.01em] ${
                        card.badgeTone === "crimson"
                          ? "bg-[#E11D2E] text-white"
                          : "bg-white/92 text-[#111111] shadow-[0_1px_4px_rgba(0,0,0,0.06)]"
                      }`}
                    >
                      {card.badge}
                    </span>
                  )}

                  <EditorialPhotoReveal
                    index={idx % cards.length}
                    columns={5}
                  >
                    <motion.div
                      style={
                        prefersReducedMotion ? undefined : { scale: photoScale }
                      }
                      className="h-full w-full will-change-transform"
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={card.image}
                        alt={isDuplicate ? "" : card.alt}
                        loading="lazy"
                        decoding="async"
                        className="lazyload h-full w-full object-cover object-center transition-transform duration-500 ease-out group-hover:scale-[1.04]"
                      />
                    </motion.div>
                  </EditorialPhotoReveal>
                </div>

                {/* Clean Minimal Caption Below Photo (Myriad Proportion & Typography) */}
                <span className="mt-2.5 truncate font-sans text-[13px] leading-snug font-normal text-[#111111] transition-colors duration-200 group-hover:text-[#E11D2E]">
                  {card.label}
                </span>
              </Link>
            );
          })}
        </div>
      </div>
    </section>
  );
}
