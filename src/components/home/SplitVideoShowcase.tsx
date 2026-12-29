"use client";

import { useEffect, useRef, useState } from "react";
import {
  motion,
  useReducedMotion,
  useScroll,
  useSpring,
  useTransform,
  type MotionValue,
} from "framer-motion";
import { mediaConfig } from "@/src/config/media";

const FALLBACK_LEFT_PHOTO =
  "https://images.unsplash.com/photo-1552346154-21d32810aba3?auto=format&fit=crop&w=1000&q=85";
const FALLBACK_RIGHT_PHOTO =
  "https://images.unsplash.com/photo-1515886657613-9f3515b0c78f?auto=format&fit=crop&w=1000&q=85";

const DOWNWARD_HOLD_THRESHOLD_PX = 300;

const SHOWCASE_LINES: readonly (readonly {
  text: string;
  inlineAccent?: boolean;
  sticker?: { label: string; positionClass: string; toneClass: string };
}[])[] = [
  [{ text: "ORDINARY" }, { text: "STORES" }],
  [
    { text: "SELL" },
    {
      text: "TRENDS.",
      sticker: {
        label: "never generic",
        positionClass: "-top-3 -right-3 sm:-right-10 -rotate-6",
        toneClass: "bg-[#E11D2E] text-white",
      },
    },
  ],
  [
    { text: "DREEVV", inlineAccent: true },
    { text: "CURATES", inlineAccent: true },
  ],
  [
    {
      text: "PURE",
      sticker: {
        label: "1:1 verified",
        positionClass: "-bottom-3 left-0 sm:-left-8 -rotate-4",
        toneClass: "bg-[#0A0A0A] text-white",
      },
    },
    { text: "STREETWEAR." },
  ],
];

const TOTAL_SHOWCASE_WORDS = SHOWCASE_LINES.reduce(
  (sum, line) => sum + line.length,
  0
);

function ShowcaseWaveWord({
  text,
  wordIndex,
  progress,
  inlineAccent = false,
  sticker,
}: {
  text: string;
  wordIndex: number;
  progress: MotionValue<number>;
  inlineAccent?: boolean;
  sticker?: { label: string; positionClass: string; toneClass: string };
}) {
  // Deliberate, clearly visible 4-stop color wave once Stage 1 is centered in view (0.12 -> 0.46):
  // faint blush-red -> sustained vibrant DREEVV Crimson Red (#E11D2E) band -> sharp Ink Black (#0A0A0A)
  const rangeStart = 0.12;
  const rangeEnd = 0.46;
  const step = (rangeEnd - rangeStart) / TOTAL_SHOWCASE_WORDS;

  const start = rangeStart + wordIndex * step * 0.8;
  const peakIn = start + step * 0.45;
  const peakOut = start + step * 1.2;
  const end = start + step * 1.85;

  const color = useTransform(
    progress,
    [start, peakIn, peakOut, end],
    ["rgba(225, 29, 46, 0.24)", "#E11D2E", "#E11D2E", "#0A0A0A"]
  );

  const stickerScale = useTransform(progress, [start, peakIn], [0.65, 1]);
  const stickerOpacity = useTransform(progress, [start, peakIn], [0, 1]);

  return (
    <span className="relative inline-block">
      <motion.span
        style={{ color }}
        className={`inline-block ${inlineAccent ? "font-inline" : "font-display"}`}
      >
        {text}
      </motion.span>
      {sticker && (
        <motion.span
          aria-hidden="true"
          style={{ scale: stickerScale, opacity: stickerOpacity }}
          className={`pointer-events-none absolute rounded-full px-3 py-1 font-sans text-[11px] leading-none font-bold tracking-normal whitespace-nowrap normal-case shadow-md sm:text-xs ${sticker.positionClass} ${sticker.toneClass}`}
        >
          {sticker.label}
        </motion.span>
      )}
    </span>
  );
}

export interface LiveShowcaseMedia {
  mediaType?: "video" | "image";
  videoUrl?: string;
  altVideoUrl?: string;
  imageUrl?: string;
  leftImage?: string;
  rightImage?: string;
}

export function SplitVideoShowcase({
  liveShowcase,
}: {
  liveShowcase?: LiveShowcaseMedia;
}) {
  const containerRef = useRef<HTMLDivElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const prefersReducedMotion = useReducedMotion();

  const accumulatedDownDeltaRef = useRef(0);
  const holdCompletedRef = useRef(false);
  const lastTouchYRef = useRef<number | null>(null);

  const [isMobile, setIsMobile] = useState(false);
  const [leftSrc, setLeftSrc] = useState<string>(
    liveShowcase?.leftImage || mediaConfig.showcaseLeftImage
  );
  const [rightSrc, setRightSrc] = useState<string>(
    liveShowcase?.rightImage || mediaConfig.showcaseRightImage
  );

  // Hydration-safe responsive breakpoint tracking for Stage 3 video width (52vw desktop / 82vw mobile)
  useEffect(() => {
    const mq = window.matchMedia("(max-width: 767px)");
    const syncViewport = () => setIsMobile(mq.matches);
    syncViewport();

    mq.addEventListener("change", syncViewport);
    return () => mq.removeEventListener("change", syncViewport);
  }, []);

  const primaryVideoSrc =
    liveShowcase?.videoUrl?.trim() ||
    (isMobile
      ? mediaConfig.showcaseMobileVideo
      : mediaConfig.showcaseVideo);
  const [videoSrc, setVideoSrc] = useState<string>(primaryVideoSrc);
  const [shouldLoadVideo, setShouldLoadVideo] = useState(false);
  const prevVideoSrcRef = useRef<string>(primaryVideoSrc);
  const failedVideoSrcsRef = useRef<Set<string>>(new Set());

  // Sync lightweight mobile vs desktop real Khulna showroom clip when no custom Admin video is set
  useEffect(() => {
    if (liveShowcase?.videoUrl?.trim()) return;
    const preferred = isMobile
      ? mediaConfig.showcaseMobileVideo
      : mediaConfig.showcaseVideo;
    setVideoSrc((prev) => (prev === preferred ? prev : preferred));
  }, [isMobile, liveShowcase?.videoUrl]);

  // Lazy-attach showcase video (saves 8.5 MB on initial Homepage open) once user scrolls within 480px
  useEffect(() => {
    const hostEl = containerRef.current;
    if (!hostEl || shouldLoadVideo) return;

    const preloadObserver = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          setShouldLoadVideo(true);
          preloadObserver.disconnect();
        }
      },
      { rootMargin: "480px 0px" }
    );
    preloadObserver.observe(hostEl);

    return () => preloadObserver.disconnect();
  }, [shouldLoadVideo]);

  // Raw scroll progress starting immediately when section enters bottom of viewport ("start end")
  const { scrollYProgress } = useScroll({
    target: containerRef,
    offset: ["start end", "end end"],
  });

  const smoothProgress = useSpring(scrollYProgress, {
    stiffness: 110,
    damping: 26,
    mass: 0.25,
  });

  // Enforce muted autoplay once lazy-attached, and auto-pause offscreen to keep 60fps scroll performance
  useEffect(() => {
    if (!shouldLoadVideo) return;
    const videoEl = videoRef.current;
    if (!videoEl) return;

    let isVisible = true;
    const ensurePlay = () => {
      if (!isVisible || !videoEl.paused) return;
      videoEl.muted = true;
      videoEl.defaultMuted = true;
      videoEl.setAttribute("muted", "");
      videoEl.playsInline = true;
      videoEl.setAttribute("playsinline", "");
      const playPromise = videoEl.play();
      if (playPromise && typeof playPromise.catch === "function") {
        playPromise.catch(() => {});
      }
    };

    if (prevVideoSrcRef.current !== videoSrc) {
      prevVideoSrcRef.current = videoSrc;
      videoEl.load();
    }

    ensurePlay();

    const handleVisibility = () => {
      if (document.hidden) {
        if (!videoEl.paused) videoEl.pause();
      } else {
        ensurePlay();
      }
    };

    videoEl.addEventListener("canplay", ensurePlay);
    videoEl.addEventListener("loadeddata", ensurePlay);
    document.addEventListener("visibilitychange", handleVisibility);

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          isVisible = entry.isIntersecting;
          if (entry.isIntersecting) {
            ensurePlay();
          } else if (!videoEl.paused) {
            videoEl.pause();
          }
        }
      },
      { rootMargin: "160px 0px", threshold: 0.01 }
    );
    observer.observe(containerRef.current ?? videoEl);

    const unsubscribeScrollPlay = scrollYProgress.on("change", (progress) => {
      if (progress >= 0.25 && isVisible && videoEl.paused) {
        ensurePlay();
      }
    });

    return () => {
      videoEl.removeEventListener("canplay", ensurePlay);
      videoEl.removeEventListener("loadeddata", ensurePlay);
      document.removeEventListener("visibilitychange", handleVisibility);
      observer.disconnect();
      unsubscribeScrollPlay();
    };
  }, [shouldLoadVideo, videoSrc, scrollYProgress]);

  // One-way downward-only fullscreen scroll lock (~2-3 scrolls going DOWN, 100% instant & smooth going UP)
  useEffect(() => {
    if (prefersReducedMotion) return;

    // Compute exact synchronous progress matching offset: ["start end", "end end"]
    const getLiveProgress = () => {
      const el = containerRef.current;
      if (!el) return scrollYProgress.get();
      const rect = el.getBoundingClientRect();
      const totalDistance = rect.height;
      if (totalDistance <= 0) return 0;
      const traveled = window.innerHeight - rect.top;
      return Math.max(0, Math.min(1, traveled / totalDistance));
    };

    const unsubscribeProgress = scrollYProgress.on("change", (progress) => {
      if (progress < 0.65) {
        holdCompletedRef.current = false;
        accumulatedDownDeltaRef.current = 0;
      }
    });

    const handleWheel = (e: WheelEvent) => {
      // NEVER intercept upward scroll
      if (e.deltaY <= 0) return;

      const progress = getLiveProgress();
      if (
        progress >= 0.87 &&
        progress <= 0.995 &&
        !holdCompletedRef.current
      ) {
        e.preventDefault();
        e.stopPropagation();

        const normalizedDelta =
          e.deltaMode === 1 ? e.deltaY * 16 : e.deltaY;
        accumulatedDownDeltaRef.current += Math.min(
          Math.abs(normalizedDelta),
          150
        );

        if (accumulatedDownDeltaRef.current >= DOWNWARD_HOLD_THRESHOLD_PX) {
          holdCompletedRef.current = true;
        }
      }
    };

    const handleTouchStart = (e: TouchEvent) => {
      lastTouchYRef.current = e.touches[0]?.clientY ?? null;
    };

    const handleTouchMove = (e: TouchEvent) => {
      const currentY = e.touches[0]?.clientY;
      if (lastTouchYRef.current === null || currentY === undefined) return;

      const delta = lastTouchYRef.current - currentY;
      lastTouchYRef.current = currentY;

      // delta <= 0 means finger moving down (scrolling UP): NEVER intercept
      if (delta <= 0) return;

      const progress = getLiveProgress();
      if (
        progress >= 0.87 &&
        progress <= 0.995 &&
        !holdCompletedRef.current
      ) {
        e.preventDefault();
        e.stopPropagation();

        accumulatedDownDeltaRef.current += delta;
        if (accumulatedDownDeltaRef.current >= DOWNWARD_HOLD_THRESHOLD_PX) {
          holdCompletedRef.current = true;
        }
      }
    };

    const handleTouchEnd = () => {
      lastTouchYRef.current = null;
    };

    window.addEventListener("wheel", handleWheel, {
      passive: false,
      capture: true,
    });
    window.addEventListener("touchstart", handleTouchStart, {
      passive: true,
      capture: true,
    });
    window.addEventListener("touchmove", handleTouchMove, {
      passive: false,
      capture: true,
    });
    window.addEventListener("touchend", handleTouchEnd, {
      passive: true,
      capture: true,
    });

    return () => {
      unsubscribeProgress();
      window.removeEventListener("wheel", handleWheel, { capture: true });
      window.removeEventListener("touchstart", handleTouchStart, {
        capture: true,
      });
      window.removeEventListener("touchmove", handleTouchMove, {
        capture: true,
      });
      window.removeEventListener("touchend", handleTouchEnd, { capture: true });
    };
  }, [prefersReducedMotion, scrollYProgress]);

  // Balanced h-[305dvh] scroll choreography:
  // Fullscreen expansion finishes cleanly by 0.85; "UNFORGETTABLE" hits full visibility by 0.88.

  // STAGE 1: Centered "WHY DREEVV?" scroll-synced 3-stage color wave (0.04 -> 0.36) & fade-out (0.46 -> 0.58)
  const eyebrowOpacity = useTransform(smoothProgress, [0.03, 0.14], [0, 1]);
  const statementOpacity = useTransform(smoothProgress, [0.46, 0.58], [1, 0]);
  const statementScale = useTransform(smoothProgress, [0.46, 0.58], [1, 0.95]);

  // STAGE 2A: Right tilted photo rises (0.20 -> 0.50), then drifts/fades out (0.62 -> 0.76)
  const rightY = useTransform(smoothProgress, [0.2, 0.5], ["110vh", "-6vh"]);
  const rightRotate = useTransform(smoothProgress, [0.2, 0.5], [2, 11]);
  const rightX = useTransform(smoothProgress, [0.62, 0.76], ["0%", "15%"]);
  const rightOpacity = useTransform(smoothProgress, [0.62, 0.76], [1, 0]);

  // STAGE 2B: Left tilted photo rises staggered (0.24 -> 0.54), then drifts/fades out (0.62 -> 0.76)
  const leftY = useTransform(smoothProgress, [0.24, 0.54], ["115vh", "4vh"]);
  const leftRotate = useTransform(smoothProgress, [0.24, 0.54], [-2, -12]);
  const leftX = useTransform(smoothProgress, [0.62, 0.76], ["0%", "-15%"]);
  const leftOpacity = useTransform(smoothProgress, [0.62, 0.76], [1, 0]);

  // STAGE 3 & 4: Video rises to dead center (0.38 -> 0.58), then zooms full-screen cleanly by 0.85
  const videoY = useTransform(smoothProgress, [0.38, 0.58], ["105vh", "0vh"]);
  const desktopVideoWidth = useTransform(
    smoothProgress,
    [0.64, 0.85],
    ["52%", "100%"]
  );
  const mobileVideoWidth = useTransform(
    smoothProgress,
    [0.64, 0.85],
    ["82%", "100%"]
  );
  const videoHeight = useTransform(
    smoothProgress,
    [0.64, 0.85],
    ["52dvh", "100dvh"]
  );
  const videoBorderRadius = useTransform(
    smoothProgress,
    [0.64, 0.85],
    ["16px", "0px"]
  );

  // Full-Screen Negative-Transparent Overlay reaches full visibility cleanly by 0.88
  const overlayOpacity = useTransform(smoothProgress, [0.78, 0.88], [0, 1]);
  const overlayY = useTransform(smoothProgress, [0.78, 0.88], [22, 0]);

  const unforgettableLabel = (
    <>
      UNFORGET
      <span className="ml-[0.05em] inline-block">T</span>
      ABLE
    </>
  );

  if (prefersReducedMotion) {
    return (
      <section
        ref={containerRef}
        aria-label="Why DREEVV showcase"
        className="relative z-10 w-full bg-[#F4F4F5] pt-0 text-[#111111]"
      >
        <div className="mx-auto flex max-w-4xl flex-col items-center px-6 py-20 text-center">
          <p className="mb-3 inline-flex items-center gap-2 rounded-full border border-[#E11D2E]/25 bg-[#FFF5F6] px-3.5 py-1 font-mono text-xs font-bold tracking-[0.22em] text-[#E11D2E] uppercase">
            WHY DREEVV?
          </p>
          <h2 className="font-display text-5xl leading-[0.9] font-black tracking-[-0.01em] uppercase sm:text-7xl md:text-8xl">
            <span className="block text-[#0A0A0A]">ORDINARY STORES</span>
            <span className="block text-[#0A0A0A]">SELL TRENDS.</span>
            <span className="block text-[#E11D2E]">DREEVV CURATES</span>
            <span className="block text-[#E11D2E]">PURE STREETWEAR.</span>
          </h2>
        </div>

        <div className="relative h-[85dvh] w-full overflow-hidden bg-[#0A0A0A]">
          <video
            ref={videoRef}
            src={videoSrc}
            autoPlay
            loop
            muted
            playsInline
            preload="auto"
            className="block h-full w-full object-cover"
          />
          <div className="absolute inset-0 flex flex-col items-center justify-center px-6 text-center">
            <span className="font-mono text-xs font-semibold tracking-[0.26em] text-white/90 uppercase drop-shadow-[0_1px_6px_rgba(0,0,0,0.45)]">
              THE EXCLUSIVE CHOICE
            </span>
            <h2 className="mt-3 font-display text-4xl leading-none font-black tracking-[0.07em] text-white/85 uppercase mix-blend-difference [-webkit-text-stroke:1px_rgba(255,255,255,0.35)] sm:text-6xl md:text-7xl">
              {unforgettableLabel}
            </h2>
            <p className="mt-4 font-sans text-sm font-medium text-white/90 drop-shadow-[0_1px_6px_rgba(0,0,0,0.45)] sm:text-base">
              Everyday Streetwear &amp; Rotation — DREEVV
            </p>
          </div>
        </div>
      </section>
    );
  }

  return (
    <section
      ref={containerRef}
      aria-label="Why DREEVV editorial scroll showcase"
      className="relative z-10 mt-0 h-[305dvh] w-full bg-[#F4F4F5] pt-0"
    >
      <div className="sticky top-0 flex h-[100dvh] w-full items-center justify-center overflow-hidden bg-[#F4F4F5]">
        {/* STAGE 1 (z-0): Scroll-Synced Word-by-Word 3-Stage Color Wave (Blush -> Crimson Red -> Ink Black) */}
        <motion.div
          style={{
            opacity: statementOpacity,
            scale: statementScale,
          }}
          className="relative z-0 mx-auto flex w-full max-w-5xl flex-col items-center px-4 text-center will-change-transform sm:px-6"
        >
          <motion.p
            style={{ opacity: eyebrowOpacity }}
            className="mb-4 inline-flex items-center rounded-full border border-[#E11D2E]/25 bg-[#FFF5F6] px-4 py-1 font-mono text-[11px] font-bold tracking-[0.24em] text-[#E11D2E] uppercase"
          >
            <span>WHY DREEVV?</span>
          </motion.p>

          <h2 className="relative font-display text-center text-[clamp(2.75rem,9.6vw,6.8rem)] leading-[0.88] font-black tracking-[-0.01em] uppercase select-none">
            {(() => {
              let runningIdx = 0;
              return SHOWCASE_LINES.map((line, lineIdx) => (
                <span
                  key={lineIdx}
                  className="flex flex-wrap items-center justify-center gap-x-[0.22em]"
                >
                  {line.map((wordObj) => {
                    const currentIdx = runningIdx++;
                    return (
                      <ShowcaseWaveWord
                        key={`${lineIdx}-${wordObj.text}`}
                        text={wordObj.text}
                        wordIndex={currentIdx}
                        progress={smoothProgress}
                        inlineAccent={wordObj.inlineAccent}
                        sticker={wordObj.sticker}
                      />
                    );
                  })}
                </span>
              ));
            })()}
          </h2>
        </motion.div>

        {/* STAGE 2 (z-10): Two Tilted Editorial Photos Rising From the Bottom */}
        {/* Right Photo (clockwise tilt) */}
        <motion.div
          style={{
            y: rightY,
            x: rightX,
            rotate: rightRotate,
            opacity: rightOpacity,
          }}
          className="pointer-events-none absolute right-[5%] z-10 aspect-[4/3] w-[38vw] max-w-[440px] overflow-hidden rounded-xl bg-[#F4F4F4] shadow-2xl will-change-transform sm:w-[32vw] md:right-[8%]"
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={rightSrc}
            alt="DREEVV streetwear garments showcase"
            loading="lazy"
            decoding="async"
            onError={() => setRightSrc(FALLBACK_RIGHT_PHOTO)}
            className="lazyload h-full w-full object-cover object-center"
          />
        </motion.div>

        {/* Left Photo (counter-clockwise tilt, staggered slightly after right photo) */}
        <motion.div
          style={{
            y: leftY,
            x: leftX,
            rotate: leftRotate,
            opacity: leftOpacity,
          }}
          className="pointer-events-none absolute left-[5%] z-10 aspect-[4/3] w-[38vw] max-w-[440px] overflow-hidden rounded-xl bg-[#F4F4F4] shadow-2xl will-change-transform sm:w-[32vw] md:left-[8%]"
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={leftSrc}
            alt="DREEVV curated sneakers showcase"
            loading="lazy"
            decoding="async"
            onError={() => setLeftSrc(FALLBACK_LEFT_PHOTO)}
            className="lazyload h-full w-full object-cover object-center"
          />
        </motion.div>

        {/* STAGE 3 & 4 (z-20): Video Rises to Dead Center, Zooms Full-Screen by 0.85 */}
        <div className="pointer-events-none absolute inset-0 z-20 flex items-center justify-center">
          <motion.div
            style={{
              y: videoY,
              width: isMobile ? mobileVideoWidth : desktopVideoWidth,
              height: videoHeight,
              borderRadius: videoBorderRadius,
            }}
            className="relative overflow-hidden bg-[#0A0A0A] shadow-[0_28px_80px_rgba(0,0,0,0.28)] will-change-transform"
          >
            {/* Full-Bleed Looping Video OR Photo (Controlled from Admin Online Store) */}
            {liveShowcase?.mediaType === "image" && liveShowcase?.imageUrl ? (
              /* eslint-disable-next-line @next/next/no-img-element */
              <img
                src={liveShowcase.imageUrl}
                alt="DREEVV Showcase"
                className="block h-full w-full object-cover"
              />
            ) : (
              <video
                ref={videoRef}
                src={shouldLoadVideo ? videoSrc : undefined}
                poster={mediaConfig.showcasePoster}
                autoPlay={shouldLoadVideo}
                loop
                muted
                playsInline
                preload={shouldLoadVideo ? "auto" : "none"}
                onError={() => {
                  failedVideoSrcsRef.current.add(videoSrc);
                  const alt = liveShowcase?.altVideoUrl?.trim();
                  const candidates = [
                    alt,
                    mediaConfig.showcaseVideo,
                    "/videos/showcase.mp4",
                  ].filter((src): src is string => Boolean(src));
                  const next = candidates.find(
                    (src) => !failedVideoSrcsRef.current.has(src)
                  );
                  if (next) {
                    setVideoSrc(next);
                  }
                }}
                className="block h-full w-full object-cover"
              />
            )}

            {/* Negative-Transparent Overlay (No opacity/transform/scrim wrapper isolating mix-blend-difference from <video>) */}
            <div className="absolute inset-0 flex flex-col items-center justify-center px-6 text-center">
              <motion.span
                style={{ opacity: overlayOpacity, y: overlayY }}
                className="font-mono text-[11px] font-semibold tracking-[0.28em] text-white/90 uppercase drop-shadow-[0_1px_6px_rgba(0,0,0,0.45)] sm:text-xs"
              >
                THE EXCLUSIVE CHOICE
              </motion.span>

              <motion.h2
                style={{ opacity: overlayOpacity, y: overlayY }}
                className="mt-3 font-display text-[clamp(1.85rem,8.4vw,3.35rem)] leading-none font-black tracking-[0.07em] text-white/85 uppercase mix-blend-difference [-webkit-text-stroke:1px_rgba(255,255,255,0.35)] sm:text-6xl md:text-7xl lg:text-8xl"
              >
                {unforgettableLabel}
              </motion.h2>

              <motion.p
                style={{ opacity: overlayOpacity, y: overlayY }}
                className="mt-4 font-sans text-sm font-medium text-white/90 drop-shadow-[0_1px_6px_rgba(0,0,0,0.45)] sm:text-base"
              >
                Everyday Streetwear &amp; Rotation — DREEVV
              </motion.p>
            </div>
          </motion.div>
        </div>
      </div>
    </section>
  );
}
