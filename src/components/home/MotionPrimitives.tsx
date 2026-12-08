"use client";

import { useRef, type ReactNode } from "react";
import {
  motion,
  useReducedMotion,
  useScroll,
  useSpring,
  useTransform,
} from "framer-motion";

interface SectionTransitionProps {
  children: ReactNode;
  className?: string;
}

/**
 * Continuous scroll-linked section-to-section editorial depth transition.
 * GPU-composited (`transform`, `opacity`) only. Never wrap sticky or marquee sections.
 */
export function SectionTransition({
  children,
  className = "",
}: SectionTransitionProps) {
  const ref = useRef<HTMLDivElement>(null);
  const prefersReducedMotion = useReducedMotion();

  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ["start end", "end start"],
  });

  const smoothProgress = useSpring(scrollYProgress, {
    stiffness: 120,
    damping: 28,
    mass: 0.25,
  });

  const y = useTransform(smoothProgress, [0, 0.18, 1], [48, 0, 0]);
  const scale = useTransform(
    smoothProgress,
    [0, 0.18, 0.84, 1],
    [0.975, 1, 1, 0.985]
  );
  const opacity = useTransform(
    smoothProgress,
    [0, 0.18, 0.84, 1],
    [0.35, 1, 1, 0.75]
  );

  if (prefersReducedMotion) {
    return (
      <div className={`w-full overflow-x-clip bg-[#FFFFFF] ${className}`}>
        {children}
      </div>
    );
  }

  return (
    <div
      ref={ref}
      className={`w-full overflow-x-clip bg-[#FFFFFF] ${className}`}
    >
      <motion.div
        style={{ y, scale, opacity }}
        className="w-full will-change-transform"
      >
        {children}
      </motion.div>
    </div>
  );
}

interface ScrollTextRevealProps {
  children: ReactNode;
  className?: string;
  id?: string;
  as?: "h2" | "h3" | "p" | "span" | "div";
}

/**
 * Bidirectional scroll-linked text reveal (no `once: true` lock).
 * Animates smoothly both when scrolling down and when scrolling back up.
 */
export function ScrollTextReveal({
  children,
  className = "",
  id,
  as = "h2",
}: ScrollTextRevealProps) {
  const ref = useRef<HTMLDivElement>(null);
  const prefersReducedMotion = useReducedMotion();

  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ["start 96%", "end 6%"],
  });

  const smoothProgress = useSpring(scrollYProgress, {
    stiffness: 150,
    damping: 28,
    mass: 0.2,
  });

  const y = useTransform(smoothProgress, [0, 0.26, 0.78, 1], [36, 0, 0, -18]);
  const opacity = useTransform(
    smoothProgress,
    [0, 0.22, 0.8, 1],
    [0.15, 1, 1, 0.35]
  );
  const clipPath = useTransform(
    smoothProgress,
    [0, 0.24],
    ["inset(0% 0% 100% 0%)", "inset(0% 0% 0% 0%)"]
  );

  const Tag = as;

  if (prefersReducedMotion) {
    return (
      <Tag id={id} className={className}>
        {children}
      </Tag>
    );
  }

  return (
    <div ref={ref} className="overflow-hidden">
      <motion.div
        style={{ y, opacity, clipPath }}
        className="will-change-transform"
      >
        <Tag id={id} className={className}>
          {children}
        </Tag>
      </motion.div>
    </div>
  );
}
