"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { ArrowUpRight, Check, Mail, Phone } from "lucide-react";
import { STORE_CONFIG } from "@/src/config/store";
import { EditorialHeading } from "@/src/components/ui/EditorialHeading";

const SHOP_LINKS = [
  { label: "Shop All", href: "/shop" },
  { label: "Sneakers", href: "/shop/sneakers" },
  { label: "Garments", href: "/shop/garments" },
  { label: "Jerseys", href: "/shop/jerseys" },
  { label: "Caps", href: "/shop/caps" },
  { label: "Accessories", href: "/shop/accessories" },
] as const;

const CUSTOMER_SERVICE_LINKS = [
  { label: "Order Tracking", href: "/shop" },
  { label: "Size Guide", href: "/shop/sneakers" },
  { label: "Shipping & Delivery", href: "/shop" },
  { label: "Easy Returns & Exchange", href: "/shop" },
] as const;

const BRAND_LINKS = [
  { label: "Our Story", href: "/#editorial-features-heading" },
  { label: "Khulna Showroom", href: "/#editorial-features-heading" },
  { label: "Verified Reviews", href: "/#verified-reviews-heading" },
  { label: "Call Showroom", href: "tel:01410673090" },
] as const;

export function Footer() {
  const { business } = STORE_CONFIG;
  const [email, setEmail] = useState("");
  const [subscribed, setSubscribed] = useState(false);

  const handleSubscribe = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!email.trim()) return;
    setSubscribed(true);
    setEmail("");
  };

  return (
    <footer className="mt-auto w-full overflow-x-clip bg-[#C8102E] text-white">
      {/* Compact Community / Newsletter Bar */}
      <div className="border-b border-white/20">
        <div className="mx-auto flex w-full max-w-[1680px] flex-col items-start justify-between gap-3.5 px-4 py-5 sm:py-6 md:px-10 md:py-9 lg:flex-row lg:items-center lg:gap-8">
          <div className="max-w-xl">
            <EditorialHeading
              tone="red"
              completeAtBottom
              eyebrow="DREEVV INNER CIRCLE"
              line1="WANT FIRST ACCESS"
              line2="TO NEW DROPS?"
              sticker="Drop 01 VIP"
              className="[&_h2]:text-[1.75rem] sm:[&_h2]:text-[2rem] md:[&_h2]:text-[clamp(2.2rem,4.5vw,3.4rem)]"
            />
            <p className="mt-1.5 max-w-md font-sans text-[12px] leading-snug text-white/90 sm:text-sm md:mt-2 md:leading-relaxed">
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
              className="h-10 min-w-0 flex-1 rounded-full border border-white/45 bg-white/10 px-3.5 font-sans text-[13px] text-white placeholder:text-white/75 focus:border-white focus:bg-white/15 focus:outline-none md:h-12 md:border-2 md:px-5 md:text-sm"
            />
            <button
              type="submit"
              className="inline-flex h-10 shrink-0 items-center justify-center gap-1.5 rounded-full bg-white px-4 font-display text-sm font-black tracking-[0.08em] text-[#C8102E] uppercase shadow-md transition-colors duration-200 hover:bg-[#0A0A0A] hover:text-white active:scale-[0.98] md:h-12 md:gap-2 md:px-6 md:text-base"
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

      {/* Compact 4-Column Navigation & Khulna Showroom Grid (Zero Wasted Gaps) */}
      <div className="mx-auto w-full max-w-[1680px] px-4 py-5 sm:py-6 md:px-10 md:py-9">
        <div className="grid grid-cols-2 gap-x-5 gap-y-4 sm:gap-x-6 sm:gap-y-5 lg:grid-cols-12 lg:gap-8">
          {/* Column 1: DREEVV Wordmark & Khulna Showroom Info */}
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
                className="h-5 w-auto object-contain md:h-6"
              />
            </Link>

            <dl className="mt-2.5 space-y-1 font-sans text-xs leading-snug text-white/90 md:text-[13px]">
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

            {/* Clean White Social / Contact Pills (NO dreevv.com) */}
            <div className="mt-3.5 flex items-center gap-2">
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
            <ul className="mt-2.5 grid grid-cols-1 gap-1.5 sm:grid-cols-2 lg:grid-cols-1">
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
            <ul className="mt-2.5 space-y-1.5">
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
            <ul className="mt-2.5 grid grid-cols-2 gap-x-6 gap-y-1.5 lg:block lg:space-y-1.5">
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
      </div>

      {/* Bottom Legal Bar */}
      <div className="border-t border-white/20">
        <div className="mx-auto flex w-full max-w-[1680px] flex-col items-start justify-between gap-2 px-4 pt-3.5 pb-[calc(0.875rem+env(safe-area-inset-bottom,0px))] sm:flex-row sm:items-center md:px-10 md:py-4">
          <p className="font-sans text-xs font-medium text-white/85">
            © 2026 DREEVV · Khulna, Bangladesh. All rights reserved.
          </p>
          <div className="flex items-center gap-3 font-sans text-xs font-medium text-white/85">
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
    </footer>
  );
}
