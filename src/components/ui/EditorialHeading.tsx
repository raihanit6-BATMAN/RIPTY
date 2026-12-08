"use client";

import { useRef, useState } from "react";
import {
  motion,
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
  className = "",
}: EditorialHeadingProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const prefersReducedMotion = useReducedMotion();
  const [isHovered, setIsHovered] = useState(false);

  const { scrollYProgress } = useScroll({
    target: containerRef,
    offset: ["start 88%", "start 18%"],
  });

  const smoothProgress = useSpring(scrollYProgress, {
    stiffness: 68,
    damping: 24,
    mass: 0.45,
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
          className={`mb-2 inline-flex items-center gap-2 font-mono text-[11px] font-bold tracking-[0.2em] uppercase ${
            isLight ? "text-[#E11D2E]" : "text-white/85"
          }`}
        >
          <span
            aria-hidden="true"
            className={`h-1.5 w-1.5 rounded-full ${
              isLight ? "bg-[#E11D2E]" : "bg-white"
            }`}
          />
          <span>{eyebrow}</span>
        </span>
      )}

      <motion.div
        style={prefersReducedMotion ? undefined : { y }}
        className="relative will-change-transform"
      >
        <h2
          id={id}
          className="cursor-default font-display text-[clamp(2.6rem,6.6vw,5.25rem)] leading-[0.88] font-black tracking-[-0.01em] uppercase select-none"
        >
          {/* LINE 1: Scroll-Synced Color Wave + Double-Line Offset Ghost on Hover */}
          <span className="relative block">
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
          <span className="relative mt-0.5 block">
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
            className={`pointer-events-none mt-2 inline-flex items-center rounded-full px-3 py-1 font-sans text-[11px] leading-none font-bold tracking-[0.04em] shadow-md sm:absolute sm:-top-2 sm:-right-4 sm:mt-0 md:-right-12 ${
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
