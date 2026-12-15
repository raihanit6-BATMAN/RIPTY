"use client";

import { useEffect, useRef, useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { preloaderCards, type PreloaderCardMedia } from "@/src/config/media";

interface PreloaderProps {
  onRevealStart: () => void;
  onComplete: () => void;
  cardSrcOverrides?: readonly string[];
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
  /** Counter value (005 -> 060) at which this letter slices in (non-sequential) */
  enterAt: number;
  /** Wave 1 slices out first (R, second E, first V); Wave 2 holds ~200ms longer (D, first E, final V) */
  exitWave: 1 | 2;
  /** Asymmetric vertical clip-path exit slice */
  exitClip: string;
}

// In-memory SPA continuity only: plays cleanly on every fresh load/refresh,
// and skips if already completed within the same SPA navigation session.
let sharedCompleted = false;

export function hasPreloaderCompleted(): boolean {
  return sharedCompleted;
}

// Preserved custom DREEVV PNG glyph wordmark (strictly "DREEVV", no ® symbol)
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
        scale: 0.9,
        rotate: card.rotation * 1.25,
        x: card.offsetX * 1.25,
        y: card.offsetY * 1.25,
      }}
      animate={{
        scale: 1,
        rotate: card.rotation,
        x: card.offsetX,
        y: card.offsetY,
      }}
      transition={{
        duration: 0.22,
        ease: SLICE_IN_EASE,
      }}
      style={{
        zIndex,
        background: resolvedSrc ? "transparent" : card.fallbackSurface,
      }}
      className="absolute inset-0 overflow-hidden rounded-none border-0 bg-transparent p-0 outline-none shadow-[0_24px_64px_rgba(0,0,0,0.75)]"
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

export function Preloader({
  onRevealStart,
  onComplete,
  cardSrcOverrides,
}: PreloaderProps) {
  const resolvedCards = cardSrcOverrides
    ? preloaderCards.map((card, index) => ({
        ...card,
        src: cardSrcOverrides[index] || card.src,
      }))
    : preloaderCards;

  const prefersReducedMotion = useReducedMotion();
  const [count, setCount] = useState(0);
  const [phase, setPhase] = useState<PreloaderPhase>("counting");
  const [isDotHidden, setIsDotHidden] = useState(false);
  const [baseCardFallback, setBaseCardFallback] = useState(false);

  const onRevealStartRef = useRef(onRevealStart);
  const onCompleteRef = useRef(onComplete);
  const cardsRef = useRef(resolvedCards);
  onRevealStartRef.current = onRevealStart;
  onCompleteRef.current = onComplete;
  cardsRef.current = resolvedCards;

  useEffect(() => {
    if (sharedCompleted) {
      onRevealStartRef.current();
      setPhase("done");
      onCompleteRef.current();
      return;
    }

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    if (prefersReducedMotion) {
      const quickTimer = window.setTimeout(() => {
        sharedCompleted = true;
        onRevealStartRef.current();
        document.body.style.overflow = previousOverflow;
        setPhase("done");
        onCompleteRef.current();
      }, 180);

      return () => {
        window.clearTimeout(quickTimer);
        document.body.style.overflow = previousOverflow;
      };
    }

    // Eagerly warm all 5 portrait cards (server-resolved .webp or local .jpg)
    for (const card of cardsRef.current) {
      const img = new window.Image();
      img.onerror = () => {
        if (card.fallbackSrc && card.fallbackSrc !== card.src) {
          const fb = new window.Image();
          fb.src = card.fallbackSrc;
        }
      };
      img.src = card.src;
    }

    const durationMs = 2400;
    const startTime = performance.now();
    let rafId = 0;
    let wave2Timer = 0;
    let hideDotTimer = 0;
    let liftTimer = 0;
    let doneTimer = 0;

    const tick = (now: number) => {
      const elapsed = now - startTime;
      const rawProgress = Math.min(elapsed / durationMs, 1);
      const eased =
        rawProgress < 0.5
          ? 2 * rawProgress * rawProgress
          : 1 - Math.pow(-2 * rawProgress + 2, 2) / 2;

      setCount(Math.round(eased * 100));

      if (rawProgress < 1) {
        rafId = window.requestAnimationFrame(tick);
      } else {
        setCount(100);
        // At 100: collapse stack (1 -> 0.08 over ~0.35s) & slice out Wave 1 (R, 2nd E, 1st V)
        setPhase("exit-wave-1");

        // Hold D, 1st E, final V visible for ~200ms longer before slicing out
        wave2Timer = window.setTimeout(() => {
          setPhase("exit-wave-2");
        }, 200);

        // Hide the collapsed center thumbnail right as its 0.35s shrink finishes
        hideDotTimer = window.setTimeout(() => {
          setIsDotHidden(true);
        }, 355);

        // Slide the #000000 curtain upward right after last letters slice out
        liftTimer = window.setTimeout(() => {
          setPhase("lifting");
          onRevealStartRef.current();

          doneTimer = window.setTimeout(() => {
            sharedCompleted = true;
            document.body.style.overflow = previousOverflow;
            setPhase("done");
            onCompleteRef.current();
          }, 760);
        }, 380);
      }
    };

    rafId = window.requestAnimationFrame(tick);

    return () => {
      window.cancelAnimationFrame(rafId);
      window.clearTimeout(wave2Timer);
      window.clearTimeout(hideDotTimer);
      window.clearTimeout(liftTimer);
      window.clearTimeout(doneTimer);
      document.body.style.overflow = previousOverflow;
    };
  }, [prefersReducedMotion]);

  if (phase === "done") {
    return null;
  }

  const effectiveCount = prefersReducedMotion ? 100 : count;
  const formattedCount = String(effectiveCount).padStart(3, "0");
  const isCollapsingOrDone = phase !== "counting";

  // Rapidly scale up from tiny center thumbnail (0.08) at 000 to full size (1.0)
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
        duration: 0.75,
        ease: CURTAIN_EASE,
      }}
      className="fixed inset-0 z-50 flex items-center justify-center overflow-hidden bg-[#000000] select-none"
    >
      {/* Shared Isolation Wrapper: mix-blend-difference composites strictly against cards & #000000 */}
      <div
        style={{ isolation: "isolate" }}
        className="relative flex h-full w-full items-center justify-center bg-[#000000]"
      >
        {/* 1. Pronounced-Tilt Center Card Stack (aspect-[3/4], max-h 62vh) */}
        {!isDotHidden && (
          <motion.div
            initial={{ scale: 0.08 }}
            animate={{
              scale: isCollapsingOrDone ? 0.08 : activeStackScale,
            }}
            transition={
              isCollapsingOrDone
                ? { duration: 0.35, ease: CURTAIN_EASE }
                : { duration: 0 }
            }
            className="relative z-10 aspect-[3/4] max-h-[62vh] w-[min(280px,46.5vh)] sm:w-[min(360px,46.5vh)] md:w-[min(420px,46.5vh)]"
          >
            {/* Starter / Collapse Center Thumbnail */}
            {(effectiveCount < (resolvedCards[0]?.triggerAt ?? 8) ||
              isCollapsingOrDone) && (
              <div
                style={{ zIndex: 1 }}
                className="absolute inset-0 rounded-none border-0 bg-[#141414] p-0"
              >
                {resolvedCards[0] && (
                  /* eslint-disable-next-line @next/next/no-img-element */
                  <img
                    src={
                      baseCardFallback
                        ? resolvedCards[0].fallbackSrc
                        : resolvedCards[0].src
                    }
                    alt=""
                    aria-hidden="true"
                    onError={() => setBaseCardFallback(true)}
                    className="block h-full w-full object-cover object-center"
                  />
                )}
              </div>
            )}

            {/* 5 Tossed Editorial Portrait Cards (8 / 24 / 42 / 60 / 78) */}
            {!isCollapsingOrDone &&
              resolvedCards.map((card, index) => {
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

        {/* 2. Custom PNG "DREEVV" Wordmark + Bottom-Right Counter with Direct mix-blend-mode: difference */}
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
                    duration: isSlicedOut ? 0.17 : 0.38,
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

            {/* 000–100 Counter Locked to Bottom-Right of "DREEVV" */}
            <motion.span
              initial={{ clipPath: "inset(0% 0% 0% 0%)" }}
              animate={{
                clipPath: isCollapsingOrDone
                  ? "inset(0% 0% 100% 0%)"
                  : "inset(0% 0% 0% 0%)",
              }}
              transition={{ duration: 0.16, ease: CURTAIN_EASE }}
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

/**
 * Mounted ONCE outside <Suspense> on the Homepage so Neon DB streaming
 * never unmounts, delays, or restarts the preloader animation.
 */
export function HomePreloaderGate({
  cardSrcs,
}: {
  cardSrcs?: readonly string[];
}) {
  const [isDone, setIsDone] = useState(() => hasPreloaderCompleted());

  if (isDone) {
    return null;
  }

  return (
    <Preloader
      cardSrcOverrides={cardSrcs}
      onRevealStart={() => {
        if (typeof window !== "undefined") {
          window.dispatchEvent(new CustomEvent("dreevv:preloader-reveal"));
        }
      }}
      onComplete={() => setIsDone(true)}
    />
  );
}
