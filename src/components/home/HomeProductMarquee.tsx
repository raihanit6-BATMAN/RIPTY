"use client";

import { useRef, type MouseEvent } from "react";
import Link from "next/link";
import { motion, useReducedMotion } from "framer-motion";
import { ChevronLeft, ChevronRight, Heart } from "lucide-react";
import { formatPrice } from "@/src/config/store";
import { PRODUCTS, type Product } from "@/src/data/products";
import { useCart } from "@/src/context/CartContext";

const MIXED_SLUGS = [
  "adidas-handball-spezial-suede",
  "real-madrid-home-player-issue-jersey",
  "dreevv-480gsm-boxy-hoodie",
  "structured-6-panel-twill-cap",
  "nike-dunk-low-retro-panda",
  "fc-barcelona-home-player-edition-jersey",
  "dreevv-280gsm-drop-shoulder-tee",
  "new-balance-9060-sea-salt",
] as const;

function getMixedProducts(): Product[] {
  const picked: Product[] = [];
  const seen = new Set<string>();

  for (const slug of MIXED_SLUGS) {
    const found = PRODUCTS.find((item) => item.slug === slug);
    if (found && !seen.has(found.id)) {
      picked.push(found);
      seen.add(found.id);
    }
  }

  for (const item of PRODUCTS) {
    if (picked.length >= 10) break;
    if (!seen.has(item.id)) {
      picked.push(item);
      seen.add(item.id);
    }
  }

  return picked;
}

function getMicroBadge(product: Product, index: number): "NEW" | "HOT" | null {
  if (product.badge?.toLowerCase().includes("new") || index === 0 || index === 4) {
    return "NEW";
  }
  if (
    product.badge?.toLowerCase().includes("best") ||
    product.badge?.toLowerCase().includes("limited") ||
    index === 1 ||
    index === 5
  ) {
    return "HOT";
  }
  return null;
}

export function HomeProductMarquee() {
  const prefersReducedMotion = useReducedMotion();
  const { isWishlisted, toggleWishlist } = useCart();
  const trackRef = useRef<HTMLDivElement>(null);

  const mixedProducts = getMixedProducts();

  const handleWishlistClick = (
    e: MouseEvent<HTMLButtonElement>,
    productId: string
  ) => {
    e.preventDefault();
    e.stopPropagation();
    toggleWishlist(productId);
  };

  const slideBy = (direction: -1 | 1) => {
    const el = trackRef.current;
    if (!el) return;

    const maxScroll = el.scrollWidth - el.clientWidth;
    if (maxScroll <= 0) return;

    const step = el.clientWidth * 0.78;
    if (direction === 1 && el.scrollLeft >= maxScroll - 8) {
      el.scrollTo({ left: 0, behavior: "smooth" });
    } else if (direction === -1 && el.scrollLeft <= 8) {
      el.scrollTo({ left: maxScroll, behavior: "smooth" });
    } else {
      el.scrollBy({ left: direction * step, behavior: "smooth" });
    }
  };

  return (
    <section
      id="shop-all"
      aria-labelledby="home-best-sellers-heading"
      className="relative w-full scroll-mt-20 overflow-x-clip bg-[#FFFFFF] py-16 text-[#0A0A0A] md:py-24"
    >
      <div id="catalog" className="absolute -top-20" aria-hidden="true" />

      <div className="mx-auto w-full max-w-[1680px] px-4 md:px-10">
        {/* Header Row */}
        <div className="mb-8 flex flex-wrap items-end justify-between gap-4 md:mb-10">
          <div>
            <p className="font-mono text-[11px] font-semibold tracking-[0.22em] text-[#E11D2E] uppercase">
              • MIXED ROTATION
            </p>
            <h2
              id="home-best-sellers-heading"
              className="mt-1.5 font-display text-3xl leading-none font-bold tracking-tight text-[#0A0A0A] uppercase sm:text-4xl md:text-5xl"
            >
              BEST SELLERS<span className="text-[#E11D2E]">.</span>
            </h2>
          </div>

          <Link
            href="/shop"
            className="inline-flex items-center justify-center rounded-full border border-[#0A0A0A] px-6 py-2.5 font-sans text-xs font-semibold tracking-[0.16em] text-[#0A0A0A] uppercase transition-all duration-300 hover:border-[#E11D2E] hover:bg-[#E11D2E] hover:text-white active:scale-[0.97]"
          >
            VIEW ALL
          </Link>
        </div>

        {/* Single-Row Mixed Product Carousel with Outer < > Arrows on Desktop */}
        <div className="relative flex items-center gap-3 lg:gap-4">
          {/* Left Arrow Button (Desktop) */}
          <button
            type="button"
            onClick={() => slideBy(-1)}
            aria-label="Previous products"
            className="hidden h-10 w-10 shrink-0 items-center justify-center text-[#0A0A0A] transition-all duration-200 hover:scale-110 hover:text-[#E11D2E] active:scale-95 focus-visible:outline-2 focus-visible:outline-[#0A0A0A] lg:flex"
          >
            <ChevronLeft className="h-6 w-6" strokeWidth={1.6} />
          </button>

          {/* Horizontal Single-Row Track: 4 Visible on Desktop, Swipeable Snap on Mobile/Tablet */}
          <div
            ref={trackRef}
            className="flex min-w-0 flex-1 snap-x snap-mandatory gap-4 overflow-x-auto scroll-smooth [scrollbar-width:none] [-ms-overflow-style:none] md:gap-5 [&::-webkit-scrollbar]:hidden"
          >
            {mixedProducts.map((product, idx) => {
              const primaryImg = product.colors[0]?.images[0] ?? "";
              const hoverImg = product.colors[0]?.images[1] ?? primaryImg;
              const wishlisted = isWishlisted(product.id);
              const microBadge = getMicroBadge(product, idx);

              return (
                <Link
                  key={product.id}
                  href={`/product/${product.slug}`}
                  className="group flex w-[70vw] shrink-0 snap-start flex-col transition-transform duration-150 active:scale-[0.985] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#0A0A0A] sm:w-[44vw] md:w-[31%] lg:w-[calc((100%-60px)/4)]"
                >
                  {/* Clean Studio #F4F4F4 Portrait Card Surface */}
                  <div className="relative aspect-[3/3.6] w-full overflow-hidden bg-[#F4F4F4]">
                    {/* Minimal Crimson Red Micro-Badge */}
                    {microBadge && (
                      <span className="pointer-events-none absolute top-2.5 left-2.5 z-10 bg-[#E11D2E] px-2 py-0.5 font-mono text-[9px] font-bold tracking-widest text-white uppercase">
                        {microBadge}
                      </span>
                    )}

                    {/* Top-Right Wishlist Heart Button (Crimson Pop) */}
                    <motion.button
                      type="button"
                      whileTap={
                        prefersReducedMotion ? undefined : { scale: 0.85 }
                      }
                      transition={{
                        type: "spring",
                        stiffness: 520,
                        damping: 22,
                      }}
                      onClick={(e) => handleWishlistClick(e, product.id)}
                      aria-label={
                        wishlisted
                          ? `Remove ${product.name} from wishlist`
                          : `Save ${product.name} to wishlist`
                      }
                      aria-pressed={wishlisted}
                      className="absolute top-2.5 right-2.5 z-20 flex h-8 w-8 items-center justify-center rounded-full bg-white/90 text-[#111111] transition-colors duration-150 hover:bg-white"
                    >
                      <motion.span
                        key={wishlisted ? "saved" : "unsaved"}
                        initial={
                          wishlisted && !prefersReducedMotion
                            ? { scale: 0.7 }
                            : false
                        }
                        animate={
                          wishlisted && !prefersReducedMotion
                            ? { scale: [0.7, 1.35, 0.92, 1] }
                            : { scale: 1 }
                        }
                        transition={{
                          type: "spring",
                          stiffness: 520,
                          damping: 16,
                        }}
                        className="flex items-center justify-center"
                      >
                        <Heart
                          className={`h-3.5 w-3.5 transition-colors ${
                            wishlisted ? "text-[#E11D2E]" : "text-[#111111]"
                          }`}
                          strokeWidth={1.75}
                          fill={wishlisted ? "#E11D2E" : "none"}
                        />
                      </motion.span>
                    </motion.button>

                    {/* Primary Studio Photo */}
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={primaryImg}
                      alt={product.name}
                      loading="lazy"
                      decoding="async"
                      className={`h-full w-full object-cover object-center transition-all duration-500 ease-out group-hover:scale-[1.04] ${
                        hoverImg !== primaryImg ? "group-hover:opacity-0" : ""
                      }`}
                    />

                    {/* Second Angle on Hover */}
                    {hoverImg !== primaryImg && (
                      /* eslint-disable-next-line @next/next/no-img-element */
                      <img
                        src={hoverImg}
                        alt=""
                        aria-hidden="true"
                        loading="lazy"
                        decoding="async"
                        className="pointer-events-none absolute inset-0 h-full w-full object-cover object-center opacity-0 transition-all duration-500 ease-out group-hover:scale-[1.04] group-hover:opacity-100"
                      />
                    )}
                  </div>

                  {/* Ultra-Clean Minimal Bottom Row: Title Left + Price Right */}
                  <div className="mt-3 flex items-baseline justify-between gap-3">
                    <h3 className="min-w-0 truncate font-sans text-xs font-semibold text-[#111111] uppercase">
                      {product.name}
                    </h3>
                    <span className="shrink-0 font-sans text-xs font-semibold text-[#111111] tabular-nums">
                      {formatPrice(product.price)}
                    </span>
                  </div>
                </Link>
              );
            })}
          </div>

          {/* Right Arrow Button (Desktop) */}
          <button
            type="button"
            onClick={() => slideBy(1)}
            aria-label="Next products"
            className="hidden h-10 w-10 shrink-0 items-center justify-center text-[#0A0A0A] transition-all duration-200 hover:scale-110 hover:text-[#E11D2E] active:scale-95 focus-visible:outline-2 focus-visible:outline-[#0A0A0A] lg:flex"
          >
            <ChevronRight className="h-6 w-6" strokeWidth={1.6} />
          </button>
        </div>
      </div>
    </section>
  );
}
