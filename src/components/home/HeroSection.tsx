"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { motion, useReducedMotion } from "framer-motion";
import { ArrowRight } from "lucide-react";
import { MEDIA_CONFIG } from "@/src/config/media";

interface HeroSectionProps {
  isRevealed: boolean;
  liveHero?: {
    heroTag?: string;
    heroMediaType?: "video" | "image";
    heroVideoUrl?: string;
    heroAltVideoUrl?: string;
    heroImageUrl?: string;
  };
}

const HERO_EASE: [number, number, number, number] = [0.22, 1, 0.36, 1];

export function HeroSection({ isRevealed, liveHero }: HeroSectionProps) {
  const prefersReducedMotion = useReducedMotion();
  const sectionRef = useRef<HTMLElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const [isVideoReady, setIsVideoReady] = useState(false);
  const [isFallbackImgLoaded, setIsFallbackImgLoaded] = useState(false);
  const [isCtaHovered, setIsCtaHovered] = useState(false);
  const [heroVideoSrc, setHeroVideoSrc] = useState<string>(
    liveHero?.heroVideoUrl?.trim() || MEDIA_CONFIG.hero.videoSrc
  );

  useEffect(() => {
    const videoEl = videoRef.current;
    if (!videoEl) return;

    // Handle cached video that may already have readyState >= 2 on hydration
    if (videoEl.readyState >= 2) {
      setIsVideoReady(true);
    }

    // Auto-pause off-screen Hero video to free GPU/CPU while scrolling the storefront
    const hostEl = sectionRef.current ?? videoEl;
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            if (videoEl.paused) {
              videoEl.muted = true;
              const p = videoEl.play();
              if (p && typeof p.catch === "function") p.catch(() => {});
            }
          } else if (!videoEl.paused) {
            videoEl.pause();
          }
        }
      },
      { threshold: 0.02 }
    );
    observer.observe(hostEl);

    return () => observer.disconnect();
  }, [heroVideoSrc]);

  const shouldAnimateIn = prefersReducedMotion || isRevealed;

  return (
    <section
      ref={sectionRef}
      aria-label="Featured collection"
      className="relative h-[100dvh] min-h-[600px] w-full overflow-hidden bg-asphalt md:min-h-[680px]"
    >
      {/* 1. Moody Dark Editorial Fallback Background (renders cleanly if hero-bg.mp4 is absent) */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[#090A0D]"
      >
        {/* Architectural studio cyclorama lighting */}
        <div
          className="absolute inset-0"
          style={{
            background:
              "radial-gradient(circle at 68% 36%, rgba(212, 197, 169, 0.16) 0%, rgba(36, 40, 48, 0.38) 38%, rgba(9, 10, 13, 0.96) 78%)",
          }}
        />
        {/* Optional dark editorial campaign lookbook frame */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={MEDIA_CONFIG.hero.editorialBackdropSrc}
          alt=""
          onLoad={() => setIsFallbackImgLoaded(true)}
          className={`h-full w-full scale-[1.02] object-cover object-center transition-opacity duration-700 ${
            isFallbackImgLoaded && !isVideoReady ? "opacity-55" : "opacity-0"
          }`}
        />
        {/* Subtle studio film grain */}
        <div className="dreevv-studio-grain absolute inset-0 opacity-60" />
      </div>

      {/* 2. Easy-Swap Full-Bleed Looping Video OR Photo (Controlled from Admin Online Store) */}
      {liveHero?.heroMediaType === "image" && liveHero?.heroImageUrl ? (
        /* eslint-disable-next-line @next/next/no-img-element */
        <img
          src={liveHero.heroImageUrl}
          alt="DREEVV Featured Campaign"
          className="pointer-events-none absolute inset-0 h-full w-full object-cover object-center"
        />
      ) : (
        <video
          ref={videoRef}
          src={heroVideoSrc}
          poster={MEDIA_CONFIG.hero.posterSrc}
          autoPlay
          loop
          muted
          playsInline
          preload="auto"
          onLoadedData={() => setIsVideoReady(true)}
          onCanPlay={() => setIsVideoReady(true)}
          onError={() => {
            const alt = liveHero?.heroAltVideoUrl?.trim();
            if (alt && heroVideoSrc !== alt) {
              setHeroVideoSrc(alt);
            } else if (heroVideoSrc !== MEDIA_CONFIG.hero.videoSrc) {
              setHeroVideoSrc(MEDIA_CONFIG.hero.videoSrc);
            } else {
              setIsVideoReady(false);
            }
          }}
          className={`pointer-events-none absolute inset-0 h-full w-full object-cover object-center transition-opacity duration-700 ${
            isVideoReady ? "opacity-100" : "opacity-0"
          }`}
        />
      )}

      {/* 3. Subtle Dark Gradient Overlay for Crisp Text Readability */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-gradient-to-b from-black/75 via-black/30 to-black/60"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-gradient-to-tr from-black/65 via-black/15 to-transparent"
      />

      {/* 4. Centered Block with Flush Left-Aligned Poster Lines + Hover Double-Line Red Shift */}
      {/* No z-index, transform, opacity<1, or isolation on wrappers so mix-blend-difference blends directly with <video> */}
      <div className="pointer-events-none absolute inset-0 flex items-center justify-center px-4 pb-28 sm:px-6 md:px-12 md:pb-0">
        <h1 className="group/hero pointer-events-auto inline-flex max-w-full flex-col items-start text-left font-display text-[clamp(2.85rem,10.5vw,7.6rem)] leading-[0.88] font-black tracking-[-0.01em] text-white uppercase">
          {/* Line 1: Solid Pure White (#FFFFFF) + Hover Crimson Double-Line Outline Offset */}
          <span className="relative block py-0.5">
            <span
              aria-hidden="true"
              className="dreevv-stroke-red pointer-events-none absolute inset-0 block translate-x-0 translate-y-0 opacity-0 transition-all duration-300 group-hover/hero:translate-x-1.5 group-hover/hero:-translate-y-1 group-hover/hero:opacity-100"
            >
              ELEVATE YOUR
            </span>
            <motion.span
              initial={
                prefersReducedMotion
                  ? { clipPath: "inset(0% 0% 0% 0%)" }
                  : { clipPath: "inset(100% 0% 0% 0%)" }
              }
              animate={{
                clipPath: shouldAnimateIn
                  ? "inset(0% 0% 0% 0%)"
                  : "inset(100% 0% 0% 0%)",
              }}
              transition={{
                duration: 0.72,
                delay: prefersReducedMotion ? 0 : 0.08,
                ease: HERO_EASE,
              }}
              className="relative block text-[#FFFFFF]"
            >
              ELEVATE YOUR
            </motion.span>
          </span>

          {/* Line 2: Split-Half Negative "EVERYDAY" + Solid Crimson/White "STYLE" + Red Pill "DROP 01" */}
          <span className="block py-0.5 whitespace-nowrap">
            {/* "EVERYDAY" — 50/50 Horizontal Split (Top #FFFFFF / Bottom #F2EFE9 mix-blend-difference) */}
            <span className="relative mr-[0.22em] inline-block align-top">
              {/* Top 50%: Solid Pure White (#FFFFFF) */}
              <motion.span
                initial={
                  prefersReducedMotion
                    ? { clipPath: "inset(0% 0% 50% 0%)" }
                    : { clipPath: "inset(50% 0% 50% 0%)" }
                }
                animate={{
                  clipPath: shouldAnimateIn
                    ? "inset(0% 0% 50% 0%)"
                    : "inset(50% 0% 50% 0%)",
                }}
                transition={{
                  duration: 0.72,
                  delay: prefersReducedMotion ? 0 : 0.18,
                  ease: HERO_EASE,
                }}
                className="block text-[#FFFFFF]"
              >
                EVERYDAY
              </motion.span>

              {/* Bottom 50%: #F2EFE9 with Direct mix-blend-difference Over Live <video> */}
              <motion.span
                aria-hidden="true"
                initial={
                  prefersReducedMotion
                    ? { clipPath: "inset(50% 0% 0% 0%)" }
                    : { clipPath: "inset(100% 0% 0% 0%)" }
                }
                animate={{
                  clipPath: shouldAnimateIn
                    ? "inset(50% 0% 0% 0%)"
                    : "inset(100% 0% 0% 0%)",
                }}
                transition={{
                  duration: 0.72,
                  delay: prefersReducedMotion ? 0 : 0.18,
                  ease: HERO_EASE,
                }}
                className="pointer-events-none absolute inset-0 block text-[#F2EFE9] mix-blend-difference"
              >
                EVERYDAY
              </motion.span>
            </span>

            {/* "STYLE" — Crisp White shifting to Crimson Red on Hover */}
            <motion.span
              initial={
                prefersReducedMotion
                  ? { clipPath: "inset(0% 0% 0% 0%)" }
                  : { clipPath: "inset(100% 0% 0% 0%)" }
              }
              animate={{
                clipPath: shouldAnimateIn
                  ? "inset(0% 0% 0% 0%)"
                  : "inset(100% 0% 0% 0%)",
              }}
              transition={{
                duration: 0.72,
                delay: prefersReducedMotion ? 0 : 0.22,
                ease: HERO_EASE,
              }}
              className="inline-block align-top text-[#FFFFFF] transition-colors duration-300 group-hover/hero:text-[#E11D2E]"
            >
              STYLE
            </motion.span>

            {/* Crimson Red Tilted Pill Sticker Next to STYLE */}
            <motion.sup
              initial={
                prefersReducedMotion
                  ? { clipPath: "inset(0% 0% 0% 0%)" }
                  : { clipPath: "inset(100% 0% 0% 0%)" }
              }
              animate={{
                clipPath: shouldAnimateIn
                  ? "inset(0% 0% 0% 0%)"
                  : "inset(100% 0% 0% 0%)",
              }}
              transition={{
                duration: 0.65,
                delay: prefersReducedMotion ? 0 : 0.3,
                ease: HERO_EASE,
              }}
              className="mt-1 ml-2 inline-block -rotate-6 rounded-full bg-[#E11D2E] px-2.5 py-1 align-top font-mono text-[10px] leading-none font-bold tracking-[0.14em] text-white transition-transform duration-300 group-hover/hero:rotate-3 md:mt-2 md:ml-3 md:px-3 md:text-xs"
            >
              {liveHero?.heroTag || "DROP 01"}
            </motion.sup>
          </span>
        </h1>
      </div>

      {/* Bottom-Left Trust & Kinetic CTA Block Matching Full-Width Navbar Padding + Safe Area */}
      <div className="relative z-20 flex h-full w-full items-end justify-start px-4 pb-[calc(2rem+env(safe-area-inset-bottom,0px))] sm:px-6 md:px-12 md:pb-12">
        <div className="flex max-w-lg flex-col items-start gap-4">
          {/* Row 1: 5 Crisp Crimson Stars + Brand Trust Line */}
          <motion.div
            initial={
              prefersReducedMotion
                ? { opacity: 1, y: 0 }
                : { opacity: 0, y: 16 }
            }
            animate={
              shouldAnimateIn ? { opacity: 1, y: 0 } : { opacity: 0, y: 16 }
            }
            transition={{
              duration: 0.65,
              delay: prefersReducedMotion ? 0 : 0.28,
              ease: HERO_EASE,
            }}
            className="flex flex-wrap items-center gap-2.5"
          >
            <span
              aria-label="Rated 5 out of 5 stars"
              className="text-sm tracking-[0.16em] text-[#E11D2E] select-none"
            >
              ★★★★★
            </span>
            <span className="font-sans text-xs font-bold text-white sm:text-sm">
              Trusted by Streetwear &amp; Sneaker Collectors.
            </span>
          </motion.div>

          {/* Row 2: Brand Subtitle */}
          <motion.p
            initial={
              prefersReducedMotion
                ? { opacity: 1, y: 0 }
                : { opacity: 0, y: 16 }
            }
            animate={
              shouldAnimateIn ? { opacity: 1, y: 0 } : { opacity: 0, y: 16 }
            }
            transition={{
              duration: 0.65,
              delay: prefersReducedMotion ? 0 : 0.38,
              ease: HERO_EASE,
            }}
            className="max-w-[48ch] font-sans text-sm leading-relaxed text-white/90 sm:text-base"
          >
            DREEVV unites limited-drop sneakers, heavyweight fits, iconic
            football jerseys, and essential accessories for your daily rotation.
          </motion.p>

          {/* Row 3: Animated Kinetic "Explore Products" CTA with Liquid Curtain Wipe + Shimmer Sweep */}
          <motion.div
            initial={
              prefersReducedMotion
                ? { opacity: 1, y: 0 }
                : { opacity: 0, y: 16 }
            }
            animate={
              shouldAnimateIn ? { opacity: 1, y: 0 } : { opacity: 0, y: 16 }
            }
            transition={{
              duration: 0.65,
              delay: prefersReducedMotion ? 0 : 0.48,
              ease: HERO_EASE,
            }}
            className="pt-1"
          >
            <motion.div
              whileTap={prefersReducedMotion ? undefined : { scale: 0.95 }}
              transition={{ type: "spring", stiffness: 500, damping: 24 }}
              onHoverStart={() => setIsCtaHovered(true)}
              onHoverEnd={() => setIsCtaHovered(false)}
              className="inline-block"
            >
              <Link
                href="#shop-all"
                className={`group relative inline-flex items-center justify-center gap-2.5 overflow-hidden rounded-[4px] border border-white/25 bg-white px-7 py-3.5 font-sans text-sm font-semibold transition-shadow duration-300 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white ${
                  isCtaHovered
                    ? "shadow-[0_14px_38px_rgba(225,29,46,0.42)]"
                    : "shadow-[0_12px_32px_rgba(0,0,0,0.4)]"
                }`}
              >
                {/* Liquid Crimson Curtain Wipe Expanding from Bottom */}
                <motion.span
                  aria-hidden="true"
                  initial={false}
                  animate={{ scaleY: isCtaHovered ? 1 : 0 }}
                  transition={
                    prefersReducedMotion
                      ? { duration: 0.16 }
                      : { duration: 0.36, ease: HERO_EASE }
                  }
                  style={{ originY: 1 }}
                  className="pointer-events-none absolute inset-0 bg-[#E11D2E]"
                />

                {/* Subtle Periodic Shimmer Sweep Across Surface */}
                {!prefersReducedMotion && (
                  <motion.span
                    aria-hidden="true"
                    initial={{ x: "-130%" }}
                    animate={{ x: ["-130%", "230%"] }}
                    transition={{
                      duration: 1.15,
                      repeat: Infinity,
                      repeatDelay: 3.6,
                      ease: HERO_EASE,
                    }}
                    className="pointer-events-none absolute inset-y-0 w-1/2 -skew-x-20 bg-gradient-to-r from-transparent via-white/45 to-transparent"
                  />
                )}

                {/* Kinetic Slot-Roll Label */}
                <span className="relative z-10 block overflow-hidden leading-[1.2]">
                  <motion.span
                    animate={
                      prefersReducedMotion
                        ? undefined
                        : { y: isCtaHovered ? "-100%" : "0%" }
                    }
                    transition={{ duration: 0.3, ease: HERO_EASE }}
                    className={`block transition-colors duration-200 ${
                      prefersReducedMotion && isCtaHovered
                        ? "text-white"
                        : "text-black"
                    }`}
                  >
                    Explore Products
                  </motion.span>
                  {!prefersReducedMotion && (
                    <motion.span
                      aria-hidden="true"
                      initial={{ y: "100%" }}
                      animate={{ y: isCtaHovered ? "0%" : "100%" }}
                      transition={{ duration: 0.3, ease: HERO_EASE }}
                      className="absolute inset-0 block text-white"
                    >
                      Explore Products
                    </motion.span>
                  )}
                </span>

                {/* Paired Animated Arrow Gliding Rightward */}
                <span className="relative z-10 flex h-4 w-4 items-center justify-center overflow-hidden">
                  <motion.span
                    animate={
                      prefersReducedMotion
                        ? undefined
                        : {
                            x: isCtaHovered ? "115%" : "0%",
                            opacity: isCtaHovered ? 0 : 1,
                          }
                    }
                    transition={{ duration: 0.28, ease: HERO_EASE }}
                    className={`flex items-center justify-center transition-colors duration-200 ${
                      prefersReducedMotion && isCtaHovered
                        ? "text-white"
                        : "text-black"
                    }`}
                  >
                    <ArrowRight className="h-4 w-4" strokeWidth={2} />
                  </motion.span>
                  {!prefersReducedMotion && (
                    <motion.span
                      aria-hidden="true"
                      initial={{ x: "-115%", opacity: 0 }}
                      animate={{
                        x: isCtaHovered ? "0%" : "-115%",
                        opacity: isCtaHovered ? 1 : 0,
                      }}
                      transition={{ duration: 0.28, ease: HERO_EASE }}
                      className="absolute inset-0 flex items-center justify-center text-white"
                    >
                      <ArrowRight className="h-4 w-4" strokeWidth={2} />
                    </motion.span>
                  )}
                </span>
              </Link>
            </motion.div>
          </motion.div>
        </div>
      </div>
    </section>
  );
}
