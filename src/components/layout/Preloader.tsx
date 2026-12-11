"use client";

import { useEffect, useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { preloaderCards, type PreloaderCardMedia } from "@/src/config/media";

interface PreloaderProps {
  onRevealStart: () => void;
  onComplete: () => void;
}

type PreloaderPhase =
  | "counting"
  | "exit-wave-1"
  | "exit-wave-2"
  | "lifting"
  | "done";

interface BrandGlyph {
  char: string;
  src: string;
  enterAt: number;
  exitWave: 1 | 2;
  exitClip: string;
}

const COUNT_DURATION_MS = 1750;
const FAILSAFE_MAX_MS = 3800;

// In-memory continuity only: preserves smooth progress across Suspense hydration
// swaps and SPA back-navigation, while playing cleanly on every fresh page load/refresh.
let sharedStartTime: number | null = null;
let sharedCompleted = false;

export function hasPreloaderCompleted(): boolean {
  return sharedCompleted;
}

function markPreloaderCompleted() {
  sharedCompleted = true;
}

const BRAND_GLYPHS: readonly BrandGlyph[] = [
  { char: "D", src: "/images/preloader/d.png", enterAt: 5, exitWave: 2, exitClip: "inset(0% 0% 100% 0%)" },
  { char: "R", src: "/images/preloader/r.png", enterAt: 32, exitWave: 1, exitClip: "inset(100% 0% 0% 0%)" },
  { char: "E", src: "/images/preloader/e1.png", enterAt: 52, exitWave: 2, exitClip: "inset(100% 0% 0% 0%)" },
  { char: "E", src: "/images/preloader/e2.png", enterAt: 15, exitWave: 1, exitClip: "inset(0% 0% 100% 0%)" },
  { char: "V", src: "/images/preloader/v1.png", enterAt: 43, exitWave: 1, exitClip: "inset(100% 0% 0% 0%)" },
  { char: "V", src: "/images/preloader/v2.png", enterAt: 24, exitWave: 2, exitClip: "inset(0% 0% 100% 0%)" },
];

const CURTAIN_EASE: [number, number, number, number] = [0.76, 0, 0.24, 1];
const SLICE_IN_EASE: [number, number, number, number] = [0.22, 1, 0.36, 1];

function PreloaderPhotoCard({
  card,
  zIndex,
}: {
  card: PreloaderCardMedia;
  zIndex: number;
}) {
  const [imgState, setImgState] = useState<"primary" | "fallback" | "surface">(
    "primary"
  );

  const resolvedSrc =
    imgState === "primary"
      ? card.src
      : imgState === "fallback"
        ? card.fallbackSrc
        : null;

  return (
    <motion.div
      initial={{
        scale: 0.92,
        rotate: card.rotation * 1.15,
        x: card.offsetX * 1.15,
        y: card.offsetY * 1.15,
      }}
      animate={{
        scale: 1,
        rotate: card.rotation,
        x: card.offsetX,
        y: card.offsetY,
      }}
      transition={{
        duration: 0.24,
        ease: SLICE_IN_EASE,
      }}
      style={{
        zIndex,
        background: resolvedSrc ? "transparent" : card.fallbackSurface,
      }}
      className="absolute inset-0 overflow-hidden rounded-none border-0 bg-transparent p-0 outline-none shadow-[0_20px_48px_rgba(0,0,0,0.65)]"
    >
      {resolvedSrc && (
        /* eslint-disable-next-line @next/next/no-img-element */
        <img
          src={resolvedSrc}
          alt={card.alt}
          loading="eager"
          decoding="async"
          onError={() =>
            setImgState((prev) =>
              prev === "primary" ? "fallback" : "surface"
            )
          }
          className="block h-full w-full rounded-none border-0 object-cover object-center p-0 contrast-105"
        />
      )}
    </motion.div>
  );
}

export function Preloader({ onRevealStart, onComplete }: PreloaderProps) {
  const prefersReducedMotion = useReducedMotion();
  const [count, setCount] = useState(() => {
    if (sharedStartTime === null || typeof performance === "undefined") {
      return 0;
    }
    const raw = Math.min(
      (performance.now() - sharedStartTime) / COUNT_DURATION_MS,
      1
    );
    const eased =
      raw < 0.5 ? 2 * raw * raw : 1 - Math.pow(-2 * raw + 2, 2) / 2;
    return Math.round(eased * 100);
  });
  const [phase, setPhase] = useState<PreloaderPhase>("counting");
  const [isDotHidden, setIsDotHidden] = useState(false);

  useEffect(() => {
    // Skip immediately if already played in this tab session
    if (hasPreloaderCompleted()) {
      onRevealStart();
      setPhase("done");
      onComplete();
      return;
    }

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    let finished = false;
    const finishAll = () => {
      if (finished) return;
      finished = true;
      markPreloaderCompleted();
      document.body.style.overflow = previousOverflow;
      onRevealStart();
      setPhase("done");
      onComplete();
    };

    if (prefersReducedMotion) {
      const quickTimer = window.setTimeout(finishAll, 120);
      return () => {
        window.clearTimeout(quickTimer);
        document.body.style.overflow = previousOverflow;
      };
    }

    if (sharedStartTime === null) {
      sharedStartTime = performance.now();
    }
    const startTime = sharedStartTime;

    // Eagerly warm all 5 tossed photo cards so they appear crisp with zero decode delay
    for (const card of preloaderCards) {
      const preloadImg = new window.Image();
      preloadImg.src = card.src;
    }

    let rafId = 0;
    let wave2Timer = 0;
    let hideDotTimer = 0;
    let liftTimer = 0;
    let doneTimer = 0;
    let lastShownCount = -1;

    // Hard failsafe (after full sequence) guarantees scrolling can never stall
    const failsafeTimer = window.setTimeout(finishAll, FAILSAFE_MAX_MS);

    const startExitSequence = () => {
      setCount(100);
      setPhase("exit-wave-1");

      wave2Timer = window.setTimeout(() => {
        setPhase("exit-wave-2");
      }, 150);

      hideDotTimer = window.setTimeout(() => {
        setIsDotHidden(true);
      }, 280);

      liftTimer = window.setTimeout(() => {
        setPhase("lifting");
        onRevealStart();

        doneTimer = window.setTimeout(finishAll, 580);
      }, 300);
    };

    const tick = (now: number) => {
      const elapsed = now - startTime;
      const rawProgress = Math.min(elapsed / COUNT_DURATION_MS, 1);
      const eased =
        rawProgress < 0.5
          ? 2 * rawProgress * rawProgress
          : 1 - Math.pow(-2 * rawProgress + 2, 2) / 2;

      const nextInt = Math.round(eased * 100);
      if (nextInt !== lastShownCount) {
        lastShownCount = nextInt;
        setCount(nextInt);
      }

      if (rawProgress < 1) {
        rafId = window.requestAnimationFrame(tick);
      } else {
        startExitSequence();
      }
    };

    rafId = window.requestAnimationFrame(tick);

    return () => {
      window.cancelAnimationFrame(rafId);
      window.clearTimeout(wave2Timer);
      window.clearTimeout(hideDotTimer);
      window.clearTimeout(liftTimer);
      window.clearTimeout(doneTimer);
      window.clearTimeout(failsafeTimer);
      document.body.style.overflow = previousOverflow;
    };
  }, [onComplete, onRevealStart, prefersReducedMotion]);

  if (phase === "done") {
    return null;
  }

  const effectiveCount = prefersReducedMotion ? 100 : count;
  const formattedCount = String(effectiveCount).padStart(3, "0");
  const isCollapsingOrDone = phase !== "counting";

  const climbScaleProgress = Math.min(effectiveCount / 30, 1);
  const easedClimbScale = 1 - Math.pow(1 - climbScaleProgress, 3);
  const activeStackScale = 0.08 + easedClimbScale * 0.92;

  return (
    <motion.div
      aria-label="Loading Dreevv storefront"
      role="status"
      aria-live="polite"
      initial={{ y: "0%" }}
      animate={{ y: phase === "lifting" ? "-100%" : "0%" }}
      transition={{
        duration: 0.56,
        ease: CURTAIN_EASE,
      }}
      className="fixed inset-0 z-50 flex items-center justify-center overflow-hidden bg-[#000000] will-change-transform select-none"
    >
      <div
        style={{ isolation: "isolate" }}
        className="relative flex h-full w-full items-center justify-center bg-[#000000]"
      >
        {!isDotHidden && (
          <motion.div
            initial={{ scale: 0.08 }}
            animate={{
              scale: isCollapsingOrDone ? 0.08 : activeStackScale,
            }}
            transition={
              isCollapsingOrDone
                ? { duration: 0.28, ease: CURTAIN_EASE }
                : { duration: 0 }
            }
            className="relative z-10 aspect-[3/4] max-h-[62vh] w-[min(280px,46vh)] sm:w-[min(360px,46vh)] md:w-[min(420px,46vh)]"
          >
            {(effectiveCount < (preloaderCards[0]?.triggerAt ?? 8) ||
              isCollapsingOrDone) && (
              <div
                style={{ zIndex: 1 }}
                className="absolute inset-0 rounded-none border-0 bg-[#141414] p-0"
              >
                {preloaderCards[0] && (
                  /* eslint-disable-next-line @next/next/no-img-element */
                  <img
                    src={preloaderCards[0].src}
                    alt=""
                    aria-hidden="true"
                    decoding="async"
                    className="block h-full w-full object-cover object-center"
                  />
                )}
              </div>
            )}

            {!isCollapsingOrDone &&
              preloaderCards.map((card, index) => {
                if (effectiveCount < card.triggerAt) {
                  return null;
                }
                return (
                  <PreloaderPhotoCard
                    key={card.id}
                    card={card}
                    zIndex={index + 2}
                  />
                );
              })}
          </motion.div>
        )}

        <div
          aria-label="DREEVV"
          className="pointer-events-none absolute inset-0 z-30 flex items-center justify-center mix-blend-difference"
        >
          <div className="relative inline-flex items-center justify-center">
            {BRAND_GLYPHS.map((glyph, idx) => {
              const hasEntered = effectiveCount >= glyph.enterAt;
              const isSlicedOut =
                (phase === "exit-wave-1" && glyph.exitWave === 1) ||
                phase === "exit-wave-2" ||
                phase === "lifting";

              const targetClipPath = isSlicedOut
                ? glyph.exitClip
                : hasEntered
                  ? "inset(0% 0% 0% 0%)"
                  : "inset(100% 0% 0% 0%)";

              return (
                <motion.span
                  key={`glyph-${idx}`}
                  initial={{ clipPath: "inset(100% 0% 0% 0%)" }}
                  animate={{ clipPath: targetClipPath }}
                  transition={{
                    duration: isSlicedOut ? 0.14 : 0.26,
                    ease: isSlicedOut ? CURTAIN_EASE : SLICE_IN_EASE,
                  }}
                  className="inline-block shrink-0"
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={glyph.src}
                    alt={glyph.char}
                    loading="eager"
                    decoding="async"
                    draggable={false}
                    className="block h-[8.5vw] w-auto object-contain sm:h-[6.8vw] md:h-[5.4rem]"
                  />
                </motion.span>
              );
            })}

            <motion.span
              initial={{ clipPath: "inset(0% 0% 0% 0%)" }}
              animate={{
                clipPath: isCollapsingOrDone
                  ? "inset(0% 0% 100% 0%)"
                  : "inset(0% 0% 0% 0%)",
              }}
              transition={{ duration: 0.14, ease: CURTAIN_EASE }}
              className="absolute -bottom-1.5 left-full ml-1.5 font-mono text-xs leading-none font-medium tracking-wider text-[#F2EFE9] tabular-nums sm:-bottom-2 sm:ml-2.5 sm:text-sm"
            >
              {formattedCount}
            </motion.span>
          </div>
        </div>
      </div>
    </motion.div>
  );
}
