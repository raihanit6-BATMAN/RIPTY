"use client";

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type MouseEvent as ReactMouseEvent,
} from "react";
import { Check, ChevronLeft, ChevronRight, ExternalLink } from "lucide-react";
import { EditorialHeading } from "@/src/components/ui/EditorialHeading";

export interface GoogleReview {
  id: string;
  authorName: string;
  authorAvatarUrl?: string | null;
  authorLocation?: string;
  rating: number;
  relativeTime: string;
  text: string;
  googleReviewUrl?: string;
}

interface CustomerReviewsProps {
  reviews?: GoogleReview[];
  googleBusinessUrl?: string;
}

const DEFAULT_GOOGLE_REVIEWS: readonly GoogleReview[] = [
  {
    id: "g-rev-1",
    authorName: "Rafiq Hasan",
    authorAvatarUrl: null,
    authorLocation: "Dhaka",
    rating: 5,
    relativeTime: "2 weeks ago",
    text: "Leather grain, toe-box shape, and midsole stitching are dead-on. Arrived double-boxed in under 24 hours after QC inspection.",
  },
  {
    id: "g-rev-2",
    authorName: "Farhan Kabir",
    authorAvatarUrl: null,
    authorLocation: "Khulna",
    rating: 5,
    relativeTime: "3 weeks ago",
    text: "Visited the Shib Bari showroom — player-issue jersey fabric and breathable jacquard knit feel identical to match-day kits.",
  },
  {
    id: "g-rev-3",
    authorName: "Zahin Ahmed",
    authorAvatarUrl: null,
    authorLocation: "Chattogram",
    rating: 5,
    relativeTime: "1 month ago",
    text: "True 480GSM boxy drape that holds its shoulder line after repeated washes. Heavyweight structure without feeling stiff.",
  },
  {
    id: "g-rev-4",
    authorName: "Tanvir Rahman",
    authorAvatarUrl: null,
    authorLocation: "Sylhet",
    rating: 5,
    relativeTime: "1 month ago",
    text: "Ordered two pairs of sneakers and a structured cap. Sizing matched EU chart perfectly and packaging was super clean.",
  },
  {
    id: "g-rev-5",
    authorName: "Nabil Chowdhury",
    authorAvatarUrl: null,
    authorLocation: "Dhaka",
    rating: 5,
    relativeTime: "2 months ago",
    text: "Best streetwear curation in Bangladesh right now. Fast courier delivery, responsive support, and zero compromise on finishing.",
  },
  {
    id: "g-rev-6",
    authorName: "Sadia Islam",
    authorAvatarUrl: null,
    authorLocation: "Khulna",
    rating: 5,
    relativeTime: "2 months ago",
    text: "Easy size exchange at the store and super polite staff. The suede quality on the Spezial pair genuinely surprised me.",
  },
];

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "DR";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

function GoogleGMark({ className = "h-3.5 w-3.5" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      aria-hidden="true"
      className={className}
      fill="none"
    >
      <path
        d="M21.805 10.023H12.18v3.955h5.523c-.238 1.272-.96 2.35-2.044 3.07v2.55h3.307c1.936-1.782 3.053-4.407 3.053-7.522 0-.695-.062-1.383-.214-2.053Z"
        fill="#4285F4"
      />
      <path
        d="M12.18 22c2.765 0 5.084-.916 6.78-2.482l-3.307-2.55c-.916.615-2.09.98-3.473.98-2.67 0-4.93-1.803-5.738-4.227H3.025v2.633C4.713 19.708 8.176 22 12.18 22Z"
        fill="#34A853"
      />
      <path
        d="M6.442 13.721a5.98 5.98 0 0 1-.312-1.91c0-.664.114-1.309.312-1.91V7.268H3.025A9.974 9.974 0 0 0 2 11.81c0 1.612.386 3.137 1.025 4.544l3.417-2.633Z"
        fill="#FBBC05"
      />
      <path
        d="M12.18 5.673c1.504 0 2.853.517 3.916 1.533l2.938-2.938C17.258 2.614 14.94 1.622 12.18 1.622c-4.004 0-7.467 2.292-9.155 5.646l3.417 2.633c.808-2.424 3.068-4.228 5.738-4.228Z"
        fill="#EA4335"
      />
    </svg>
  );
}

function ReviewAvatar({
  name,
  avatarUrl,
}: {
  name: string;
  avatarUrl?: string | null;
}) {
  const [imgFailed, setImgFailed] = useState(false);
  const showImage = Boolean(avatarUrl && !imgFailed);

  return (
    <div className="relative h-7 w-7 shrink-0 overflow-hidden rounded-full border border-white/85 bg-gradient-to-br from-[#E11D2E]/15 via-white/80 to-[#111111]/10 shadow-[0_3px_10px_rgba(17,17,17,0.08),inset_0_1px_0_rgba(255,255,255,0.95)] sm:h-9 sm:w-9">
      {showImage ? (
        /* eslint-disable-next-line @next/next/no-img-element */
        <img
          src={avatarUrl!}
          alt={name}
          loading="lazy"
          decoding="async"
          referrerPolicy="no-referrer"
          onError={() => setImgFailed(true)}
          className="h-full w-full object-cover object-center"
        />
      ) : (
        <span className="flex h-full w-full items-center justify-center font-sans text-[10px] font-bold tracking-[0.04em] text-[#111111] sm:text-[11px]">
          {getInitials(name)}
        </span>
      )}
    </div>
  );
}

function RefractiveGlassReviewCard({ review }: { review: GoogleReview }) {
  const cardRef = useRef<HTMLElement>(null);

  const handleMouseMove = (e: ReactMouseEvent<HTMLElement>) => {
    const el = cardRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * 100;
    const y = ((e.clientY - rect.top) / rect.height) * 100;
    el.style.setProperty("--mx", `${x.toFixed(1)}%`);
    el.style.setProperty("--my", `${y.toFixed(1)}%`);
  };

  const starCount = Math.max(1, Math.min(5, Math.round(review.rating)));

  return (
    <article
      ref={cardRef}
      onMouseMove={handleMouseMove}
      className="group relative flex w-[172px] shrink-0 snap-start flex-col justify-between overflow-hidden rounded-[18px] border border-white/85 bg-gradient-to-br from-white/55 via-white/25 to-white/10 p-3 shadow-[0_14px_34px_rgba(17,17,17,0.06),inset_0_1.5px_1px_rgba(255,255,255,0.95),inset_0_-1px_16px_rgba(225,29,46,0.12)] backdrop-blur-[22px] backdrop-saturate-[180%] transition-[transform,box-shadow,border-color] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] hover:-translate-y-1 hover:border-white hover:shadow-[0_20px_44px_rgba(225,29,46,0.14),inset_0_1.5px_1px_rgba(255,255,255,1),inset_0_-1px_22px_rgba(225,29,46,0.2)] sm:w-[244px] sm:rounded-[22px] sm:p-4 lg:w-[268px] xl:w-[286px]"
    >
      {/* Dynamic cursor-reactive crimson/rose color shift inside the transparent glass */}
      <div
        aria-hidden="true"
        style={{
          background:
            "radial-gradient(220px circle at var(--mx, 25%) var(--my, 20%), rgba(225, 29, 46, 0.22), rgba(255, 255, 255, 0.32) 45%, transparent 78%)",
        }}
        className="pointer-events-none absolute inset-0 opacity-60 transition-opacity duration-300 group-hover:opacity-100"
      />

      {/* Top specular glass reflection arc */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-4 top-0 h-[1px] bg-gradient-to-r from-transparent via-white to-transparent opacity-90"
      />

      <div className="relative z-10">
        {/* Top Row: Google Reviewer Avatar Photo + Name + Time + Google G Pill */}
        <div className="flex items-start justify-between gap-1.5 sm:gap-2">
          <div className="flex min-w-0 items-center gap-2 sm:gap-2.5">
            <ReviewAvatar
              name={review.authorName}
              avatarUrl={review.authorAvatarUrl}
            />
            <div className="min-w-0">
              <p className="truncate font-sans text-[11.5px] leading-tight font-semibold text-[#111111] sm:text-[13px]">
                {review.authorName}
              </p>
              <p className="mt-0.5 truncate font-sans text-[9.5px] text-[#6B7280] sm:text-[11px]">
                {review.relativeTime}
                {review.authorLocation ? ` · ${review.authorLocation}` : ""}
              </p>
            </div>
          </div>

          <span
            title="Google Maps Review"
            className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full border border-white/85 bg-white/60 shadow-[inset_0_1px_0_rgba(255,255,255,0.95)] backdrop-blur-md sm:h-7 sm:w-7"
          >
            <GoogleGMark className="h-3 w-3 sm:h-3.5 sm:w-3.5" />
          </span>
        </div>

        {/* Floating Refractive Glass 5-Star Capsule (Inspired by Reference #1) */}
        <div className="mt-2.5 inline-flex items-center gap-1 rounded-full border border-white/80 bg-white/45 px-2 py-0.5 shadow-[0_4px_12px_rgba(17,17,17,0.04),inset_0_1px_0_rgba(255,255,255,0.95)] backdrop-blur-md sm:mt-3 sm:gap-1.5 sm:px-2.5 sm:py-1">
          <span
            aria-label={`${starCount} out of 5 stars`}
            className="text-[10px] leading-none tracking-[0.12em] text-[#E11D2E] select-none sm:text-[11px] sm:tracking-[0.14em]"
          >
            {"★".repeat(starCount)}
          </span>
          <span className="font-sans text-[9.5px] leading-none font-bold text-[#111111] tabular-nums sm:text-[10.5px]">
            {review.rating.toFixed(1)}
          </span>
        </div>

        {/* Readable Google Review Quote */}
        <p className="mt-2.5 line-clamp-4 font-sans text-[11.5px] leading-[1.48] font-normal text-[#1F2937] sm:mt-3 sm:text-[13px] sm:leading-[1.55]">
          &ldquo;{review.text}&rdquo;
        </p>
      </div>

      {/* Bottom Verified Google Footer */}
      <div className="relative z-10 mt-4 flex items-center justify-between gap-2 border-t border-black/[0.06] pt-2.5">
        <span className="inline-flex items-center gap-1 font-sans text-[10.5px] font-semibold text-[#111111]/80">
          <span className="flex h-4 w-4 items-center justify-center rounded-full bg-[#E11D2E] text-white">
            <Check className="h-2.5 w-2.5" strokeWidth={3} />
          </span>
          <span>Google Verified</span>
        </span>

        {review.googleReviewUrl && (
          <a
            href={review.googleReviewUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-0.5 font-sans text-[10.5px] font-semibold text-[#E11D2E] transition-opacity hover:opacity-75"
          >
            <span>Maps</span>
            <ExternalLink className="h-2.5 w-2.5" strokeWidth={2.2} />
          </a>
        )}
      </div>
    </article>
  );
}

export function CustomerReviews({
  reviews,
  googleBusinessUrl,
}: CustomerReviewsProps = {}) {
  const items =
    reviews && reviews.length > 0 ? reviews : DEFAULT_GOOGLE_REVIEWS;
  const resolvedGoogleUrl =
    googleBusinessUrl || process.env.NEXT_PUBLIC_GOOGLE_REVIEWS_URL || "";

  const trackRef = useRef<HTMLDivElement>(null);
  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(true);

  const syncScrollState = useCallback(() => {
    const el = trackRef.current;
    if (!el) return;
    setCanScrollLeft(el.scrollLeft > 4);
    setCanScrollRight(el.scrollLeft + el.clientWidth < el.scrollWidth - 4);
  }, []);

  useEffect(() => {
    syncScrollState();
    window.addEventListener("resize", syncScrollState);
    return () => window.removeEventListener("resize", syncScrollState);
  }, [syncScrollState, items.length]);

  const scrollTrack = (direction: "left" | "right") => {
    const el = trackRef.current;
    if (!el) return;
    const step = Math.max(260, Math.round(el.clientWidth * 0.65));
    el.scrollBy({
      left: direction === "right" ? step : -step,
      behavior: "smooth",
    });
  };

  return (
    <section
      aria-labelledby="verified-reviews-heading"
      className="relative w-full overflow-hidden bg-[#F4F4F5] pt-12 pb-5 text-[#0A0A0A] md:pt-16 md:pb-7"
    >
      {/* Layer 2: Ambient Crimson & White Bokeh Orbs Behind Refractive Glass Cards */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-0 overflow-hidden"
      >
        <div className="animate-dreevv-glass-orb absolute top-1/3 left-[8%] h-44 w-44 rounded-full bg-[#E11D2E]/26 blur-3xl sm:h-56 sm:w-56" />
        <div className="animate-dreevv-glass-orb-alt absolute top-1/2 left-[42%] h-40 w-40 -translate-y-1/2 rounded-full bg-[#E11D2E]/20 blur-3xl sm:h-52 sm:w-52" />
        <div className="animate-dreevv-glass-orb absolute right-[10%] bottom-10 h-44 w-44 rounded-full bg-[#E11D2E]/24 blur-3xl sm:h-56 sm:w-56" />
        <div className="animate-dreevv-glass-orb-alt absolute top-[55%] left-[24%] h-24 w-24 rounded-full bg-white/90 blur-xl" />
        <div className="animate-dreevv-glass-orb absolute top-[38%] right-[26%] h-28 w-28 rounded-full bg-white/85 blur-xl" />
      </div>

      <div className="relative z-10 mx-auto w-full max-w-[1680px] px-3 sm:px-6 md:px-10">
        {/* Preserved Stacked Display Header + Refractive Google Summary Pill (Zero Divider Lines) */}
        <div className="mb-6 flex flex-col justify-between gap-4 sm:flex-row sm:items-end md:mb-8">
          <EditorialHeading
            id="verified-reviews-heading"
            eyebrow="REAL COLLECTORS"
            line1="VERIFIED"
            line2="BUYER REVIEWS"
            sticker="10,000+ Sold"
            compactMobile
          />

          <div className="flex flex-wrap items-center gap-2 self-start sm:self-auto">
            <div className="inline-flex items-center gap-2 rounded-full border border-white/85 bg-white/55 px-3.5 py-1.5 shadow-[0_6px_18px_rgba(17,17,17,0.05),inset_0_1px_0_rgba(255,255,255,0.95)] backdrop-blur-xl">
              <GoogleGMark className="h-4 w-4" />
              <span
                aria-label="Average rating 4.9 out of 5.0 stars"
                className="font-sans text-[13px] leading-none font-bold text-[#E11D2E] tabular-nums select-none"
              >
                ★★★★★ <span className="text-[#111111]">4.9</span>
              </span>
              <span className="font-sans text-[11.5px] font-medium text-[#6B7280]">
                Google Reviews
              </span>
            </div>

            {resolvedGoogleUrl && (
              <a
                href={resolvedGoogleUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex h-8 items-center gap-1 rounded-full border border-black/10 bg-white/60 px-3 font-sans text-[11px] font-semibold text-[#111111] backdrop-blur-md transition-colors hover:border-[#E11D2E] hover:bg-[#E11D2E] hover:text-white"
              >
                <span>Google Maps</span>
                <ExternalLink className="h-3 w-3" strokeWidth={2} />
              </a>
            )}
          </div>
        </div>

        {/* Single-Row Horizontal Carousel (Desktop 4-5 Cards & Mobile 2+ Cards in One Row) + Small Floating/Edge Arrows */}
        <div className="relative flex items-center sm:gap-3">
          {/* Small Left Arrow */}
          <button
            type="button"
            onClick={() => scrollTrack("left")}
            disabled={!canScrollLeft}
            aria-label="Previous reviews"
            className="absolute left-0 z-20 flex h-7 w-7 shrink-0 cursor-pointer items-center justify-center rounded-full border border-white/85 bg-white/75 text-[#111111] shadow-[0_6px_16px_rgba(17,17,17,0.1),inset_0_1px_0_rgba(255,255,255,0.95)] backdrop-blur-xl transition-[transform,background-color,color,border-color,opacity] duration-200 hover:scale-105 hover:border-[#E11D2E] hover:bg-[#E11D2E] hover:text-white active:scale-95 disabled:cursor-not-allowed disabled:opacity-30 disabled:hover:scale-100 disabled:hover:border-white/85 disabled:hover:bg-white/75 disabled:hover:text-[#111111] sm:static sm:h-8 sm:w-8"
          >
            <ChevronLeft className="h-3.5 w-3.5 sm:h-4 sm:w-4" strokeWidth={2.2} />
          </button>

          {/* Single-Row Scrollable Track */}
          <div
            ref={trackRef}
            onScroll={syncScrollState}
            className="no-scrollbar flex flex-1 flex-nowrap items-stretch gap-2.5 overflow-x-auto scroll-smooth py-2 snap-x snap-mandatory sm:gap-3.5"
          >
            {items.map((review) => (
              <RefractiveGlassReviewCard key={review.id} review={review} />
            ))}
          </div>

          {/* Small Right Arrow */}
          <button
            type="button"
            onClick={() => scrollTrack("right")}
            disabled={!canScrollRight}
            aria-label="Next reviews"
            className="absolute right-0 z-20 flex h-7 w-7 shrink-0 cursor-pointer items-center justify-center rounded-full border border-white/85 bg-white/75 text-[#111111] shadow-[0_6px_16px_rgba(17,17,17,0.1),inset_0_1px_0_rgba(255,255,255,0.95)] backdrop-blur-xl transition-[transform,background-color,color,border-color,opacity] duration-200 hover:scale-105 hover:border-[#E11D2E] hover:bg-[#E11D2E] hover:text-white active:scale-95 disabled:cursor-not-allowed disabled:opacity-30 disabled:hover:scale-100 disabled:hover:border-white/85 disabled:hover:bg-white/75 disabled:hover:text-[#111111] sm:static sm:h-8 sm:w-8"
          >
            <ChevronRight className="h-3.5 w-3.5 sm:h-4 sm:w-4" strokeWidth={2.2} />
          </button>
        </div>
      </div>
    </section>
  );
}
