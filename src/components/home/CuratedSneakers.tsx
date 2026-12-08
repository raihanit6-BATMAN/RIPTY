"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { ArrowRight, Check, Plus, X } from "lucide-react";
import {
  CURATED_SNEAKERS,
  SNEAKER_BRAND_FILTERS,
  type SneakerBrandFilter,
  type SneakerItem,
  type SneakerSize,
} from "@/src/data/sneakers";
import { useCart } from "@/src/context/CartContext";

const CARD_EASE: [number, number, number, number] = [0.22, 1, 0.36, 1];

interface SneakerCardProps {
  sneaker: SneakerItem;
}

function SneakerCard({ sneaker }: SneakerCardProps) {
  const { addToCart } = useCart();
  const [isPickerOpen, setIsPickerOpen] = useState(false);
  const [addedSize, setAddedSize] = useState<SneakerSize | null>(null);
  const [hoverImgFailed, setHoverImgFailed] = useState(false);
  const resetTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (resetTimerRef.current) {
        window.clearTimeout(resetTimerRef.current);
      }
    };
  }, []);

  const handleSelectSize = (size: SneakerSize) => {
    addToCart({
      name: sneaker.name,
      size,
      price: sneaker.price,
    });
    setAddedSize(size);

    if (resetTimerRef.current) {
      window.clearTimeout(resetTimerRef.current);
    }
    resetTimerRef.current = window.setTimeout(() => {
      setAddedSize(null);
      setIsPickerOpen(false);
    }, 1250);
  };

  return (
    <motion.article
      layout
      initial={{ opacity: 0, y: 18, scale: 0.98 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, scale: 0.96 }}
      transition={{ duration: 0.38, ease: CARD_EASE }}
      className="group flex flex-col rounded-2xl border border-[#E4E4E7] bg-white p-2.5 transition-all duration-300 hover:-translate-y-0.5 hover:border-[#111214]/25 hover:shadow-[0_20px_44px_rgba(17,18,20,0.06)]"
    >
      {/* Architectural 4:5 Studio Image Container */}
      <div className="relative aspect-[4/5] w-full overflow-hidden rounded-xl border border-black/[0.04] bg-[#F4F4F6]">
        {/* Top-Left Minimal Monochrome Micro-Badge */}
        {sneaker.badge && (
          <div className="pointer-events-none absolute top-3 left-3 z-20">
            <span className="inline-flex items-center rounded-full border border-black/10 bg-white/92 px-2.5 py-1 font-mono text-[10px] leading-none font-semibold tracking-[0.12em] text-[#111214] uppercase backdrop-blur-xs">
              {sneaker.badge}
            </span>
          </div>
        )}

        {/* Primary Angle (Side Profile) */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={sneaker.primaryImage}
          alt={`${sneaker.name} side profile`}
          loading="lazy"
          decoding="async"
          className={`h-full w-full object-cover object-center transition-all duration-500 ease-out group-hover:scale-[1.04] ${
            hoverImgFailed ? "opacity-100" : "group-hover:opacity-0"
          }`}
        />

        {/* Hover Alternate Angle (Top-Down / Sole / Quarter) */}
        {!hoverImgFailed && (
          /* eslint-disable-next-line @next/next/no-img-element */
          <img
            src={sneaker.hoverImage}
            alt={`${sneaker.name} alternate angle`}
            loading="lazy"
            decoding="async"
            aria-hidden="true"
            onError={() => setHoverImgFailed(true)}
            className="pointer-events-none absolute inset-0 h-full w-full object-cover object-center opacity-0 transition-all duration-500 ease-out group-hover:scale-[1.04] group-hover:opacity-100"
          />
        )}

        {/* Subtle bottom contrast veil on hover */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-black/18 to-transparent opacity-0 transition-opacity duration-300 group-hover:opacity-100"
        />

        {/* Quick Add (+) Trigger & Inline Glassmorphic Quick Size Picker */}
        <AnimatePresence mode="wait">
          {!isPickerOpen && !addedSize ? (
            <motion.button
              key="quick-add-trigger"
              type="button"
              onClick={() => setIsPickerOpen(true)}
              aria-label={`Quick add ${sneaker.name}`}
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.9 }}
              transition={{ duration: 0.18 }}
              className="absolute right-3 bottom-3 z-20 flex h-10 w-10 items-center justify-center rounded-full bg-[#111214] text-white shadow-[0_10px_24px_rgba(17,18,20,0.26)] transition-all duration-300 ease-out hover:scale-105 hover:bg-black focus-visible:translate-y-0 focus-visible:opacity-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#111214] lg:translate-y-2.5 lg:opacity-0 lg:group-hover:translate-y-0 lg:group-hover:opacity-100"
            >
              <Plus className="h-4 w-4" strokeWidth={2.2} />
            </motion.button>
          ) : (
            <motion.div
              key="quick-size-picker"
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 10 }}
              transition={{ duration: 0.22, ease: CARD_EASE }}
              className="absolute inset-x-2.5 bottom-2.5 z-30 overflow-hidden rounded-xl border border-black/10 bg-white/90 p-3 shadow-[0_16px_36px_rgba(17,18,20,0.18)] backdrop-blur-xl"
            >
              {addedSize ? (
                <div className="flex h-14 items-center justify-center gap-2 rounded-lg bg-[#111214] px-3 text-white">
                  <Check className="h-4 w-4 shrink-0" strokeWidth={2.4} />
                  <span className="font-sans text-xs font-semibold tracking-tight">
                    Added to Bag ✓
                  </span>
                  <span className="font-mono text-[11px] text-white/65">
                    EU {addedSize}
                  </span>
                </div>
              ) : (
                <div>
                  <div className="mb-2 flex items-center justify-between">
                    <span className="font-mono text-[10px] font-semibold tracking-[0.14em] text-[#55575D] uppercase">
                      Quick Add · EU Size
                    </span>
                    <button
                      type="button"
                      onClick={() => setIsPickerOpen(false)}
                      aria-label="Close size picker"
                      className="flex h-5 w-5 items-center justify-center rounded-full text-[#55575D] transition-colors hover:bg-black/8 hover:text-[#111214]"
                    >
                      <X className="h-3.5 w-3.5" strokeWidth={2} />
                    </button>
                  </div>

                  <div className="grid grid-cols-6 gap-1.5">
                    {sneaker.sizes.map((size) => (
                      <button
                        key={size}
                        type="button"
                        onClick={() => handleSelectSize(size)}
                        className="flex h-8 items-center justify-center rounded-lg border border-black/10 bg-white font-mono text-xs font-semibold text-[#111214] transition-all duration-150 hover:border-[#111214] hover:bg-[#111214] hover:text-white focus-visible:outline-2 focus-visible:outline-[#111214]"
                      >
                        {size}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Minimal Metadata Below Image (Strictly No Color Swatches) */}
      <div className="flex flex-col gap-1 px-1.5 pt-3.5 pb-1.5">
        <span className="font-mono text-[10px] font-medium tracking-[0.14em] text-[#686A70] uppercase">
          {sneaker.brand}
        </span>
        <div className="flex items-baseline justify-between gap-3">
          <h3 className="truncate font-sans text-[15px] font-semibold tracking-[-0.01em] text-[#111214]">
            {sneaker.name}
          </h3>
          <span className="shrink-0 font-mono text-sm font-semibold text-[#111214] tabular-nums">
            ${sneaker.price}
          </span>
        </div>
      </div>
    </motion.article>
  );
}

export function CuratedSneakers() {
  const prefersReducedMotion = useReducedMotion();
  const [activeBrand, setActiveBrand] = useState<SneakerBrandFilter>("All");

  const filteredSneakers =
    activeBrand === "All"
      ? CURATED_SNEAKERS
      : CURATED_SNEAKERS.filter((item) => item.brand === activeBrand);

  return (
    <section
      id="sneakers"
      aria-labelledby="curated-sneakers-heading"
      className="relative w-full scroll-mt-18 bg-[#FAF9F7] py-24 text-[#111214] md:py-32"
    >
      {/* Anchor target for Hero CTA / Shop All */}
      <div id="shop-all" className="absolute -top-18" aria-hidden="true" />

      <div className="mx-auto max-w-[1440px] px-5 sm:px-8 lg:px-12">
        {/* Section Header + Sliding Pill Brand Filter Tabs */}
        <div className="mb-12 flex flex-col items-start justify-between gap-6 border-b border-[#E4E4E0] pb-7 lg:flex-row lg:items-end">
          <div>
            <div className="mb-3 inline-flex items-center gap-2.5 font-mono text-xs font-medium tracking-[0.14em] text-[#5C5E64] uppercase">
              <span
                aria-hidden="true"
                className="h-2 w-2 rounded-full bg-[#111214] ring-4 ring-[#111214]/10"
              />
              <span>02 / FOOTWEAR ROTATION</span>
            </div>
            <h2
              id="curated-sneakers-heading"
              className="font-display text-3xl leading-none font-black tracking-[-0.035em] text-[#111214] uppercase sm:text-4xl lg:text-[2.75rem]"
            >
              CURATED SNEAKERS
            </h2>
          </div>

          {/* Pill-Style Brand Filter Tabs with Framer Motion layoutId */}
          <div
            role="tablist"
            aria-label="Filter sneakers by brand"
            className="flex max-w-full flex-wrap items-center gap-1 rounded-full border border-[#E2E2DE] bg-[#F0F0EE] p-1"
          >
            {SNEAKER_BRAND_FILTERS.map((brand) => {
              const isActive = activeBrand === brand;

              return (
                <button
                  key={brand}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  onClick={() => setActiveBrand(brand)}
                  className={`relative rounded-full px-4 py-2 font-sans text-xs font-semibold transition-colors duration-200 sm:px-5 sm:text-[13px] ${
                    isActive
                      ? "text-white"
                      : "text-[#55575D] hover:text-[#111214]"
                  } focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#111214]`}
                >
                  {isActive && (
                    <motion.span
                      layoutId="sneaker-brand-filter-pill"
                      transition={
                        prefersReducedMotion
                          ? { duration: 0 }
                          : { type: "spring", stiffness: 420, damping: 34 }
                      }
                      className="absolute inset-0 rounded-full bg-[#111214] shadow-xs"
                    />
                  )}
                  <span className="relative z-10">{brand}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Responsive 4-Column Product Grid */}
        <motion.div
          layout
          className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4"
        >
          <AnimatePresence mode="popLayout">
            {filteredSneakers.map((sneaker) => (
              <SneakerCard key={sneaker.id} sneaker={sneaker} />
            ))}
          </AnimatePresence>
        </motion.div>

        {/* Bottom Centered Minimal Outline Button with Smooth Hover Fill */}
        <div className="mt-16 flex justify-center">
          <Link
            href="#sneakers"
            className="group relative inline-flex h-12 items-center justify-center gap-2.5 overflow-hidden rounded-full border border-[#111214]/25 bg-transparent px-8 font-sans text-sm font-semibold text-[#111214] transition-colors duration-300 hover:border-[#111214] hover:text-white focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#111214]"
          >
            <span
              aria-hidden="true"
              className="absolute inset-0 origin-bottom scale-y-0 bg-[#111214] transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-y-100"
            />
            <span className="relative z-10">View All Sneakers</span>
            <ArrowRight
              className="relative z-10 h-4 w-4 transition-transform duration-300 group-hover:translate-x-1"
              strokeWidth={1.85}
            />
          </Link>
        </div>
      </div>
    </section>
  );
}
