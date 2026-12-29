"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import Link from "next/link";
import {
  motion,
  useMotionValue,
  useReducedMotion,
  useSpring,
  useTransform,
  type MotionValue,
} from "framer-motion";
import { ArrowUpRight, Check, Mail, Phone } from "lucide-react";
import { STORE_CONFIG } from "@/src/config/store";
import { EditorialHeading } from "@/src/components/ui/EditorialHeading";

const SHOP_LINKS = [
  { label: "Shop All", href: "/shop" },
  { label: "Sneakers", href: "/shop/sneakers" },
  { label: "Women's Heels", href: "/shop/heels" },
  { label: "Slides & Clogs", href: "/shop/slides" },
  { label: "Boots", href: "/shop/boots" },
  { label: "Bags", href: "/shop/bags" },
  { label: "Riding Gear", href: "/shop/riding-gear" },
] as const;

const CUSTOMER_SERVICE_LINKS = [
  { label: "Order Tracking", href: "/shop" },
  { label: "Size Guide", href: "/shop/sneakers" },
  { label: "Shipping & Delivery", href: "/shop" },
  { label: "Easy Returns & Exchange", href: "/shop" },
] as const;

const BRAND_LINKS = [
  { label: "Try the Look", href: "/#shop-the-fit" },
  { label: "Khulna Showroom", href: "/shop" },
  { label: "Verified Reviews", href: "/#verified-reviews-heading" },
  { label: "Call Showroom", href: "tel:01410673090" },
] as const;

/**
 * Pixel-accurate letter slices of `/images/dreevv-logo-white.png` (862x95:
 * D 0..121, R 161..282, E1 324..423, E2 466..565, V1 593..715, V2 738..860)
 * staggered slightly left-to-right for the Two26-style bottom-up scroll reveal.
 */
const FOOTER_WORDMARK_SLICES = [
  { id: "D", clipPath: "inset(-10% 83.64% -10% 0%)", range: [0.02, 0.76] as [number, number] },
  { id: "R", clipPath: "inset(-10% 64.85% -10% 16.36%)", range: [0.07, 0.81] as [number, number] },
  { id: "E1", clipPath: "inset(-10% 48.49% -10% 35.15%)", range: [0.12, 0.85] as [number, number] },
  { id: "E2", clipPath: "inset(-10% 32.83% -10% 51.51%)", range: [0.17, 0.89] as [number, number] },
  { id: "V1", clipPath: "inset(-10% 15.78% -10% 67.17%)", range: [0.22, 0.94] as [number, number] },
  { id: "V2", clipPath: "inset(-10% 0% -10% 84.22%)", range: [0.27, 0.99] as [number, number] },
] as const;

function RisingWordmarkGlyph({
  clipPath,
  range,
  progress,
  prefersReducedMotion,
}: {
  clipPath: string;
  range: [number, number];
  progress: MotionValue<number>;
  prefersReducedMotion: boolean | null;
}) {
  const y = useTransform(progress, range, ["112%", "5%"]);

  return (
    <motion.span
      aria-hidden="true"
      style={{
        clipPath,
        y: prefersReducedMotion ? "5%" : y,
      }}
      className="pointer-events-none absolute inset-0 block will-change-transform"
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src="/images/dreevv-logo-white.png"
        alt=""
        loading="lazy"
        decoding="async"
        draggable={false}
        className="block h-full w-full object-fill select-none"
      />
    </motion.span>
  );
}

export function Footer() {
  const { business } = STORE_CONFIG;
  const [email, setEmail] = useState("");
  const [subscribed, setSubscribed] = useState(false);

  const footerRef = useRef<HTMLElement>(null);
  const wordmarkStageRef = useRef<HTMLDivElement>(null);
  const prefersReducedMotion = useReducedMotion();

  const rawBottomProgress = useMotionValue(0);
  const smoothBottomProgress = useSpring(rawBottomProgress, {
    stiffness: 130,
    damping: 26,
    mass: 0.26,
  });

  useEffect(() => {
    if (prefersReducedMotion) {
      rawBottomProgress.set(1);
      return;
    }

    let rafId = 0;

    const updateFooterProgress = () => {
      rafId = 0;
      const stageEl = wordmarkStageRef.current;
      const footerEl = footerRef.current;
      if (!stageEl || !footerEl) return;

      const vh = window.innerHeight;
      const scrollY = window.scrollY;
      const maxScroll = Math.max(0, document.documentElement.scrollHeight - vh);

      if (maxScroll <= 8) {
        rawBottomProgress.set(1);
        return;
      }

      const stageRect = stageEl.getBoundingClientRect();
      const stageDocTop = stageRect.top + scrollY;

      // Start rising right as the lower footer / wordmark stage enters the viewport,
      // and lock cleanly at 1.0 right at document bottom (last ~260-320px of scroll travel).
      const travelWindow = Math.min(310, Math.max(180, vh * 0.34));
      const startScrollY = Math.max(
        0,
        Math.min(stageDocTop - vh + 16, maxScroll - travelWindow)
      );
      const endScrollY = Math.max(startScrollY + 1, maxScroll - 4);

      if (maxScroll - scrollY <= 4) {
        rawBottomProgress.set(1);
        return;
      }

      const progress = (scrollY - startScrollY) / (endScrollY - startScrollY);
      rawBottomProgress.set(Math.max(0, Math.min(1, progress)));
    };

    const scheduleUpdate = () => {
      if (rafId) return;
      rafId = window.requestAnimationFrame(updateFooterProgress);
    };

    updateFooterProgress();
    window.addEventListener("scroll", scheduleUpdate, { passive: true });
    window.addEventListener("resize", scheduleUpdate, { passive: true });

    let resizeObserver: ResizeObserver | null = null;
    if (typeof ResizeObserver !== "undefined" && document.body) {
      resizeObserver = new ResizeObserver(scheduleUpdate);
      resizeObserver.observe(document.body);
    }

    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      window.removeEventListener("scroll", scheduleUpdate);
      window.removeEventListener("resize", scheduleUpdate);
      resizeObserver?.disconnect();
    };
  }, [prefersReducedMotion, rawBottomProgress]);

  const handleSubscribe = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!email.trim()) return;
    setSubscribed(true);
    setEmail("");
  };

  return (
    <footer
      ref={footerRef}
      className="mt-auto w-full overflow-x-clip bg-[#C8102E] text-white"
    >
      {/* Compact Community / Newsletter Bar (Preserved Scroll-Synced Heading) */}
      <div className="border-b border-white/20">
        <div className="mx-auto flex w-full max-w-[1680px] flex-col items-start justify-between gap-3 px-4 py-4 sm:py-5 md:px-10 md:py-6 lg:flex-row lg:items-center lg:gap-8">
          <div className="max-w-xl">
            <EditorialHeading
              tone="red"
              completeAtBottom
              eyebrow="DREEVV INNER CIRCLE"
              line1="WANT FIRST ACCESS"
              line2="TO NEW DROPS?"
              sticker="Drop 01 VIP"
              className="[&_h2]:text-[1.7rem] sm:[&_h2]:text-[1.95rem] md:[&_h2]:text-[clamp(2.1rem,4.2vw,3.2rem)]"
            />
            <p className="mt-1.5 max-w-md font-sans text-[12px] leading-snug text-white/90 sm:text-[13px] md:leading-relaxed">
              Early access to Drop 01 restocks, limited sneakers &amp;
              player-issue club jerseys—straight from our Khulna showroom.
            </p>
          </div>

          <form
            onSubmit={handleSubscribe}
            className="flex w-full max-w-md flex-row items-center gap-1.5 sm:gap-2"
          >
            <input
              type="email"
              required
              value={email}
              onChange={(e) => {
                setEmail(e.target.value);
                if (subscribed) setSubscribed(false);
              }}
              placeholder="Your email address"
              aria-label="Email address"
              className="h-10 min-w-0 flex-1 rounded-full border border-white/45 bg-white/10 px-3.5 font-sans text-[13px] text-white placeholder:text-white/75 focus:border-white focus:bg-white/15 focus:outline-none md:h-11 md:border-2 md:px-5 md:text-sm"
            />
            <button
              type="submit"
              className="inline-flex h-10 shrink-0 items-center justify-center gap-1.5 rounded-full bg-white px-4 font-display text-sm font-black tracking-[0.08em] text-[#C8102E] uppercase shadow-md transition-colors duration-200 hover:bg-[#0A0A0A] hover:text-white active:scale-[0.98] md:h-11 md:gap-2 md:px-6 md:text-base"
            >
              {subscribed ? (
                <>
                  <Check className="h-3.5 w-3.5 md:h-4 md:w-4" strokeWidth={2.6} />
                  <span>JOINED</span>
                </>
              ) : (
                <>
                  <span>SIGN UP</span>
                  <ArrowUpRight className="h-3.5 w-3.5 md:h-4 md:w-4" strokeWidth={2.4} />
                </>
              )}
            </button>
          </form>
        </div>
      </div>

      {/* Tightened 4-Column Navigation & Khulna Showroom Grid */}
      <div className="mx-auto w-full max-w-[1680px] px-4 pt-4 pb-3 sm:pt-5 sm:pb-4 md:px-10 md:pt-6 md:pb-5">
        <div className="grid grid-cols-2 gap-x-5 gap-y-4 sm:gap-x-6 lg:grid-cols-12 lg:gap-8">
          {/* Column 1: DREEVV Khulna Showroom Info */}
          <div className="col-span-2 lg:col-span-4">
            <Link
              href="/"
              aria-label="Dreevv Home"
              className="inline-flex items-center transition-transform duration-200 hover:scale-[1.03]"
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/images/dreevv-logo-white.png"
                alt="DREEVV"
                className="h-4 w-auto object-contain md:h-5"
              />
            </Link>

            <dl className="mt-2 space-y-1 font-sans text-xs leading-snug text-white/90 md:text-[13px]">
              <div>
                <dt className="sr-only">Showroom Address</dt>
                <dd>{business.address}</dd>
              </div>
              <div>
                <dt className="sr-only">Showroom Hours</dt>
                <dd>{business.hours}</dd>
              </div>
              <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5 pt-0.5">
                <a
                  href={`tel:${business.phone.replace(/[^0-9+]/g, "")}`}
                  className="hover:underline"
                >
                  {business.phone}
                </a>
                <span aria-hidden="true" className="opacity-50">
                  ·
                </span>
                <a href={`mailto:${business.email}`} className="hover:underline">
                  {business.email}
                </a>
              </div>
            </dl>

            {/* Clean White Social / Contact Pills */}
            <div className="mt-3 flex items-center gap-2">
              <a
                href={`https://instagram.com/${business.instagram.replace(/^@/, "")}`}
                target="_blank"
                rel="noreferrer"
                aria-label="DREEVV Instagram"
                className="flex h-8 w-8 items-center justify-center rounded-full border border-white/45 text-white transition-colors hover:border-white hover:bg-white hover:text-[#C8102E]"
              >
                <svg
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.8"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  className="h-3.5 w-3.5"
                  aria-hidden="true"
                >
                  <rect width="20" height="20" x="2" y="2" rx="5" ry="5" />
                  <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
                  <line x1="17.5" x2="17.51" y1="6.5" y2="6.5" />
                </svg>
              </a>
              <a
                href={`mailto:${business.email}`}
                aria-label="Email DREEVV"
                className="flex h-8 w-8 items-center justify-center rounded-full border border-white/45 text-white transition-colors hover:border-white hover:bg-white hover:text-[#C8102E]"
              >
                <Mail className="h-3.5 w-3.5" strokeWidth={1.8} />
              </a>
              <a
                href={`tel:${business.phone.replace(/[^0-9+]/g, "")}`}
                aria-label="Call DREEVV"
                className="flex h-8 w-8 items-center justify-center rounded-full border border-white/45 text-white transition-colors hover:border-white hover:bg-white hover:text-[#C8102E]"
              >
                <Phone className="h-3.5 w-3.5" strokeWidth={1.8} />
              </a>
            </div>
          </div>

          {/* Column 2: SHOP */}
          <div className="lg:col-span-3">
            <h3 className="font-display text-lg leading-none font-black tracking-[0.04em] text-white uppercase md:text-xl">
              SHOP
            </h3>
            <ul className="mt-2 grid grid-cols-1 gap-1 sm:grid-cols-2 lg:grid-cols-1">
              {SHOP_LINKS.map((item) => (
                <li key={item.label}>
                  <Link
                    href={item.href}
                    className="group relative inline-block font-sans text-xs font-medium text-white/85 transition-colors hover:text-white md:text-[13px]"
                  >
                    <span>{item.label}</span>
                    <span
                      aria-hidden="true"
                      className="block h-[1.5px] w-full origin-left scale-x-0 bg-white transition-transform duration-200 group-hover:scale-x-100"
                    />
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Column 3: CUSTOMER SERVICE */}
          <div className="lg:col-span-3">
            <h3 className="font-display text-lg leading-none font-black tracking-[0.04em] text-white uppercase md:text-xl">
              CUSTOMER SERVICE
            </h3>
            <ul className="mt-2 space-y-1">
              {CUSTOMER_SERVICE_LINKS.map((item) => (
                <li key={item.label}>
                  <Link
                    href={item.href}
                    className="group relative inline-block font-sans text-xs font-medium text-white/85 transition-colors hover:text-white md:text-[13px]"
                  >
                    <span>{item.label}</span>
                    <span
                      aria-hidden="true"
                      className="block h-[1.5px] w-full origin-left scale-x-0 bg-white transition-transform duration-200 group-hover:scale-x-100"
                    />
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Column 4: CONTACT & BRAND */}
          <div className="col-span-2 lg:col-span-2">
            <h3 className="font-display text-lg leading-none font-black tracking-[0.04em] text-white uppercase md:text-xl">
              CONTACT &amp; BRAND
            </h3>
            <ul className="mt-2 grid grid-cols-2 gap-x-6 gap-y-1 lg:block lg:space-y-1">
              {BRAND_LINKS.map((item) => (
                <li key={item.label}>
                  <Link
                    href={item.href}
                    className="group relative inline-block font-sans text-xs font-medium text-white/85 transition-colors hover:text-white md:text-[13px]"
                  >
                    <span>{item.label}</span>
                    <span
                      aria-hidden="true"
                      className="block h-[1.5px] w-full origin-left scale-x-0 bg-white transition-transform duration-200 group-hover:scale-x-100"
                    />
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </div>

        {/* Compact Legal Row Positioned Cleanly Above Giant Rising Wordmark (Two26 Layout) */}
        <div className="mt-4 flex flex-col items-start justify-between gap-1.5 border-t border-white/18 pt-2.5 sm:mt-5 sm:flex-row sm:items-center">
          <p className="font-sans text-[11.5px] font-medium text-white/85">
            © 2026 DREEVV · Khulna, Bangladesh. All rights reserved.
          </p>
          <div className="flex items-center gap-3 font-sans text-[11.5px] font-medium text-white/85">
            <Link href="/shop" className="transition-colors hover:text-white">
              Terms &amp; Conditions
            </Link>
            <span aria-hidden="true">·</span>
            <Link href="/shop" className="transition-colors hover:text-white">
              Privacy Policy
            </Link>
          </div>
        </div>
      </div>

      {/* Two26-Style Full-Width Scroll-Synced Giant White DREEVV Wordmark Stage (Rises Bottom -> Top) */}
      <div
        ref={wordmarkStageRef}
        aria-label="DREEVV"
        className="w-full overflow-hidden px-3 pt-1 pb-[env(safe-area-inset-bottom,0px)] sm:px-6 sm:pt-2 md:px-10"
      >
        <div className="relative mx-auto aspect-[862/115] w-full max-w-[1680px] select-none sm:aspect-[862/102]">
          {FOOTER_WORDMARK_SLICES.map((slice) => (
            <RisingWordmarkGlyph
              key={slice.id}
              clipPath={slice.clipPath}
              range={slice.range}
              progress={smoothBottomProgress}
              prefersReducedMotion={prefersReducedMotion}
            />
          ))}
        </div>
      </div>
    </footer>
  );
}
