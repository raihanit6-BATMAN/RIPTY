"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import { motion, useReducedMotion } from "framer-motion";
import { ArrowRight, ChevronDown, ChevronUp } from "lucide-react";
import { PRODUCTS, type Product } from "@/src/data/products";
import { ProductCard } from "@/src/components/catalog/ProductCard";
import { EditorialHeading } from "@/src/components/ui/EditorialHeading";

// Curated priority slugs first when falling back to static catalog
const ARRIVAL_SLUGS = [
  "adidas-handball-spezial-suede",
  "dreevv-480gsm-boxy-hoodie",
  "real-madrid-home-player-issue-jersey",
  "structured-6-panel-twill-cap",
] as const;

// 6 full rows on Desktop (4 cols x 6 = 24) and 6 full rows on Mobile (2 cols x 6 = 12)
const INITIAL_DESKTOP_COUNT = 24;
const INITIAL_MOBILE_COUNT = 12;

function getFallbackArrivals(): Product[] {
  const picked: Product[] = [];
  const seen = new Set<string>();

  for (const slug of ARRIVAL_SLUGS) {
    const found = PRODUCTS.find((item) => item.slug === slug);
    if (found && !seen.has(found.id)) {
      picked.push(found);
      seen.add(found.id);
    }
  }

  for (const item of PRODUCTS) {
    if (!seen.has(item.id)) {
      picked.push(item);
      seen.add(item.id);
    }
  }

  return picked;
}

function FlipButtonLabel({ label }: { label: string }) {
  return (
    <span className="relative inline-block h-[1.3em] overflow-hidden leading-[1.3em] [perspective:500px]">
      <span className="block origin-bottom transition-[transform,opacity] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:-translate-y-full group-hover:[transform:translateY(-100%)_rotateX(75deg)] group-hover:opacity-0 motion-reduce:transition-none">
        {label}
      </span>
      <span
        aria-hidden="true"
        className="absolute inset-0 block origin-top opacity-0 transition-[transform,opacity] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] [transform:translateY(100%)_rotateX(-75deg)] group-hover:opacity-100 group-hover:[transform:translateY(0%)_rotateX(0deg)] motion-reduce:hidden"
      >
        {label}
      </span>
    </span>
  );
}

export function NewArrivals({ liveProducts }: { liveProducts?: Product[] } = {}) {
  const allProducts =
    liveProducts && liveProducts.length > 0
      ? liveProducts
      : getFallbackArrivals();

  const [showAll, setShowAll] = useState(false);
  const actionAnchorRef = useRef<HTMLDivElement>(null);
  const prefersReducedMotion = useReducedMotion();

  const visibleProducts = showAll
    ? allProducts
    : allProducts.slice(0, INITIAL_DESKTOP_COUNT);

  const hasMoreForDesktop = allProducts.length > INITIAL_DESKTOP_COUNT;
  const hasMoreForMobile = allProducts.length > INITIAL_MOBILE_COUNT;
  const canToggleMore = hasMoreForDesktop || hasMoreForMobile;

  const handleShowLess = () => {
    setShowAll(false);
    // Smoothly bring the collapsed bottom action back into comfortable view
    window.requestAnimationFrame(() => {
      actionAnchorRef.current?.scrollIntoView({
        behavior: prefersReducedMotion ? "auto" : "smooth",
        block: "center",
      });
    });
  };

  return (
    <section
      id="shop-all"
      aria-labelledby="new-arrivals-heading"
      className="relative w-full scroll-mt-20 bg-[#F4F4F5] py-14 text-[#0A0A0A] md:py-20"
    >
      <div id="catalog" className="absolute -top-20" aria-hidden="true" />

      <div className="mx-auto w-full max-w-[1680px] px-3 sm:px-6 md:px-10">
        {/* Preserved Scroll-Synced Single-Line Display Header + Slim Red CTA */}
        <div className="mb-6 flex flex-wrap items-end justify-between gap-3 border-b-2 border-[#E11D2E]/15 pb-4 sm:mb-8 sm:gap-6 sm:pb-6 md:mb-10">
          <EditorialHeading
            id="new-arrivals-heading"
            eyebrow="DROP 01 ROTATION"
            line1="FRESH DROPS"
            line2="NEW ARRIVALS"
            sticker="Just landed"
            singleLine
            compactMobile
          />

          <Link
            href="/shop"
            className="group inline-flex items-center gap-1.5 rounded-full border border-[#E11D2E] bg-[#FFFFFF] px-3.5 py-1.5 font-display text-xs font-extrabold tracking-[0.08em] text-[#E11D2E] uppercase transition-[background-color,color,transform] duration-200 hover:bg-[#E11D2E] hover:text-white active:scale-95 sm:border-[1.5px] sm:px-4 sm:py-1.5 sm:text-sm"
          >
            <span>SHOP ALL</span>
            <ArrowRight
              className="h-3 w-3 transition-transform duration-200 group-hover:translate-x-0.5 sm:h-3.5 sm:w-3.5"
              strokeWidth={2.2}
            />
          </Link>
        </div>

        {/* Initial 6 Rows (4x6=24 Desktop, 2x6=12 Mobile) -> Uniform Tight Gap */}
        <div className="grid grid-cols-2 gap-x-1.5 gap-y-4 md:gap-x-2 md:gap-y-5 lg:grid-cols-4 lg:gap-x-1.5 lg:gap-y-5 xl:gap-x-2">
          {visibleProducts.map((product, idx) => {
            const hideOnMobileInitially =
              !showAll && idx >= INITIAL_MOBILE_COUNT;
            const isNewlyExpanded = showAll && idx >= INITIAL_MOBILE_COUNT;

            return (
              <motion.div
                key={product.id}
                initial={
                  isNewlyExpanded && !prefersReducedMotion
                    ? { opacity: 0, y: 12 }
                    : false
                }
                animate={{ opacity: 1, y: 0 }}
                transition={{
                  duration: 0.24,
                  delay:
                    isNewlyExpanded && !prefersReducedMotion
                      ? Math.min((idx - INITIAL_MOBILE_COUNT) * 0.02, 0.16)
                      : 0,
                  ease: [0.22, 1, 0.36, 1],
                }}
                className={hideOnMobileInitially ? "hidden lg:block" : undefined}
              >
                <ProductCard product={product} />
              </motion.div>
            );
          })}
        </div>

        {/* Centered Slim Glassy Rounded Pill Controls: SHOP MORE / SHOW LESS + EXPLORE ALL */}
        <div
          ref={actionAnchorRef}
          className="mt-9 flex flex-wrap items-center justify-center gap-2.5 pb-2 md:mt-11"
        >
          {!showAll && canToggleMore && (
            <button
              type="button"
              onClick={() => setShowAll(true)}
              className={`group inline-flex h-9.5 cursor-pointer items-center justify-center gap-2 rounded-full border border-white/20 bg-[#111111]/85 px-6 font-sans text-[11.5px] font-semibold tracking-[0.14em] text-white uppercase shadow-[0_8px_24px_rgba(17,17,17,0.18),inset_0_1px_0_rgba(255,255,255,0.22)] backdrop-blur-md transition-[transform,background-color,box-shadow,border-color] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] hover:-translate-y-1 hover:scale-[1.03] hover:border-[#E11D2E]/50 hover:bg-[#E11D2E]/92 hover:shadow-[0_14px_30px_rgba(225,29,46,0.32),inset_0_1px_0_rgba(255,255,255,0.3)] active:scale-[0.97] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#111111] ${
                !hasMoreForDesktop ? "lg:hidden" : ""
              }`}
            >
              <FlipButtonLabel label="SHOP MORE" />
              <ChevronDown
                className="h-3.5 w-3.5 transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:translate-y-0.5"
                strokeWidth={2.2}
              />
            </button>
          )}

          {showAll && canToggleMore && (
            <button
              type="button"
              onClick={handleShowLess}
              className="group inline-flex h-9.5 cursor-pointer items-center justify-center gap-2 rounded-full border border-white/20 bg-[#111111]/85 px-6 font-sans text-[11.5px] font-semibold tracking-[0.14em] text-white uppercase shadow-[0_8px_24px_rgba(17,17,17,0.18),inset_0_1px_0_rgba(255,255,255,0.22)] backdrop-blur-md transition-[transform,background-color,box-shadow,border-color] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] hover:-translate-y-1 hover:scale-[1.03] hover:border-[#E11D2E]/50 hover:bg-[#E11D2E]/92 hover:shadow-[0_14px_30px_rgba(225,29,46,0.32),inset_0_1px_0_rgba(255,255,255,0.3)] active:scale-[0.97] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#111111]"
            >
              <FlipButtonLabel label="SHOW LESS" />
              <ChevronUp
                className="h-3.5 w-3.5 transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:-translate-y-0.5"
                strokeWidth={2.2}
              />
            </button>
          )}

          {(showAll || !hasMoreForDesktop) && (
            <Link
              href="/shop"
              className={`group inline-flex h-9.5 items-center justify-center gap-2 rounded-full border border-black/15 bg-white/80 px-6 font-sans text-[11.5px] font-semibold tracking-[0.14em] text-[#111111] uppercase shadow-[0_6px_20px_rgba(17,17,17,0.08),inset_0_1px_0_rgba(255,255,255,0.9)] backdrop-blur-md transition-[transform,background-color,color,box-shadow,border-color] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] hover:-translate-y-1 hover:scale-[1.03] hover:border-[#E11D2E] hover:bg-[#E11D2E] hover:text-white hover:shadow-[0_14px_30px_rgba(225,29,46,0.28)] active:scale-[0.97] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#111111] ${
                !showAll && hasMoreForMobile ? "hidden lg:inline-flex" : ""
              }`}
            >
              <FlipButtonLabel label="EXPLORE ALL" />
              <ArrowRight
                className="h-3.5 w-3.5 transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:translate-x-1"
                strokeWidth={2.2}
              />
            </Link>
          )}
        </div>
      </div>
    </section>
  );
}
