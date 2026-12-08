"use client";

import Link from "next/link";
import { motion, useReducedMotion } from "framer-motion";
import { ArrowUpRight } from "lucide-react";

const REVEAL_EASE: [number, number, number, number] = [0.22, 1, 0.36, 1];

export function BentoCategories() {
  const prefersReducedMotion = useReducedMotion();

  const popReveal = (delay: number) =>
    prefersReducedMotion
      ? {}
      : {
          initial: { opacity: 0, y: 28, scale: 0.98 },
          whileInView: { opacity: 1, y: 0, scale: 1 },
          viewport: { once: true, amount: 0.2 },
          transition: { duration: 0.55, delay, ease: REVEAL_EASE },
        };

  return (
    <section
      aria-label="Shop by category"
      className="w-full overflow-x-clip bg-[#FFFFFF] text-[#0A0A0A]"
    >
      <div className="mx-auto w-full max-w-[1680px] px-4 py-14 md:px-8 md:py-20">
        <div className="grid grid-cols-1 gap-4 md:grid-cols-12 md:items-stretch">
          {/* LEFT COLUMN (md:col-span-4): Tall Full-Height GARMENTS Card */}
          <motion.div {...popReveal(0)} className="md:col-span-4">
            <Link
              href="/shop/garments"
              className="group relative flex h-[420px] w-full flex-col justify-end overflow-hidden rounded-2xl bg-[#F4F4F4] p-6 transition-transform duration-200 active:scale-[0.985] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0A0A0A] md:h-full md:min-h-[506px]"
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="https://images.unsplash.com/photo-1556821840-3a63f95609a7?auto=format&fit=crop&w=1200&q=85"
                alt="DREEVV Heavyweight Garments"
                loading="lazy"
                decoding="async"
                className="absolute inset-0 h-full w-full object-cover object-center transition-transform duration-700 ease-out group-hover:scale-105"
              />
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/80 via-black/25 to-transparent"
              />

              <div className="relative z-10 flex flex-col gap-3">
                <div className="flex items-end justify-between gap-3">
                  <div>
                    <p className="font-mono text-[10px] font-semibold tracking-[0.18em] text-white/75 uppercase">
                      480GSM Heavyweight
                    </p>
                    <h2 className="mt-1 font-display text-2xl leading-none font-black tracking-[-0.03em] text-white uppercase md:text-3xl">
                      GARMENTS
                    </h2>
                  </div>
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-white/25 bg-white/10 text-white backdrop-blur-xs transition-colors duration-200 group-hover:border-[#E11D2E] group-hover:bg-[#E11D2E]">
                    <ArrowUpRight className="h-4 w-4" strokeWidth={2} />
                  </span>
                </div>

                {/* Minimalist dashed indicator bar */}
                <div
                  aria-hidden="true"
                  className="flex items-center gap-1.5 pt-1"
                >
                  <span className="h-[2px] w-7 bg-[#E11D2E]" />
                  <span className="h-[2px] w-3 bg-white/45" />
                  <span className="h-[2px] w-3 bg-white/45" />
                </div>
              </div>
            </Link>
          </motion.div>

          {/* MIDDLE COLUMN (md:col-span-4): Stacked CAPS & EYEWEAR + FOOTBALL JERSEYS */}
          <div className="flex flex-col gap-4 md:col-span-4">
            {/* Top Card (h-[210px]): CAPS & EYEWEAR */}
            <motion.div {...popReveal(0.08)}>
              <Link
                href="/shop/accessories"
                className="group relative flex h-[210px] w-full flex-col justify-end overflow-hidden rounded-2xl bg-[#F4F4F4] p-6 transition-transform duration-200 active:scale-[0.985] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0A0A0A]"
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src="https://images.unsplash.com/photo-1588850561407-ed78c282e89b?auto=format&fit=crop&w=1000&q=85"
                  alt="DREEVV Caps and Eyewear"
                  loading="lazy"
                  decoding="async"
                  className="absolute inset-0 h-full w-full object-cover object-center transition-transform duration-700 ease-out group-hover:scale-105"
                />
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/80 via-black/25 to-transparent"
                />

                <div className="relative z-10 flex items-end justify-between gap-3">
                  <div>
                    <p className="font-mono text-[10px] font-semibold tracking-[0.18em] text-white/75 uppercase">
                      Daily Hardware
                    </p>
                    <h2 className="mt-1 font-display text-xl leading-none font-black tracking-[-0.03em] text-white uppercase md:text-2xl">
                      CAPS &amp; EYEWEAR
                    </h2>
                  </div>
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-white/25 bg-white/10 text-white backdrop-blur-xs transition-colors duration-200 group-hover:border-[#E11D2E] group-hover:bg-[#E11D2E]">
                    <ArrowUpRight className="h-4 w-4" strokeWidth={2} />
                  </span>
                </div>
              </Link>
            </motion.div>

            {/* Bottom Card (h-[280px]): FOOTBALL JERSEYS */}
            <motion.div {...popReveal(0.14)} className="flex-1">
              <Link
                href="/shop/jerseys"
                className="group relative flex h-[280px] w-full flex-col justify-end overflow-hidden rounded-2xl bg-[#F4F4F4] p-6 transition-transform duration-200 active:scale-[0.985] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0A0A0A] md:h-full md:min-h-[280px]"
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src="https://images.unsplash.com/photo-1577212017184-80cc0da11082?auto=format&fit=crop&w=1000&q=85"
                  alt="DREEVV Football Jerseys"
                  loading="lazy"
                  decoding="async"
                  className="absolute inset-0 h-full w-full object-cover object-center transition-transform duration-700 ease-out group-hover:scale-105"
                />
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/80 via-black/25 to-transparent"
                />

                <div className="relative z-10 flex items-end justify-between gap-3">
                  <div>
                    <p className="font-mono text-[10px] font-semibold tracking-[0.18em] text-white/75 uppercase">
                      Player-Issue Kits
                    </p>
                    <h2 className="mt-1 font-display text-xl leading-none font-black tracking-[-0.03em] text-white uppercase md:text-2xl">
                      FOOTBALL JERSEYS
                    </h2>
                  </div>
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-white/25 bg-white/10 text-white backdrop-blur-xs transition-colors duration-200 group-hover:border-[#E11D2E] group-hover:bg-[#E11D2E]">
                    <ArrowUpRight className="h-4 w-4" strokeWidth={2} />
                  </span>
                </div>
              </Link>
            </motion.div>
          </div>

          {/* RIGHT COLUMN (md:col-span-4): Studio Stat Strip + Tall SNEAKERS Card */}
          <div className="flex flex-col gap-4 md:col-span-4">
            {/* Top Stat Strip (2 Studio Pills) */}
            <motion.div
              {...popReveal(0.12)}
              className="grid grid-cols-2 gap-3"
            >
              <div className="flex flex-col justify-between rounded-2xl border border-neutral-200/80 bg-[#F5F5F5] p-4 sm:p-5">
                <span className="font-display text-2xl leading-none font-black tracking-[-0.03em] text-[#E11D2E] tabular-nums sm:text-3xl">
                  10,000+
                </span>
                <span className="mt-2 font-sans text-xs font-semibold text-[#0A0A0A]">
                  Collectors Worldwide
                </span>
              </div>

              <div className="flex flex-col justify-between rounded-2xl border border-neutral-200/80 bg-[#F5F5F5] p-4 sm:p-5">
                <span className="font-display text-2xl leading-none font-black tracking-[-0.03em] text-[#0A0A0A] sm:text-3xl">
                  1:1 Grade
                </span>
                <span className="mt-2 font-sans text-xs font-semibold text-neutral-600">
                  QC Verified Stock
                </span>
              </div>
            </motion.div>

            {/* Bottom Tall SNEAKERS Card (flex-1 min-h-[300px]) */}
            <motion.div {...popReveal(0.18)} className="flex flex-1">
              <Link
                href="/shop/sneakers"
                className="group relative flex min-h-[300px] w-full flex-1 flex-col justify-end overflow-hidden rounded-2xl bg-[#F4F4F4] p-6 transition-transform duration-200 active:scale-[0.985] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0A0A0A]"
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src="https://images.unsplash.com/photo-1595950653106-6c9ebd614d3a?auto=format&fit=crop&w=1200&q=85"
                  alt="DREEVV Limited-Drop Sneakers"
                  loading="lazy"
                  decoding="async"
                  className="absolute inset-0 h-full w-full object-cover object-center transition-transform duration-700 ease-out group-hover:scale-105"
                />
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/80 via-black/25 to-transparent"
                />

                <div className="relative z-10 flex items-end justify-between gap-3">
                  <div>
                    <p className="font-mono text-[10px] font-semibold tracking-[0.18em] text-white/75 uppercase">
                      Master-Grade Footwear
                    </p>
                    <h2 className="mt-1 font-display text-2xl leading-none font-black tracking-[-0.03em] text-white uppercase md:text-3xl">
                      SNEAKERS
                    </h2>
                  </div>
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-white/25 bg-white/10 text-white backdrop-blur-xs transition-colors duration-200 group-hover:border-[#E11D2E] group-hover:bg-[#E11D2E]">
                    <ArrowUpRight className="h-4 w-4" strokeWidth={2} />
                  </span>
                </div>
              </Link>
            </motion.div>
          </div>
        </div>
      </div>
    </section>
  );
}
