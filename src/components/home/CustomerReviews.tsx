"use client";

import Link from "next/link";
import { Check } from "lucide-react";
import { EditorialHeading } from "@/src/components/ui/EditorialHeading";

interface ReviewEntry {
  id: string;
  author: string;
  city: string;
  quote: string;
  productTag: string;
  productSlug: string;
}

const REVIEWS: readonly ReviewEntry[] = [
  {
    id: "rev-1",
    author: "Rafiq H.",
    city: "Dhaka",
    quote:
      "Leather grain, toe-box shape, and midsole stitching are dead-on. Arrived double-boxed in under 24 hours after QC inspection.",
    productTag: "NIKE DUNK LOW",
    productSlug: "nike-dunk-low-retro-panda",
  },
  {
    id: "rev-2",
    author: "Farhan K.",
    city: "Sylhet",
    quote:
      "Player-issue crest heat-press and breathable jacquard knit feel identical to match-day kits. Cleanest jersey pickup in my rotation.",
    productTag: "REAL MADRID 24/25 JERSEY",
    productSlug: "real-madrid-home-player-issue-jersey",
  },
  {
    id: "rev-3",
    author: "Zahin A.",
    city: "Chattogram",
    quote:
      "True 480GSM boxy drape that holds its shoulder line after repeated washes. Heavyweight structure without feeling stiff.",
    productTag: "OVERSIZED HOODIE",
    productSlug: "dreevv-480gsm-boxy-hoodie",
  },
];

export function CustomerReviews() {
  return (
    <section
      aria-labelledby="verified-reviews-heading"
      className="w-full border-t-2 border-[#E11D2E]/15 bg-[#FFF7F8] py-16 text-[#0A0A0A] md:py-24"
    >
      <div className="mx-auto w-full max-w-[1680px] px-4 md:px-10">
        {/* Big Readable 2-Line Stacked Display Header + Rating Badge */}
        <div className="mb-10 flex flex-col justify-between gap-5 border-b-2 border-[#E11D2E]/15 pb-6 sm:flex-row sm:items-end md:mb-12">
          <EditorialHeading
            id="verified-reviews-heading"
            eyebrow="REAL COLLECTORS"
            line1="VERIFIED"
            line2="BUYER REVIEWS"
            sticker="10,000+ Sold"
          />

          <div className="inline-flex flex-wrap items-center gap-2.5 self-start rounded-full border border-[#E11D2E]/25 bg-[#FFFFFF] px-4 py-2 shadow-xs sm:self-auto">
            <span
              aria-label="Average rating 4.9 out of 5.0 stars"
              className="font-display text-lg leading-none font-black tracking-[0.08em] text-[#E11D2E] tabular-nums select-none"
            >
              ★★★★★ 4.9 / 5.0
            </span>
            <span className="font-sans text-xs font-semibold text-neutral-600">
              Verified Buyers
            </span>
          </div>
        </div>

        {/* 3-Column Crisp White Review Cards with Crimson Accent Borders */}
        <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
          {REVIEWS.map((review) => (
            <article
              key={review.id}
              className="group flex flex-col justify-between rounded-none border border-[#E11D2E]/15 border-t-4 border-t-[#E11D2E] bg-[#FFFFFF] p-6 shadow-[0_10px_30px_rgba(200,16,46,0.04)] transition-all duration-200 hover:-translate-y-1 hover:shadow-[0_16px_38px_rgba(200,16,46,0.1)] md:p-7"
            >
              <div>
                {/* Crimson Red 5-Star Row */}
                <span
                  aria-label="5 out of 5 stars"
                  className="block text-sm tracking-[0.18em] text-[#E11D2E] select-none"
                >
                  ★★★★★
                </span>

                {/* Readable Editorial Quote */}
                <p className="mt-4 font-sans text-[15px] leading-relaxed font-medium text-[#0A0A0A]">
                  &ldquo;{review.quote}&rdquo;
                </p>

                {/* Crimson Product Tag Box */}
                <Link
                  href={`/product/${review.productSlug}`}
                  className="mt-5 inline-block rounded-full border border-[#E11D2E]/35 bg-[#FFF5F6] px-3.5 py-1 font-mono text-[10px] font-bold tracking-[0.12em] text-[#E11D2E] uppercase transition-colors hover:bg-[#E11D2E] hover:text-white"
                >
                  {review.productTag}
                </Link>
              </div>

              {/* Buyer Name + Verified Buyer Badge */}
              <div className="mt-6 flex items-center justify-between gap-3 border-t border-neutral-100 pt-4">
                <div>
                  <p className="font-display text-xl leading-none font-black tracking-[0.03em] text-[#0A0A0A] uppercase">
                    {review.author}
                  </p>
                  <p className="mt-0.5 font-sans text-xs text-neutral-500">
                    {review.city}
                  </p>
                </div>

                <span className="inline-flex items-center gap-1 rounded-full bg-[#E11D2E] px-2.5 py-1 font-sans text-[10px] font-bold tracking-[0.06em] text-white uppercase">
                  <Check className="h-3 w-3 text-white" strokeWidth={2.6} />
                  Verified
                </span>
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
