"use client";

import { motion, useReducedMotion } from "framer-motion";
import { Layers, ShieldCheck } from "lucide-react";
import { MEDIA_CONFIG } from "@/src/config/media";

const BENTO_EASE: [number, number, number, number] = [0.22, 1, 0.36, 1];

const EXPERIENCE_STATS = [
  { metric: "4.9★", label: "Customer Rating" },
  { metric: "10,000+", label: "Pairs Delivered" },
  { metric: "Easy", label: "Size Swap" },
] as const;

export function WhyDreevvBento() {
  const prefersReducedMotion = useReducedMotion();

  const cardMotion = (delayOrder: number) =>
    prefersReducedMotion
      ? {}
      : {
          initial: { opacity: 0, y: 24 },
          whileInView: { opacity: 1, y: 0 },
          viewport: { once: true, amount: 0.2 },
          transition: {
            duration: 0.65,
            delay: delayOrder * 0.09,
            ease: BENTO_EASE,
          },
        };

  return (
    <section
      aria-labelledby="why-dreevv-heading"
      className="relative w-full bg-[#F7F7F5] py-20 text-[#111214] md:py-28"
    >
      <div className="mx-auto max-w-[1440px] px-5 sm:px-8 lg:px-12">
        {/* Section Header */}
        <motion.div
          {...(prefersReducedMotion
            ? {}
            : {
                initial: { opacity: 0, y: 16 },
                whileInView: { opacity: 1, y: 0 },
                viewport: { once: true, amount: 0.3 },
                transition: { duration: 0.55, ease: BENTO_EASE },
              })}
          className="mb-10 flex flex-col items-start justify-between gap-3 border-b border-[#E2E2DE] pb-6 sm:mb-12 sm:flex-row sm:items-end"
        >
          <h2
            id="why-dreevv-heading"
            className="font-display text-2xl leading-none font-black tracking-[-0.035em] text-[#111214] uppercase sm:text-3xl lg:text-4xl"
          >
            WHY CHOOSE DREEVV
          </h2>
          <p className="font-sans text-sm font-medium text-[#686A70]">
            Quality checked. Street ready.
          </p>
        </motion.div>

        {/* Asymmetric 12-Column Bento Grid */}
        <div className="grid grid-cols-1 gap-4 md:gap-5 lg:grid-cols-12">
          {/* Card 1: Large Dark Editorial Feature (Spans 7 cols) */}
          <motion.article
            {...cardMotion(0)}
            className="group relative flex min-h-[340px] flex-col justify-between overflow-hidden rounded-2xl border border-black/10 bg-[#0E0E10] p-7 text-white transition-all duration-300 hover:-translate-y-0.5 hover:border-black/25 hover:shadow-[0_20px_48px_rgba(14,14,16,0.16)] sm:min-h-[380px] sm:p-9 lg:col-span-7"
          >
            {/* Subtle Dark Moody Sneaker/Stitching Background Texture */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 overflow-hidden"
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={MEDIA_CONFIG.bento.craftSneakerTextureSrc}
                alt=""
                loading="lazy"
                decoding="async"
                className="h-full w-full object-cover object-center opacity-35 grayscale contrast-125 transition-transform duration-700 ease-out group-hover:scale-[1.04]"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#0E0E10] via-[#0E0E10]/80 to-[#0E0E10]/45" />
              <div
                className="absolute inset-0"
                style={{
                  background:
                    "radial-gradient(circle at 82% 24%, rgba(212, 197, 169, 0.16) 0%, transparent 58%)",
                }}
              />
            </div>

            <div className="relative z-10 flex items-center justify-between">
              <span className="inline-flex items-center rounded-full border border-white/15 bg-white/5 px-3 py-1 font-mono text-[11px] font-medium tracking-[0.14em] text-white/85 uppercase backdrop-blur-xs">
                01 • CRAFT
              </span>
            </div>

            <div className="relative z-10 mt-16 max-w-xl">
              <h3 className="font-display text-2xl leading-[1.08] font-bold tracking-[-0.03em] text-white sm:text-3xl lg:text-[2.15rem]">
                1:1 Master-Grade Precision
              </h3>
              <p className="mt-3.5 max-w-[48ch] font-sans text-sm leading-relaxed text-white/75 sm:text-base">
                Identical silhouette, weight, suede texture, and underfoot
                comfort — engineered for collectors who demand perfection.
              </p>
            </div>
          </motion.article>

          {/* Card 2: Crisp Light Architectural Card (Spans 5 cols) */}
          <motion.article
            {...cardMotion(1)}
            className="group flex min-h-[300px] flex-col justify-between rounded-2xl border border-[#E2E2DE] bg-white p-7 transition-all duration-300 hover:-translate-y-0.5 hover:border-[#111214]/30 hover:shadow-[0_16px_40px_rgba(17,18,20,0.06)] sm:min-h-[380px] sm:p-9 lg:col-span-5"
          >
            <div className="flex items-start justify-between gap-4">
              <span className="font-mono text-[11px] font-medium tracking-[0.14em] text-[#686A70] uppercase">
                02 • ASSURANCE
              </span>
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-[#E2E2DE] bg-[#F7F7F5] text-[#111214] transition-colors duration-300 group-hover:border-[#111214] group-hover:bg-[#111214] group-hover:text-white">
                <ShieldCheck className="h-5 w-5" strokeWidth={1.7} />
              </div>
            </div>

            <div className="mt-12">
              <h3 className="font-display text-xl leading-[1.12] font-bold tracking-[-0.025em] text-[#111214] sm:text-2xl">
                3-Point QC Before Dispatch
              </h3>
              <p className="mt-3 font-sans text-sm leading-relaxed text-[#55575D] sm:text-base">
                Every pair of sneakers, garment, and cap passes a strict
                stitching, shape, and finish inspection before it leaves our
                hands.
              </p>
            </div>
          </motion.article>

          {/* Card 3: Crisp Light Architectural Card (Spans 5 cols) */}
          <motion.article
            {...cardMotion(2)}
            className="group flex min-h-[300px] flex-col justify-between rounded-2xl border border-[#E2E2DE] bg-white p-7 transition-all duration-300 hover:-translate-y-0.5 hover:border-[#111214]/30 hover:shadow-[0_16px_40px_rgba(17,18,20,0.06)] sm:min-h-[360px] sm:p-9 lg:col-span-5"
          >
            <div className="flex items-start justify-between gap-4">
              <span className="font-mono text-[11px] font-medium tracking-[0.14em] text-[#686A70] uppercase">
                03 • CURATION
              </span>
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-[#E2E2DE] bg-[#F7F7F5] text-[#111214] transition-colors duration-300 group-hover:border-[#111214] group-hover:bg-[#111214] group-hover:text-white">
                <Layers className="h-5 w-5" strokeWidth={1.7} />
              </div>
            </div>

            <div className="mt-12">
              <h3 className="font-display text-xl leading-[1.12] font-bold tracking-[-0.025em] text-[#111214] sm:text-2xl">
                Full Rotation, One Roof
              </h3>
              <p className="mt-3 font-sans text-sm leading-relaxed text-[#55575D] sm:text-base">
                From Nike, Adidas, and New Balance heat to heavyweight tees,
                caps, and daily essentials — build your entire fit in one place.
              </p>
            </div>
          </motion.article>

          {/* Card 4: Sleek Soft-Tint Card with Structured Stats Strip (Spans 7 cols) */}
          <motion.article
            {...cardMotion(3)}
            className="group flex min-h-[320px] flex-col justify-between rounded-2xl border border-[#DCDCD7] bg-[#ECECE9] p-7 transition-all duration-300 hover:-translate-y-0.5 hover:border-[#111214]/30 hover:shadow-[0_16px_40px_rgba(17,18,20,0.06)] sm:min-h-[360px] sm:p-9 lg:col-span-7"
          >
            <div>
              <span className="font-mono text-[11px] font-medium tracking-[0.14em] text-[#5C5E64] uppercase">
                04 • EXPERIENCE
              </span>
              <h3 className="mt-6 max-w-xl font-display text-xl leading-[1.12] font-bold tracking-[-0.03em] text-[#111214] sm:text-2xl lg:text-[1.85rem]">
                Fast Dispatch &amp; Hassle-Free Size Exchange
              </h3>
              <p className="mt-3 max-w-[48ch] font-sans text-sm leading-relaxed text-[#55575D] sm:text-base">
                Express nationwide delivery, secure packaging, and effortless
                sizing support.
              </p>
            </div>

            {/* Bottom Micro-Stats Strip Separated by Thin 1px Dividers */}
            <div className="mt-10 grid grid-cols-1 gap-4 border-t border-[#D4D4CE] pt-6 sm:grid-cols-3 sm:gap-0">
              {EXPERIENCE_STATS.map((stat, idx) => (
                <div
                  key={stat.label}
                  className={`flex items-baseline justify-between sm:flex-col sm:justify-start ${
                    idx > 0
                      ? "border-t border-[#D4D4CE] pt-3 sm:border-t-0 sm:border-l sm:pt-0 sm:pl-6"
                      : "sm:pr-6"
                  }`}
                >
                  <span className="font-display text-lg leading-none font-black tracking-[-0.02em] text-[#111214] sm:text-xl">
                    {stat.metric}
                  </span>
                  <span className="font-sans text-xs font-medium text-[#5C5E64] sm:mt-1.5">
                    {stat.label}
                  </span>
                </div>
              ))}
            </div>
          </motion.article>
        </div>
      </div>
    </section>
  );
}
