"use client";

import { motion, useReducedMotion } from "framer-motion";

const REVEAL_EASE: [number, number, number, number] = [0.22, 1, 0.36, 1];

export function WhyDreevv() {
  const prefersReducedMotion = useReducedMotion();

  const popReveal = (delay: number) =>
    prefersReducedMotion
      ? {}
      : {
          initial: { opacity: 0, y: 32, scale: 0.97 },
          whileInView: { opacity: 1, y: 0, scale: 1 },
          viewport: { once: true, amount: 0.2 },
          transition: { duration: 0.6, delay, ease: REVEAL_EASE },
        };

  return (
    <section
      aria-labelledby="why-dreevv-editorial-heading"
      className="w-full overflow-x-clip border-t border-neutral-200 bg-[#FFFFFF] py-16 text-[#0A0A0A] md:py-24"
    >
      <div className="mx-auto w-full max-w-[1680px] px-4 md:px-8">
        <motion.div
          {...popReveal(0)}
          className="mb-10 flex flex-col justify-between gap-2 sm:flex-row sm:items-end md:mb-12"
        >
          <div>
            <p className="font-mono text-[11px] font-semibold tracking-[0.16em] text-[#E11D2E] uppercase">
              THE DREEVV STANDARD
            </p>
            <h2
              id="why-dreevv-editorial-heading"
              className="mt-2 font-display text-2xl leading-none font-black tracking-[-0.03em] text-[#0A0A0A] uppercase md:text-4xl"
            >
              WHY CHOOSE DREEVV
            </h2>
          </div>
        </motion.div>

        {/* 4-Column High-Fashion Staggered Editorial Strip with Signature Tilted Dark Card */}
        <div className="grid grid-cols-1 items-stretch gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {/* Column 1: High-Res Editorial Sneaker/Streetwear Close-Up Photo Card */}
          <motion.div
            {...popReveal(0.04)}
            className="relative min-h-[240px] overflow-hidden rounded-2xl bg-[#F4F4F4]"
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="https://images.unsplash.com/photo-1552346154-21d32810aba3?auto=format&fit=crop&w=1000&q=85"
              alt="DREEVV close-up sneaker craftsmanship"
              loading="lazy"
              decoding="async"
              className="h-full w-full object-cover object-center"
            />
          </motion.div>

          {/* Column 2 (01): Crisp White Card */}
          <motion.article
            {...popReveal(0.1)}
            className="flex flex-col justify-between rounded-2xl border border-neutral-200 bg-[#FFFFFF] p-6 transition-colors duration-200 hover:border-[#0A0A0A]"
          >
            <span className="font-mono text-sm font-bold tracking-[0.14em] text-[#E11D2E]">
              01
            </span>
            <div className="mt-12">
              <h3 className="font-display text-xl leading-snug font-black tracking-[-0.02em] text-[#0A0A0A] uppercase">
                Master-Grade Curations
              </h3>
              <p className="mt-2.5 font-sans text-sm leading-relaxed text-neutral-600">
                Handpicked 1:1 silhouettes, 480GSM boxy fits, and player-issue
                club kits selected for weight, drape, and lasting structure.
              </p>
            </div>
          </motion.article>

          {/* Column 3 (02): SIGNATURE TILTED MATTE BLACK CARD */}
          <motion.article
            {...popReveal(0.16)}
            className="relative z-10 flex flex-col justify-between rounded-2xl bg-[#0A0A0A] p-6 text-white shadow-2xl transition-transform duration-500 ease-out lg:-rotate-3 lg:hover:rotate-0"
          >
            <div className="flex items-center justify-between">
              <span className="inline-flex h-8 items-center rounded-full bg-[#E11D2E] px-3 font-mono text-xs font-bold tracking-[0.14em] text-white">
                02
              </span>
              <span className="font-mono text-[10px] tracking-[0.16em] text-white/50 uppercase">
                VERIFIED
              </span>
            </div>
            <div className="mt-12">
              <h3 className="font-display text-xl leading-snug font-black tracking-[-0.02em] text-white uppercase">
                3-Point QC Precision
              </h3>
              <p className="mt-2.5 font-sans text-sm leading-relaxed text-white/75">
                Every pair and garment passes stitching, silhouette, and finish
                checks inside our studio before it ever reaches your door.
              </p>
            </div>
          </motion.article>

          {/* Column 4 (03): Crisp White Card */}
          <motion.article
            {...popReveal(0.22)}
            className="flex flex-col justify-between rounded-2xl border border-neutral-200 bg-[#FFFFFF] p-6 transition-colors duration-200 hover:border-[#0A0A0A]"
          >
            <span className="font-mono text-sm font-bold tracking-[0.14em] text-[#E11D2E]">
              03
            </span>
            <div className="mt-12">
              <h3 className="font-display text-xl leading-snug font-black tracking-[-0.02em] text-[#0A0A0A] uppercase">
                Fast Dispatch &amp; Easy Exchange
              </h3>
              <p className="mt-2.5 font-sans text-sm leading-relaxed text-neutral-600">
                Tracked nationwide delivery within 24–72 hours plus a hassle-free
                7-day unworn size swap if the fit isn&apos;t dialed in.
              </p>
            </div>
          </motion.article>
        </div>
      </div>
    </section>
  );
}
