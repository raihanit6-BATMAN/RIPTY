"use client";

import Link from "next/link";
import { motion, useReducedMotion } from "framer-motion";
import { ArrowRight } from "lucide-react";
import { PRODUCTS, type Product } from "@/src/data/products";
import { ProductCard } from "@/src/components/catalog/ProductCard";
import { EditorialHeading } from "@/src/components/ui/EditorialHeading";

// Curated priority slugs first, then filled up to 12 items (3 desktop rows x 4 cards)
const ARRIVAL_SLUGS = [
  "adidas-handball-spezial-suede",
  "dreevv-480gsm-boxy-hoodie",
  "real-madrid-home-player-issue-jersey",
  "structured-6-panel-twill-cap",
] as const;

const MAX_ARRIVALS = 12;

function getTwelveNewArrivals(): Product[] {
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
    if (picked.length >= MAX_ARRIVALS) break;
    if (!seen.has(item.id)) {
      picked.push(item);
      seen.add(item.id);
    }
  }

  return picked.slice(0, MAX_ARRIVALS);
}

export function NewArrivals({ liveProducts }: { liveProducts?: Product[] } = {}) {
  const products =
    liveProducts && liveProducts.length > 0
      ? liveProducts.slice(0, MAX_ARRIVALS)
      : getTwelveNewArrivals();
  const prefersReducedMotion = useReducedMotion();

  return (
    <section
      id="shop-all"
      aria-labelledby="new-arrivals-heading"
      className="relative w-full scroll-mt-20 bg-[#FFFFFF] py-16 text-[#0A0A0A] md:py-24"
    >
      <div id="catalog" className="absolute -top-20" aria-hidden="true" />

      <div className="mx-auto w-full max-w-[1680px] px-4 md:px-10">
        {/* Big Readable 2-Line Stacked Display Header + Red CTA */}
        <motion.div
          initial={prefersReducedMotion ? false : { opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.2 }}
          transition={{ duration: 0.48, ease: [0.22, 1, 0.36, 1] }}
          className="mb-10 flex flex-wrap items-end justify-between gap-6 border-b-2 border-[#E11D2E]/15 pb-6 md:mb-12"
        >
          <EditorialHeading
            id="new-arrivals-heading"
            eyebrow="DROP 01 ROTATION"
            line1="FRESH DROPS"
            line2="NEW ARRIVALS"
            sticker="Just landed"
          />

          <Link
            href="/shop"
            className="group inline-flex items-center gap-2 rounded-full border-2 border-[#E11D2E] bg-[#FFFFFF] px-6 py-2.5 font-display text-lg font-extrabold tracking-[0.06em] text-[#E11D2E] uppercase transition-all duration-200 hover:bg-[#E11D2E] hover:text-white active:scale-95"
          >
            <span>SHOP ALL</span>
            <ArrowRight
              className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-1"
              strokeWidth={2.2}
            />
          </Link>
        </motion.div>

        {/* 3 Desktop Rows of 4 Red-Accent Hover Studio Cards (12 Products) */}
        <div className="grid grid-cols-2 gap-x-3 gap-y-8 md:gap-x-4 md:gap-y-10 lg:grid-cols-4">
          {products.map((product, idx) => (
            <motion.div
              key={product.id}
              initial={prefersReducedMotion ? false : { opacity: 0, y: 24 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.1 }}
              transition={{
                duration: 0.45,
                delay: prefersReducedMotion ? 0 : (idx % 4) * 0.05,
                ease: [0.22, 1, 0.36, 1],
              }}
            >
              <ProductCard product={product} />
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}
