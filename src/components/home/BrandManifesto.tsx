"use client";

import { useRef } from "react";
import {
  motion,
  useReducedMotion,
  useScroll,
  useTransform,
  type MotionValue,
} from "framer-motion";

const MANIFESTO_STATEMENT =
  "Built for those who notice every stitch. Master-grade 1:1 sneakers, heavyweight garments, and curated headwear — crafted for everyday rotation without the resale markup.";

const MANIFESTO_WORDS = MANIFESTO_STATEMENT.split(" ");

interface RevealWordProps {
  word: string;
  range: [number, number];
  progress: MotionValue<number>;
}

function RevealWord({ word, range, progress }: RevealWordProps) {
  const opacity = useTransform(progress, range, [0.22, 1]);

  return (
    <span className="relative mr-[0.26em] inline-block">
      <motion.span style={{ opacity }} className="text-[#111214]">
        {word}
      </motion.span>
    </span>
  );
}

export function BrandManifesto() {
  const sectionRef = useRef<HTMLElement>(null);
  const prefersReducedMotion = useReducedMotion();

  const { scrollYProgress } = useScroll({
    target: sectionRef,
    offset: ["start 0.82", "end 0.52"],
  });

  return (
    <section
      ref={sectionRef}
      aria-labelledby="manifesto-label"
      className="relative w-full border-b border-[#E2E2DE] bg-[#F7F7F5] py-24 text-[#111214] md:py-32"
    >
      <div className="mx-auto max-w-[1440px] px-5 sm:px-8 lg:px-12">
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:gap-12">
          {/* Left (3 cols): Mono micro-label with subtle accent dot */}
          <div className="lg:col-span-3 lg:pt-2">
            <div
              id="manifesto-label"
              className="inline-flex items-center gap-2.5 font-mono text-xs font-medium tracking-[0.14em] text-[#5C5E64] uppercase"
            >
              <span
                aria-hidden="true"
                className="h-2 w-2 rounded-full bg-[#111214] ring-4 ring-[#111214]/10"
              />
              <span>01 / THE DREEVV STANDARD</span>
            </div>
          </div>

          {/* Right (9 cols): Scroll-linked editorial display typography */}
          <div className="lg:col-span-9">
            <p className="max-w-[34ch] font-display text-[clamp(1.75rem,3.5vw,3.35rem)] leading-[1.14] font-bold tracking-[-0.03em] text-[#111214]">
              {prefersReducedMotion
                ? MANIFESTO_STATEMENT
                : MANIFESTO_WORDS.map((word, index) => {
                    const start = index / MANIFESTO_WORDS.length;
                    const end = Math.min(
                      start + 1.6 / MANIFESTO_WORDS.length,
                      1
                    );

                    return (
                      <RevealWord
                        key={`${word}-${index}`}
                        word={word}
                        range={[start, end]}
                        progress={scrollYProgress}
                      />
                    );
                  })}
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
