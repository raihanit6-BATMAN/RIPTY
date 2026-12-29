"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";

interface EditorialPhotoRevealProps {
  children: ReactNode;
  /** Card index in the grid for left-to-right column stagger (0..3) */
  index?: number;
  /** Number of columns per row used to cycle stagger cleanly */
  columns?: number;
  className?: string;
}

/**
 * outfit.hellohello.co-inspired left-to-right curtain wipe + subtle inner de-zoom.
 *
 * IMPORTANT ARCHITECTURE NOTE:
 * Chromium computes IntersectionObserver ratios AFTER `clip-path`, so an element
 * starting at `inset(0% 100% 0% 0%)` has a 0px intersection rect if observed directly.
 * We therefore observe an UNCLIPPED outer host `div` (100% x 100%) and animate the
 * inner curtain layer via GPU-composited CSS transitions.
 */
export function EditorialPhotoReveal({
  children,
  index = 0,
  columns = 4,
  className = "h-full w-full",
}: EditorialPhotoRevealProps) {
  const hostRef = useRef<HTMLDivElement>(null);
  const [isRevealed, setIsRevealed] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);

  useEffect(() => {
    const el = hostRef.current;
    if (!el) return;

    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    if (mq.matches) {
      setReducedMotion(true);
      setIsRevealed(true);
      return;
    }

    if (typeof IntersectionObserver === "undefined") {
      setIsRevealed(true);
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        if (!entry) return;

        if (entry.isIntersecting) {
          setIsRevealed(true);
        } else {
          // Only reset when truly vertically outside the viewport so horizontal
          // marquee cards (ShopByCategory) never un-reveal mid-row and edge scroll never flickers.
          const rect = entry.boundingClientRect;
          const vh = window.innerHeight || 900;
          if (rect.bottom < -36 || rect.top > vh + 36) {
            setIsRevealed(false);
          }
        }
      },
      {
        threshold: 0.08,
        rootMargin: "0px 0px -20px 0px",
      }
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const colDelayMs = Math.round(
    (Math.max(0, index) % Math.max(1, columns)) * 65
  );

  return (
    <div ref={hostRef} className={className}>
      <div
        style={
          reducedMotion
            ? undefined
            : {
                clipPath: isRevealed
                  ? "inset(0% 0% 0% 0%)"
                  : "inset(0% 100% 0% 0%)",
                transform: isRevealed ? "scale(1)" : "scale(1.07)",
                transition: isRevealed
                  ? `clip-path 780ms cubic-bezier(0.22, 1, 0.36, 1) ${colDelayMs}ms, transform 920ms cubic-bezier(0.22, 1, 0.36, 1) ${colDelayMs}ms`
                  : "none",
              }
        }
        className="h-full w-full will-change-transform motion-reduce:!transform-none motion-reduce:!transition-none"
      >
        {children}
      </div>
    </div>
  );
}

interface EditorialMetaRevealProps {
  children: ReactNode;
  index?: number;
  columns?: number;
  className?: string;
}

/**
 * Synchronized subtle upward reveal for product price & title metadata
 * right beneath the photo curtain wipe (hydration-safe, identical SSR/client DOM).
 */
export function EditorialMetaReveal({
  children,
  index = 0,
  columns = 4,
  className,
}: EditorialMetaRevealProps) {
  const hostRef = useRef<HTMLDivElement>(null);
  const [isRevealed, setIsRevealed] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);

  useEffect(() => {
    const el = hostRef.current;
    if (!el) return;

    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    if (mq.matches) {
      setReducedMotion(true);
      setIsRevealed(true);
      return;
    }

    if (typeof IntersectionObserver === "undefined") {
      setIsRevealed(true);
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        if (!entry) return;

        if (entry.isIntersecting) {
          setIsRevealed(true);
        } else {
          const rect = entry.boundingClientRect;
          const vh = window.innerHeight || 900;
          if (rect.bottom < -36 || rect.top > vh + 36) {
            setIsRevealed(false);
          }
        }
      },
      {
        threshold: 0.08,
        rootMargin: "0px 0px -16px 0px",
      }
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const colDelayMs =
    Math.round((Math.max(0, index) % Math.max(1, columns)) * 65) + 70;

  return (
    <div ref={hostRef} className={className}>
      <div
        style={
          reducedMotion
            ? undefined
            : {
                opacity: isRevealed ? 1 : 0,
                transform: isRevealed
                  ? "translate3d(0, 0px, 0)"
                  : "translate3d(0, 8px, 0)",
                transition: isRevealed
                  ? `opacity 540ms cubic-bezier(0.22, 1, 0.36, 1) ${colDelayMs}ms, transform 540ms cubic-bezier(0.22, 1, 0.36, 1) ${colDelayMs}ms`
                  : "none",
              }
        }
        className="motion-reduce:!opacity-100 motion-reduce:!transform-none motion-reduce:!transition-none"
      >
        {children}
      </div>
    </div>
  );
}

/**
 * Clean minimal studio fallback rendered ONLY when a product image URL fails
 * to load at runtime (`onError`), preventing ugly browser broken-image icons.
 */
export function StudioImageFallback({ label }: { label?: string }) {
  return (
    <div
      aria-hidden="true"
      className="flex h-full w-full flex-col items-center justify-center bg-[#ECEFF1] px-4 text-center select-none"
    >
      <span className="font-display text-[15px] font-black tracking-[0.22em] text-[#111111]/25 uppercase">
        DREEVV
      </span>
      {label && (
        <span className="mt-1 line-clamp-1 max-w-[85%] font-sans text-[10.5px] font-medium tracking-[0.06em] text-[#767677]/75 uppercase">
          {label}
        </span>
      )}
    </div>
  );
}
