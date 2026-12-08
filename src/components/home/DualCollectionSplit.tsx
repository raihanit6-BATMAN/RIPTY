"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import {
  motion,
  useReducedMotion,
  useScroll,
  useSpring,
  useTransform,
} from "framer-motion";
import { mediaConfig } from "@/src/config/media";

const LEFT_LINKS = [
  { label: "SNEAKERS", href: "/shop/sneakers" },
  { label: "OVERSIZED TEES", href: "/shop/garments?sub=Oversized+Tees" },
  { label: "HOODIES", href: "/shop/garments?sub=Hoodies" },
  { label: "JOGGERS", href: "/shop/garments?sub=Track+Pants" },
] as const;

const RIGHT_LINKS = [
  { label: "FOOTBALL JERSEYS", href: "/shop/jerseys" },
  { label: "CAPS", href: "/shop/caps" },
  { label: "SUNGLASSES", href: "/shop/accessories" },
  { label: "ACCESSORIES", href: "/shop/accessories" },
] as const;

export function DualCollectionSplit() {
  const sectionRef = useRef<HTMLElement>(null);
  const prefersReducedMotion = useReducedMotion();

  const [leftSrc, setLeftSrc] = useState<string>(mediaConfig.splitLeftFit);
  const [rightSrc, setRightSrc] = useState<string>(mediaConfig.splitRightFit);

  const { scrollYProgress } = useScroll({
    target: sectionRef,
    offset: ["start end", "center center"],
  });

  const smoothProgress = useSpring(scrollYProgress, {
    stiffness: 120,
    damping: 24,
    mass: 0.3,
  });

  const titleY = useTransform(smoothProgress, [0, 1], [65, 0]);
  const titleScale = useTransform(smoothProgress, [0, 1], [0.88, 1]);
  const titleOpacity = useTransform(smoothProgress, [0, 1], [0, 1]);

  return (
    <section
      ref={sectionRef}
      aria-label="DREEVV dual editorial collection split"
      className="relative grid min-h-[76dvh] w-full grid-cols-1 overflow-hidden bg-[#111111] md:min-h-[88dvh] md:grid-cols-2"
    >
      {/* LEFT FULL-BODY CARD: Streetwear + Sneakers Fit */}
      <div className="group relative min-h-[48dvh] w-full overflow-hidden bg-[#111111] md:min-h-full">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={leftSrc}
          alt="DREEVV full-body streetwear and sneakers fit"
          loading="eager"
          decoding="async"
          onError={() => setLeftSrc(mediaConfig.splitLeftFallback)}
          className="h-full w-full object-cover object-center transition-transform duration-700 ease-out group-hover:scale-[1.03]"
        />

        {/* Subtle Dark Top & Center Scrim for Editorial Contrast */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-gradient-to-b from-black/55 via-black/25 to-black/40"
        />

        {/* Top-Left Corner Category Links */}
        <nav
          aria-label="Footwear and streetwear categories"
          className="absolute top-6 left-5 z-20 flex flex-col items-start gap-2.5 sm:top-8 sm:left-8 md:top-10 md:left-10"
        >
          {LEFT_LINKS.map((item) => (
            <Link
              key={item.label}
              href={item.href}
              className="group/link inline-flex items-center gap-2 font-sans text-[11px] font-medium tracking-[0.18em] text-white/80 uppercase transition-all duration-200 hover:translate-x-1 hover:text-[#E11D2E] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white sm:text-xs"
            >
              <span
                aria-hidden="true"
                className="h-1.5 w-1.5 scale-0 rounded-full bg-[#E11D2E] opacity-0 shadow-[0_0_8px_#E11D2E] transition-all duration-200 group-hover/link:scale-100 group-hover/link:opacity-100"
              />
              <span>{item.label}</span>
            </Link>
          ))}
        </nav>
      </div>

      {/* Subtle Center Vertical Crimson Red Hairline (Desktop) */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-y-0 left-1/2 z-10 hidden w-px -translate-x-1/2 bg-gradient-to-b from-transparent via-[#E11D2E]/70 to-transparent md:block"
      />

      {/* RIGHT FULL-BODY CARD: Football Jersey & Heavyweight Garments Fit */}
      <div className="group relative min-h-[48dvh] w-full overflow-hidden bg-[#111111] md:min-h-full">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={rightSrc}
          alt="DREEVV full-body football jersey and heavyweight garments fit"
          loading="eager"
          decoding="async"
          onError={() => setRightSrc(mediaConfig.splitRightFallback)}
          className="h-full w-full object-cover object-center transition-transform duration-700 ease-out group-hover:scale-[1.03]"
        />

        {/* Subtle Dark Top & Center Scrim for Editorial Contrast */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-gradient-to-b from-black/55 via-black/25 to-black/40"
        />

        {/* Top-Right Corner Category Links (Right-Aligned) */}
        <nav
          aria-label="Jerseys and accessories categories"
          className="absolute top-6 right-5 z-20 flex flex-col items-end gap-2.5 sm:top-8 sm:right-8 md:top-10 md:right-10"
        >
          {RIGHT_LINKS.map((item) => (
            <Link
              key={item.label}
              href={item.href}
              className="group/link inline-flex items-center gap-2 font-sans text-[11px] font-medium tracking-[0.18em] text-white/80 uppercase transition-all duration-200 hover:-translate-x-1 hover:text-[#E11D2E] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white sm:text-xs"
            >
              <span>{item.label}</span>
              <span
                aria-hidden="true"
                className="h-1.5 w-1.5 scale-0 rounded-full bg-[#E11D2E] opacity-0 shadow-[0_0_8px_#E11D2E] transition-all duration-200 group-hover/link:scale-100 group-hover/link:opacity-100"
              />
            </Link>
          ))}
        </nav>
      </div>

      {/* SCROLL-ANIMATED CENTERED DISPLAY TYPOGRAPHY */}
      <div className="pointer-events-none absolute inset-0 z-20 flex items-center justify-center px-4 text-center">
        <motion.div
          style={
            prefersReducedMotion
              ? undefined
              : {
                  y: titleY,
                  scale: titleScale,
                  opacity: titleOpacity,
                }
          }
          className="flex flex-col items-center will-change-transform"
        >
          <h2 className="font-display text-3xl leading-[1.02] font-bold tracking-[0.06em] uppercase drop-shadow-md sm:text-5xl md:text-6xl lg:text-7xl">
            <span className="text-[#E11D2E]">DREE</span>
            <span className="text-white">VV COLLECTION</span>
          </h2>

          <span className="mt-3 inline-block rounded-full bg-[#E11D2E] px-3.5 py-1 font-mono text-[10px] font-semibold tracking-[0.25em] text-white uppercase sm:text-xs">
            DROP 01 • 2026
          </span>
        </motion.div>
      </div>
    </section>
  );
}
