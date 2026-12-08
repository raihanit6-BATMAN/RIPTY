"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { motion, useReducedMotion } from "framer-motion";
import { ArrowRight, Pause, Play, Volume2, VolumeX } from "lucide-react";
import { mediaConfig } from "@/src/config/media";
import { STORE_CONFIG } from "@/src/config/store";

const REVEAL_EASE: [number, number, number, number] = [0.22, 1, 0.36, 1];

export function ShowroomSection() {
  const prefersReducedMotion = useReducedMotion();
  const videoRef = useRef<HTMLVideoElement>(null);
  const [isVideoReady, setIsVideoReady] = useState(false);
  const [isPlaying, setIsPlaying] = useState(true);
  const [isMuted, setIsMuted] = useState(true);

  useEffect(() => {
    const videoEl = videoRef.current;
    if (videoEl && videoEl.readyState >= 2) {
      const rafId = window.requestAnimationFrame(() => {
        setIsVideoReady(true);
      });
      return () => window.cancelAnimationFrame(rafId);
    }
  }, []);

  const togglePlayPause = () => {
    const videoEl = videoRef.current;
    if (!videoEl || !isVideoReady) return;

    if (videoEl.paused) {
      void videoEl.play();
      setIsPlaying(true);
    } else {
      videoEl.pause();
      setIsPlaying(false);
    }
  };

  const toggleMute = () => {
    const videoEl = videoRef.current;
    if (!videoEl) return;
    videoEl.muted = !isMuted;
    setIsMuted(!isMuted);
  };

  const popReveal = (delay: number) =>
    prefersReducedMotion
      ? {}
      : {
          initial: { opacity: 0, y: 32, scale: 0.98 },
          whileInView: { opacity: 1, y: 0, scale: 1 },
          viewport: { once: true, amount: 0.2 },
          transition: { duration: 0.6, delay, ease: REVEAL_EASE },
        };

  const showroomDetails = [
    {
      label: "Showroom Hours",
      value: STORE_CONFIG.business.hours,
    },
    {
      label: "3-Point QC Standard",
      value: "Stitching, Silhouette & Fabric Verification Before Dispatch",
    },
    {
      label: "Direct Visit",
      value: STORE_CONFIG.business.address,
    },
  ] as const;

  return (
    <section
      aria-labelledby="showroom-heading"
      className="w-full overflow-x-clip border-t border-neutral-200 bg-[#FFFFFF] py-16 text-[#0A0A0A] md:py-24"
    >
      <div className="mx-auto w-full max-w-[1680px] px-4 md:px-8">
        <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-12 lg:gap-14">
          {/* Left (50% — 6 Cols): Full-Bleed Rounded-2xl Showroom Video Player + Clean Fallback Poster */}
          <motion.div {...popReveal(0)} className="lg:col-span-6">
            <div className="relative aspect-[16/11] w-full overflow-hidden rounded-2xl border border-neutral-200 bg-[#0A0A0A]">
              {/* Graceful Editorial Showroom Fallback Poster */}
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={mediaConfig.showroomFallbackImage}
                alt="Dreevv flagship showroom interior"
                loading="lazy"
                decoding="async"
                className={`h-full w-full object-cover object-center brightness-85 contrast-105 transition-opacity duration-500 ${
                  isVideoReady ? "opacity-0" : "opacity-100"
                }`}
              />

              {/* Easy-Swap Showroom Video (/videos/showroom.mp4) */}
              <video
                ref={videoRef}
                src={mediaConfig.showroomVideo}
                autoPlay
                loop
                muted={isMuted}
                playsInline
                preload="metadata"
                onLoadedData={() => setIsVideoReady(true)}
                onCanPlay={() => setIsVideoReady(true)}
                onError={() => setIsVideoReady(false)}
                className={`absolute inset-0 h-full w-full object-cover object-center transition-opacity duration-500 ${
                  isVideoReady ? "opacity-100" : "opacity-0"
                }`}
              />

              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-0 bottom-0 h-28 bg-gradient-to-t from-black/70 to-transparent"
              />

              {/* Top-Left Subtle DREEVV STUDIO Tag */}
              <span className="absolute top-4 left-4 z-10 rounded-full border border-white/25 bg-black/55 px-3.5 py-1.5 font-mono text-[10px] font-semibold tracking-[0.16em] text-white uppercase backdrop-blur-md">
                DREEVV STUDIO
              </span>

              {/* Bottom-Right Play/Mute Controls when video is ready */}
              {isVideoReady && (
                <div className="absolute right-4 bottom-4 z-10 flex items-center gap-2">
                  <button
                    type="button"
                    onClick={togglePlayPause}
                    aria-label={
                      isPlaying ? "Pause showroom video" : "Play showroom video"
                    }
                    className="flex h-9 w-9 items-center justify-center rounded-full border border-white/25 bg-black/55 text-white backdrop-blur-md transition-colors hover:bg-black/80 active:scale-95"
                  >
                    {isPlaying ? (
                      <Pause className="h-3.5 w-3.5" strokeWidth={2} />
                    ) : (
                      <Play className="h-3.5 w-3.5" strokeWidth={2} />
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={toggleMute}
                    aria-label={
                      isMuted ? "Unmute showroom video" : "Mute showroom video"
                    }
                    className="flex h-9 w-9 items-center justify-center rounded-full border border-white/25 bg-black/55 text-white backdrop-blur-md transition-colors hover:bg-black/80 active:scale-95"
                  >
                    {isMuted ? (
                      <VolumeX className="h-3.5 w-3.5" strokeWidth={2} />
                    ) : (
                      <Volume2 className="h-3.5 w-3.5" strokeWidth={2} />
                    )}
                  </button>
                </div>
              )}
            </div>
          </motion.div>

          {/* Right (50% — 6 Cols): Editorial Copy + Structured Hairline Rows + Sharp Pill CTA */}
          <motion.div
            {...popReveal(0.1)}
            className="flex flex-col items-start lg:col-span-6"
          >
            <p className="font-mono text-[11px] font-semibold tracking-[0.16em] text-[#E11D2E] uppercase">
              WHAT WE STAND FOR
            </p>

            <h2
              id="showroom-heading"
              className="mt-2.5 font-display text-3xl leading-[1.02] font-black tracking-[-0.03em] text-[#0A0A0A] uppercase md:text-4xl lg:text-[2.75rem]"
            >
              EXPERIENCE DREEVV IN PERSON
            </h2>

            <p className="mt-4 max-w-[52ch] font-sans text-sm leading-relaxed text-neutral-600 sm:text-base">
              Built for collectors and daily wearers alike. Visit our studio or
              shop online for master-grade 1:1 sneakers, 480GSM heavyweight
              garments, player-issue football jerseys, and structured headwear.
            </p>

            {/* Structured Hairline Rows */}
            <dl className="mt-8 w-full border-t border-neutral-200">
              {showroomDetails.map((row) => (
                <div
                  key={row.label}
                  className="flex flex-col justify-between gap-1 border-b border-neutral-200 py-4 sm:flex-row sm:items-baseline sm:gap-6"
                >
                  <dt className="shrink-0 font-mono text-[11px] font-semibold tracking-[0.12em] text-neutral-500 uppercase">
                    {row.label}
                  </dt>
                  <dd className="font-sans text-sm font-semibold text-[#0A0A0A] sm:text-right">
                    {row.value}
                  </dd>
                </div>
              ))}
            </dl>

            <div className="mt-8">
              <Link
                href="/shop"
                className="inline-flex items-center gap-2.5 rounded-full bg-[#0A0A0A] px-7 py-3.5 font-sans text-xs font-bold tracking-[0.08em] text-[#FFFFFF] uppercase transition-[background-color,transform] duration-200 hover:bg-[#E11D2E] active:scale-[0.97] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0A0A0A]"
              >
                <span>EXPLORE COLLECTION</span>
                <ArrowRight className="h-4 w-4" strokeWidth={2} />
              </Link>
            </div>
          </motion.div>
        </div>
      </div>
    </section>
  );
}
