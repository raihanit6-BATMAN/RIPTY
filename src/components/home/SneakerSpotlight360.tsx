"use client";

import {
  useEffect,
  useRef,
  useState,
  type PointerEvent as ReactPointerEvent,
} from "react";
import {
  AnimatePresence,
  motion,
  useMotionValue,
  useReducedMotion,
  useSpring,
  useTransform,
} from "framer-motion";
import { Check, Pause, Play, Rotate3d } from "lucide-react";
import { SPOTLIGHT_SNEAKER } from "@/src/data/sneakers";
import { formatPrice } from "@/src/config/store";
import { useCart } from "@/src/context/CartContext";

const SPOTLIGHT_MARQUEE_ITEMS = [
  "CURATED 1:1 ROTATION",
  "ENGINEERED FOR THE STREETS",
  "DREEVV EXCLUSIVE",
  "MASTER-GRADE SILHOUETTES",
] as const;

export function SneakerSpotlight360() {
  const prefersReducedMotion = useReducedMotion();
  const { addToCart } = useCart();

  const [angle, setAngle] = useState(28);
  const [isAutoRotating, setIsAutoRotating] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [activeHotspotId, setActiveHotspotId] = useState<string>(
    SPOTLIGHT_SNEAKER.hotspots[0]?.id ?? ""
  );
  const [isAddedFeedback, setIsAddedFeedback] = useState(false);

  const stageRef = useRef<HTMLDivElement>(null);
  const dragStartXRef = useRef(0);
  const dragStartAngleRef = useRef(0);
  const addedTimerRef = useRef<number | null>(null);

  // Smooth physics-based 3D mouse-move tilt
  const pointerX = useMotionValue(0);
  const pointerY = useMotionValue(0);
  const smoothX = useSpring(pointerX, { stiffness: 210, damping: 26 });
  const smoothY = useSpring(pointerY, { stiffness: 210, damping: 26 });

  const tiltRotateX = useTransform(smoothY, [-0.5, 0.5], [9, -9]);
  const tiltRotateY = useTransform(smoothX, [-0.5, 0.5], [-14, 14]);

  // Continuous turntable rotation loop
  useEffect(() => {
    if (!isAutoRotating || isDragging || prefersReducedMotion) return;

    let rafId = 0;
    let lastTime = performance.now();

    const step = (now: number) => {
      const deltaSec = (now - lastTime) / 1000;
      lastTime = now;
      setAngle((prev) => (prev + deltaSec * 40) % 360);
      rafId = window.requestAnimationFrame(step);
    };

    rafId = window.requestAnimationFrame(step);
    return () => window.cancelAnimationFrame(rafId);
  }, [isAutoRotating, isDragging, prefersReducedMotion]);

  useEffect(() => {
    return () => {
      if (addedTimerRef.current) {
        window.clearTimeout(addedTimerRef.current);
      }
    };
  }, []);

  const normalizedAngle = ((Math.round(angle) % 360) + 360) % 360;
  const totalFrames = SPOTLIGHT_SNEAKER.frames360.length;
  const activeFrameIndex =
    Math.floor((normalizedAngle / 360) * totalFrames) % totalFrames;
  const activeFrame = SPOTLIGHT_SNEAKER.frames360[activeFrameIndex];

  // Smooth orbital yaw & elevation across 360° scrub
  const rad = (normalizedAngle * Math.PI) / 180;
  const orbitalYaw = Math.sin(rad) * 12;
  const orbitalFloatY = Math.cos(rad * 2) * -4;
  const shadowScale = 1 - Math.abs(Math.sin(rad)) * 0.1;

  // Orbit dot position along the studio turntable ellipse
  const orbitDotX = 50 + Math.sin(rad) * 42;
  const orbitDotY = 50 + Math.cos(rad) * 42;

  const handleStagePointerDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    if ((e.target as HTMLElement).closest("button")) return;

    setIsDragging(true);
    setIsAutoRotating(false);
    dragStartXRef.current = e.clientX;
    dragStartAngleRef.current = angle;
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const handleStagePointerMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    const rect = stageRef.current?.getBoundingClientRect();
    if (rect && !prefersReducedMotion) {
      const relX = (e.clientX - rect.left) / rect.width - 0.5;
      const relY = (e.clientY - rect.top) / rect.height - 0.5;
      pointerX.set(Math.max(-0.5, Math.min(0.5, relX)));
      pointerY.set(Math.max(-0.5, Math.min(0.5, relY)));
    }

    if (!isDragging) return;
    const deltaX = e.clientX - dragStartXRef.current;
    setAngle(dragStartAngleRef.current + deltaX * 0.7);
  };

  const handleStagePointerUp = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (isDragging) {
      setIsDragging(false);
      if (e.currentTarget.hasPointerCapture(e.pointerId)) {
        e.currentTarget.releasePointerCapture(e.pointerId);
      }
    }
  };

  const handleStagePointerLeave = () => {
    pointerX.set(0);
    pointerY.set(0);
  };

  const handleShopSpotlight = () => {
    addToCart({
      name: SPOTLIGHT_SNEAKER.name,
      size: SPOTLIGHT_SNEAKER.defaultSize,
      price: 4490,
    });
    setIsAddedFeedback(true);
    if (addedTimerRef.current) {
      window.clearTimeout(addedTimerRef.current);
    }
    addedTimerRef.current = window.setTimeout(() => {
      setIsAddedFeedback(false);
    }, 1800);
  };

  return (
    <section
      aria-labelledby="spotlight-360-heading"
      className="relative w-full overflow-hidden bg-[#0C0D10] text-[#F5F4F0]"
    >
      {/* Top Strip: Sleek Monochrome Infinite Marquee */}
      <div className="relative flex h-11 w-full items-center overflow-hidden border-y border-white/10 bg-[#060608]">
        <div className="animate-dreevv-marquee flex items-center">
          {[0, 1].map((trackIdx) => (
            <div
              key={trackIdx}
              aria-hidden={trackIdx === 1 ? "true" : undefined}
              className="flex shrink-0 items-center"
            >
              {SPOTLIGHT_MARQUEE_ITEMS.map((phrase, idx) => (
                <div
                  key={`${trackIdx}-${idx}`}
                  className="flex shrink-0 items-center"
                >
                  <span className="px-7 font-mono text-[11px] font-semibold tracking-[0.16em] text-[#F5F4F0]/90 uppercase">
                    {phrase}
                  </span>
                  <span
                    aria-hidden="true"
                    className="text-xs text-white/35 select-none"
                  >
                    •
                  </span>
                </div>
              ))}
            </div>
          ))}
        </div>
      </div>

      {/* Interactive Studio Stage */}
      <div className="relative mx-auto max-w-[1440px] px-5 py-20 sm:px-8 md:py-28 lg:px-12">
        {/* Subtle Studio Grid Hairlines */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 opacity-[0.05]"
          style={{
            backgroundImage:
              "linear-gradient(to right, #ffffff 1px, transparent 1px), linear-gradient(to bottom, #ffffff 1px, transparent 1px)",
            backgroundSize: "72px 72px",
            maskImage:
              "radial-gradient(circle at 50% 46%, black 20%, transparent 75%)",
            WebkitMaskImage:
              "radial-gradient(circle at 50% 46%, black 20%, transparent 75%)",
          }}
        />

        {/* Giant Low-Opacity Background Watermark Typography (Unobstructed across Stage) */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-[42%] -translate-y-1/2 overflow-hidden text-center select-none"
        >
          <span className="font-display text-[clamp(5.5rem,20vw,20rem)] leading-none font-black tracking-[-0.055em] text-white/[0.055] uppercase">
            DREEVV
          </span>
        </div>

        {/* Top Studio HUD Controls */}
        <div className="relative z-20 flex flex-wrap items-center justify-between gap-4">
          <div className="inline-flex items-center gap-2.5 rounded-full border border-white/15 bg-white/[0.06] px-4 py-2 backdrop-blur-md">
            <Rotate3d className="h-4 w-4 text-chrome" strokeWidth={1.75} />
            <span className="font-mono text-[11px] font-semibold tracking-[0.14em] text-white uppercase">
              360° DRAG TO INSPECT
            </span>
          </div>

          <div className="flex items-center gap-3">
            <span className="hidden font-mono text-xs text-white/60 sm:inline-block">
              {activeFrame.angleLabel} ·{" "}
              <strong className="text-white tabular-nums">
                {String(normalizedAngle).padStart(3, "0")}°
              </strong>
            </span>

            <button
              type="button"
              onClick={() => setIsAutoRotating((prev) => !prev)}
              aria-pressed={isAutoRotating}
              className="inline-flex h-9 items-center gap-2 rounded-full border border-white/15 bg-white/[0.06] px-4 font-mono text-[11px] font-medium tracking-[0.12em] text-white/90 uppercase backdrop-blur-md transition-colors hover:border-white/30 hover:bg-white/12 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
            >
              {isAutoRotating ? (
                <>
                  <Pause className="h-3.5 w-3.5" strokeWidth={2} />
                  <span>Pause 360°</span>
                </>
              ) : (
                <>
                  <Play className="h-3.5 w-3.5" strokeWidth={2} />
                  <span>Continuous Spin</span>
                </>
              )}
            </button>
          </div>
        </div>

        {/* Centerpiece 360° Interactive Stage */}
        <div
          ref={stageRef}
          onPointerDown={handleStagePointerDown}
          onPointerMove={handleStagePointerMove}
          onPointerUp={handleStagePointerUp}
          onPointerCancel={handleStagePointerUp}
          onPointerLeave={handleStagePointerLeave}
          style={{ perspective: "1300px" }}
          className={`relative z-10 mx-auto mt-6 flex h-[340px] max-w-5xl touch-pan-y items-center justify-center select-none sm:h-[430px] md:h-[490px] ${
            isDragging ? "cursor-grabbing" : "cursor-grab"
          }`}
        >
          {/* Studio Cyclorama Spotlight Glow */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0"
            style={{
              background:
                "radial-gradient(circle at 50% 50%, rgba(212, 197, 169, 0.17) 0%, rgba(255, 255, 255, 0.04) 34%, transparent 66%)",
            }}
          />

          {/* Architectural 360° Turntable Orbit Ring SVG */}
          <svg
            aria-hidden="true"
            viewBox="0 0 100 100"
            preserveAspectRatio="none"
            className="pointer-events-none absolute bottom-3 left-1/2 h-24 w-[86%] max-w-2xl -translate-x-1/2 opacity-45 sm:h-28"
          >
            <ellipse
              cx="50"
              cy="50"
              rx="42"
              ry="42"
              fill="none"
              stroke="rgba(255,255,255,0.22)"
              strokeWidth="0.45"
              strokeDasharray="1.5 1.5"
            />
            <circle
              cx={orbitDotX}
              cy={orbitDotY}
              r="1.35"
              fill="#D4C5A9"
            />
          </svg>

          {/* 3D Sneaker Showcase Plinth */}
          <motion.div
            style={
              prefersReducedMotion
                ? undefined
                : {
                    rotateX: tiltRotateX,
                    rotateY: tiltRotateY,
                    transformStyle: "preserve-3d",
                  }
            }
            className="relative flex h-full w-full items-center justify-center"
          >
            <div
              className="relative h-[230px] w-[300px] overflow-hidden rounded-[2rem] border border-white/12 bg-[#14161B]/90 shadow-[0_32px_90px_rgba(0,0,0,0.72)] backdrop-blur-xs transition-transform duration-200 ease-out sm:h-[300px] sm:w-[440px] md:h-[340px] md:w-[520px]"
              style={{
                transform: prefersReducedMotion
                  ? undefined
                  : `translateY(${orbitalFloatY}px) rotateY(${orbitalYaw}deg)`,
              }}
            >
              {SPOTLIGHT_SNEAKER.frames360.map((frame, idx) => {
                const isCurrent = idx === activeFrameIndex;
                return (
                  /* eslint-disable-next-line @next/next/no-img-element */
                  <img
                    key={frame.src}
                    src={frame.src}
                    alt={`${SPOTLIGHT_SNEAKER.name} — ${frame.angleLabel}`}
                    draggable={false}
                    className={`pointer-events-none absolute inset-0 h-full w-full object-cover object-center transition-opacity duration-300 ${
                      isCurrent ? "opacity-100" : "opacity-0"
                    }`}
                  />
                );
              })}

              {/* Soft studio vignette */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#0C0D10]/55 via-transparent to-[#0C0D10]/25"
              />
            </div>

            {/* Studio Floor Contact Shadow */}
            <div
              aria-hidden="true"
              style={{ transform: `scaleX(${shadowScale})` }}
              className="pointer-events-none absolute bottom-5 h-7 w-1/2 rounded-full bg-black/80 blur-xl transition-transform duration-200"
            />
          </motion.div>

          {/* 3 Floating Glassmorphic Spec Callouts (Desktop & Tablet) */}
          <div className="pointer-events-none absolute inset-0 hidden md:block">
            {SPOTLIGHT_SNEAKER.hotspots.map((hotspot) => {
              const isOpen = activeHotspotId === hotspot.id;

              return (
                <div
                  key={hotspot.id}
                  style={{
                    left: `${hotspot.xPercent}%`,
                    top: `${hotspot.yPercent}%`,
                  }}
                  className="pointer-events-auto absolute -translate-x-1/2 -translate-y-1/2"
                >
                  <button
                    type="button"
                    onMouseEnter={() => setActiveHotspotId(hotspot.id)}
                    onFocus={() => setActiveHotspotId(hotspot.id)}
                    onClick={() =>
                      setActiveHotspotId((prev) =>
                        prev === hotspot.id ? "" : hotspot.id
                      )
                    }
                    aria-expanded={isOpen}
                    aria-label={hotspot.label}
                    className="relative flex h-8 w-8 items-center justify-center rounded-full border border-white/40 bg-black/70 backdrop-blur-md transition-transform duration-200 hover:scale-110 focus-visible:outline-2 focus-visible:outline-white"
                  >
                    <span
                      aria-hidden="true"
                      className={`h-2.5 w-2.5 rounded-full transition-colors ${
                        isOpen ? "bg-chrome" : "bg-white"
                      }`}
                    />
                    <span
                      aria-hidden="true"
                      className="absolute inset-0 animate-ping rounded-full border border-white/35 opacity-40"
                    />
                  </button>

                  <AnimatePresence>
                    {isOpen && (
                      <motion.div
                        initial={{ opacity: 0, y: 6, scale: 0.96 }}
                        animate={{ opacity: 1, y: 0, scale: 1 }}
                        exit={{ opacity: 0, y: 4, scale: 0.96 }}
                        transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
                        className={`absolute top-1/2 z-30 w-60 -translate-y-1/2 rounded-xl border border-white/20 bg-[#121419]/88 p-3.5 text-left shadow-[0_16px_44px_rgba(0,0,0,0.55)] backdrop-blur-xl ${
                          hotspot.align === "left"
                            ? "right-11"
                            : "left-11"
                        }`}
                      >
                        <p className="font-sans text-xs font-bold tracking-tight text-white">
                          {hotspot.label}
                        </p>
                        <p className="mt-1 font-sans text-[11px] leading-relaxed text-white/70">
                          {hotspot.detail}
                        </p>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              );
            })}
          </div>
        </div>

        {/* Mobile Glassmorphic Spec Callout Pills */}
        <div className="relative z-10 mt-4 grid grid-cols-1 gap-2.5 sm:grid-cols-3 md:hidden">
          {SPOTLIGHT_SNEAKER.hotspots.map((hotspot) => (
            <div
              key={hotspot.id}
              className="rounded-xl border border-white/14 bg-white/[0.06] px-3.5 py-3 backdrop-blur-md"
            >
              <p className="font-sans text-xs font-bold text-white">
                {hotspot.label}
              </p>
              <p className="mt-0.5 font-sans text-[11px] leading-snug text-white/65">
                {hotspot.detail}
              </p>
            </div>
          ))}
        </div>

        {/* Angle Scrubber Slider + Quick Angle Ticks */}
        <div className="relative z-20 mx-auto mt-6 max-w-xl">
          <div className="flex items-center gap-4">
            <span className="font-mono text-[11px] text-white/45 tabular-nums">
              000°
            </span>
            <input
              type="range"
              min={0}
              max={359}
              value={normalizedAngle}
              aria-label="Scrub 360 degree sneaker angle"
              onChange={(e) => {
                setIsAutoRotating(false);
                setAngle(Number(e.target.value));
              }}
              className="h-1.5 flex-1 cursor-pointer appearance-none rounded-full bg-white/15 accent-white focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white"
            />
            <span className="font-mono text-[11px] text-white/45 tabular-nums">
              360°
            </span>
          </div>
        </div>

        {/* Bottom Action Bar */}
        <div className="relative z-20 mt-12 flex flex-col items-start justify-between gap-6 border-t border-white/12 pt-8 sm:flex-row sm:items-center">
          <div>
            <p className="font-mono text-[11px] font-medium tracking-[0.15em] text-chrome uppercase">
              {SPOTLIGHT_SNEAKER.editionLabel}
            </p>
            <div className="mt-2 flex flex-wrap items-baseline gap-x-4 gap-y-1">
              <h2
                id="spotlight-360-heading"
                className="font-display text-2xl leading-tight font-bold tracking-[-0.03em] text-white sm:text-3xl"
              >
                {SPOTLIGHT_SNEAKER.name}
              </h2>
              <span className="font-mono text-lg font-semibold text-white/90 tabular-nums sm:text-xl">
                {formatPrice(4490)}
              </span>
            </div>
          </div>

          <button
            type="button"
            onClick={handleShopSpotlight}
            className="inline-flex h-12 shrink-0 items-center justify-center gap-2 rounded-xs bg-white px-8 font-sans text-sm font-bold tracking-tight text-[#0C0D10] shadow-[0_12px_32px_rgba(0,0,0,0.4)] transition-all duration-200 hover:-translate-y-0.5 hover:bg-chalk active:translate-y-0 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white"
          >
            {isAddedFeedback ? (
              <>
                <Check className="h-4 w-4" strokeWidth={2.4} />
                <span>Added to Bag ✓</span>
              </>
            ) : (
              <span>Shop Spotlight</span>
            )}
          </button>
        </div>
      </div>
    </section>
  );
}
