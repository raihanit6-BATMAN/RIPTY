"use client";

import { useEffect, useRef, useState } from "react";
import {
  motion,
  useMotionValue,
  useReducedMotion,
  useScroll,
  useSpring,
  useTransform,
  type MotionValue,
} from "framer-motion";

interface EditorialHeadingProps {
  id?: string;
  eyebrow?: string;
  line1: string;
  line2: string;
  /** Playful tilted pill sticker inspired by editorial poster typography */
  sticker?: string;
  /** "light" = white/blush canvas (blush -> crimson -> ink/red); "red" = solid crimson canvas */
  tone?: "light" | "red";
  align?: "left" | "center";
  /** Guarantees scroll progress reaches 100% before document bottom (for footer headings) */
  completeAtBottom?: boolean;
  /** Renders line1 and line2 on a single horizontal baseline instead of stacked */
  singleLine?: boolean;
  /** Uses a smaller, cleaner font scale on narrow mobile screens while keeping desktop unchanged */
  compactMobile?: boolean;
  className?: string;
}

const WIPE_EASE: [number, number, number, number] = [0.22, 1, 0.36, 1];

interface ScrollWaveWordProps {
  word: string;
  index: number;
  total: number;
  progress: MotionValue<number>;
  mutedColor: string;
  peakColor: string;
  finalColor: string;
}

function ScrollWaveWord({
  word,
  index,
  total,
  progress,
  mutedColor,
  peakColor,
  finalColor,
}: ScrollWaveWordProps) {
  // Deliberate, clearly visible 4-stop wave across the full viewport scroll travel
  const rangeStart = 0.06;
  const rangeEnd = 0.92;
  const span = rangeEnd - rangeStart;
  const step = span / Math.max(1, total);

  const start = rangeStart + index * step * 0.78;
  const peakIn = Math.min(rangeEnd, start + step * 0.45);
  const peakOut = Math.min(rangeEnd + 0.04, start + step * 1.15);
  const end = Math.min(1, start + step * 1.75);

  const color = useTransform(
    progress,
    [start, peakIn, peakOut, end],
    [mutedColor, peakColor, peakColor, finalColor]
  );

  return (
    <motion.span style={{ color }} className="inline-block">
      {word}
    </motion.span>
  );
}

/**
 * Big, ultra-readable 2-line stacked condensed display heading with:
 * - Scroll-synced 3-stage word-by-word color wave (muted -> Crimson Red peak -> final Ink/Red)
 * - Double-layer outline offset + solid fill curtain wipe on hover
 * - Playful tilted sticker badge that reacts on scroll & hover
 */
export function EditorialHeading({
  id,
  eyebrow,
  line1,
  line2,
  sticker,
  tone = "light",
  align = "left",
  completeAtBottom = false,
  singleLine = false,
  compactMobile = false,
  className = "",
}: EditorialHeadingProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const prefersReducedMotion = useReducedMotion();
  const [isHovered, setIsHovered] = useState(false);

  const { scrollYProgress } = useScroll({
    target: containerRef,
    offset: ["start 88%", "start 18%"],
  });

  const bottomProgress = useMotionValue(0);

  useEffect(() => {
    if (!completeAtBottom || prefersReducedMotion) return;

    let rafId = 0;

    const updateProgress = () => {
      rafId = 0;
      const el = containerRef.current;
      if (!el) return;
      const vh = window.innerHeight;
      const scrollY = window.scrollY;
      const maxScroll = Math.max(0, document.documentElement.scrollHeight - vh);
      const rect = el.getBoundingClientRect();
      const elDocTop = rect.top + scrollY;

      // Start filling as heading enters lower viewport; guarantee 1.0 slightly before maxScroll
      const startScrollY = Math.max(0, elDocTop - vh * 0.94);
      const endScrollY = Math.max(startScrollY + 1, maxScroll - 24);

      if (maxScroll - scrollY <= 28) {
        bottomProgress.set(1);
        return;
      }

      const raw = (scrollY - startScrollY) / (endScrollY - startScrollY);
      bottomProgress.set(Math.max(0, Math.min(1, raw)));
    };

    const scheduleUpdate = () => {
      if (rafId) return;
      rafId = window.requestAnimationFrame(updateProgress);
    };

    updateProgress();
    window.addEventListener("scroll", scheduleUpdate, { passive: true });
    window.addEventListener("resize", scheduleUpdate, { passive: true });

    let resizeObserver: ResizeObserver | null = null;
    if (typeof ResizeObserver !== "undefined" && document.body) {
      resizeObserver = new ResizeObserver(scheduleUpdate);
      resizeObserver.observe(document.body);
    }

    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      window.removeEventListener("scroll", scheduleUpdate);
      window.removeEventListener("resize", scheduleUpdate);
      resizeObserver?.disconnect();
    };
  }, [completeAtBottom, prefersReducedMotion, bottomProgress]);

  const activeSourceProgress = completeAtBottom ? bottomProgress : scrollYProgress;

  const smoothProgress = useSpring(activeSourceProgress, {
    stiffness: 85,
    damping: 26,
    mass: 0.4,
  });

  const y = useTransform(smoothProgress, [0, 0.45], [20, 0]);
  const stickerScale = useTransform(smoothProgress, [0.35, 0.72], [0.78, 1]);
  const stickerOpacity = useTransform(smoothProgress, [0.3, 0.65], [0, 1]);

  const isLight = tone === "light";
  const line1Words = line1.trim().split(/\s+/);
  const line2Words = line2.trim().split(/\s+/);
  const totalWords = line1Words.length + line2Words.length;

  return (
    <div
      ref={containerRef}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      className={`group/heading relative inline-flex flex-col ${
        align === "center" ? "items-center text-center" : "items-start text-left"
      } ${className}`}
    >
      {eyebrow && (
        <span
          className={`${
            compactMobile ? "mb-1.5 text-[10px] sm:mb-2 sm:text-[11px]" : "mb-2 text-[11px]"
          } inline-flex items-center font-mono font-bold tracking-[0.2em] uppercase ${
            isLight ? "text-[#E11D2E]" : "text-white/85"
          }`}
        >
          <span>{eyebrow}</span>
        </span>
      )}

      <motion.div
        style={prefersReducedMotion ? undefined : { y }}
        className="relative will-change-transform"
      >
        <h2
          id={id}
          className={`cursor-default font-display ${
            compactMobile
              ? singleLine
                ? "text-[clamp(1.38rem,5.4vw,2.2rem)] sm:text-[clamp(2.35rem,4.9vw,4.5rem)]"
                : "text-[clamp(1.85rem,7.2vw,2.45rem)] sm:text-[clamp(2.6rem,6.6vw,5.25rem)]"
              : "text-[clamp(2.6rem,6.6vw,5.25rem)]"
          } leading-[0.88] font-black tracking-[-0.01em] uppercase select-none ${
            singleLine
              ? `flex flex-wrap items-baseline gap-x-[0.24em] ${
                  align === "center" ? "justify-center" : ""
                }`
              : ""
          }`}
        >
          {/* LINE 1: Scroll-Synced Color Wave + Double-Line Offset Ghost on Hover */}
          <span className={`relative ${singleLine ? "inline-block" : "block"}`}>
            <motion.span
              aria-hidden="true"
              animate={
                prefersReducedMotion
                  ? undefined
                  : {
                      x: isHovered ? 4 : 0,
                      y: isHovered ? -3 : 0,
                      opacity: isHovered ? 1 : 0,
                    }
              }
              transition={{ duration: 0.28, ease: WIPE_EASE }}
              className={`pointer-events-none absolute inset-0 block ${
                isLight ? "dreevv-stroke-red" : "dreevv-stroke-white"
              }`}
            >
              {line1}
            </motion.span>

            <span className="relative flex flex-wrap gap-x-[0.22em] transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover/heading:-translate-y-0.5">
              {prefersReducedMotion ? (
                <span className={isLight ? "text-[#0A0A0A]" : "text-white"}>
                  {line1}
                </span>
              ) : (
                line1Words.map((word, idx) => (
                  <ScrollWaveWord
                    key={`l1-${idx}-${word}`}
                    word={word}
                    index={idx}
                    total={totalWords}
                    progress={smoothProgress}
                    mutedColor={
                      isLight
                        ? "rgba(225, 29, 46, 0.24)"
                        : "rgba(255, 255, 255, 0.28)"
                    }
                    peakColor={isLight ? "#E11D2E" : "#0A0A0A"}
                    finalColor={isLight ? "#0A0A0A" : "#FFFFFF"}
                  />
                ))
              )}
            </span>
          </span>

          {/* LINE 2: Architectural Two-Line Inline Scroll Wave -> Solid Fill Curtain Wipe on Hover */}
          <span
            className={`relative ${
              singleLine ? "inline-block" : "mt-0.5 block"
            }`}
          >
            <span className="font-inline flex flex-wrap gap-x-[0.22em]">
              {prefersReducedMotion ? (
                <span className={isLight ? "text-[#E11D2E]" : "text-white"}>
                  {line2}
                </span>
              ) : (
                line2Words.map((word, idx) => (
                  <ScrollWaveWord
                    key={`l2-${idx}-${word}`}
                    word={word}
                    index={line1Words.length + idx}
                    total={totalWords}
                    progress={smoothProgress}
                    mutedColor={
                      isLight
                        ? "rgba(225, 29, 46, 0.24)"
                        : "rgba(255, 255, 255, 0.28)"
                    }
                    peakColor={isLight ? "#0A0A0A" : "#0A0A0A"}
                    finalColor={isLight ? "#E11D2E" : "#FFFFFF"}
                  />
                ))
              )}
            </span>

            {/* Hover Wipe Overlay Layer */}
            {!prefersReducedMotion && (
              <motion.span
                aria-hidden="true"
                initial={false}
                animate={{
                  clipPath: isHovered
                    ? "inset(0% 0% 0% 0%)"
                    : "inset(0% 100% 0% 0%)",
                }}
                transition={{ duration: 0.38, ease: WIPE_EASE }}
                className="font-display pointer-events-none absolute inset-0 block text-[#0A0A0A]"
              >
                {line2}
              </motion.span>
            )}
          </span>
        </h2>

        {/* Playful Editorial Tilted Pill Sticker */}
        {sticker && (
          <motion.span
            aria-hidden="true"
            style={
              prefersReducedMotion
                ? undefined
                : { scale: stickerScale, opacity: stickerOpacity }
            }
            animate={
              prefersReducedMotion
                ? undefined
                : {
                    rotate: isHovered ? 4 : -5,
                    y: isHovered ? -2 : 0,
                  }
            }
            transition={{ type: "spring", stiffness: 420, damping: 20 }}
            className={`pointer-events-none mt-1.5 inline-flex items-center rounded-full px-2.5 py-0.5 font-sans text-[10px] leading-none font-bold tracking-[0.04em] whitespace-nowrap shadow-md sm:absolute sm:-top-2 sm:mt-0 sm:px-3 sm:py-1 sm:text-[11px] ${
              singleLine
                ? "sm:left-full sm:ml-3"
                : "sm:-right-4 md:-right-12"
            } ${
              isLight
                ? "bg-[#0A0A0A] text-white group-hover/heading:bg-[#E11D2E]"
                : "bg-white text-[#C8102E]"
            } transition-colors duration-200`}
          >
            {sticker}
          </motion.span>
        )}
      </motion.div>
    </div>
  );
}
