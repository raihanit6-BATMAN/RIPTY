"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { ArrowUpRight, Check, Globe, Mail } from "lucide-react";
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
  { label: "Showroom Visit", href: "/#editorial-features-heading" },
  { label: "Verified Reviews", href: "/#verified-reviews-heading" },
  { label: "WhatsApp Support", href: "/shop" },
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
      {/* Top Poster-Scale Community / Newsletter Bar (TWO 26 Poster Proportion in DREEVV Red & White) */}
      <div className="border-b border-white/20">
        <div className="mx-auto flex w-full max-w-[1680px] flex-col items-start justify-between gap-8 px-4 py-14 md:px-10 lg:flex-row lg:items-end lg:py-20">
          <div className="max-w-2xl">
            <EditorialHeading
              tone="red"
              eyebrow="DREEVV INNER CIRCLE"
              line1="WANT FIRST ACCESS"
              line2="TO NEW DROPS?"
              sticker="Drop 01 VIP"
            />
            <p className="mt-4 max-w-lg font-sans text-sm leading-relaxed text-white/90 sm:text-base">
              Early access to Drop 01 restocks, limited sneakers &amp;
              player-issue club jerseys—straight from our Dhaka studio.
            </p>
          </div>

          <form
            onSubmit={handleSubscribe}
            className="flex w-full max-w-md flex-col gap-2.5 sm:flex-row"
          >
            <input
              type="email"
              required
              value={email}
              onChange={(e) => {
                setEmail(e.target.value);
                if (subscribed) setSubscribed(false);
              }}
              placeholder="Enter your email address"
              aria-label="Email address"
              className="h-13 flex-1 rounded-full border-2 border-white/45 bg-white/10 px-5 font-sans text-base text-white placeholder:text-white/75 focus:border-white focus:bg-white/15 focus:outline-none"
            />
            <button
              type="submit"
              className="inline-flex h-13 shrink-0 items-center justify-center gap-2 rounded-full bg-white px-7 font-display text-lg font-black tracking-[0.08em] text-[#C8102E] uppercase shadow-lg transition-colors duration-200 hover:bg-[#0A0A0A] hover:text-white active:scale-[0.98]"
            >
              {subscribed ? (
                <>
                  <Check className="h-4 w-4" strokeWidth={2.6} />
                  <span>JOINED</span>
                </>
              ) : (
                <>
                  <span>SIGN UP</span>
                  <ArrowUpRight className="h-4 w-4" strokeWidth={2.4} />
                </>
              )}
            </button>
          </form>
        </div>
      </div>

      {/* Middle 4-Column Navigation & Store Info Grid */}
      <div className="mx-auto w-full max-w-[1680px] px-4 py-14 md:px-10 md:py-16">
        <div className="grid grid-cols-1 gap-10 sm:grid-cols-2 lg:grid-cols-4 lg:gap-12">
          {/* Column 1: Giant DREEVV Wordmark & Showroom Details */}
          <div>
            <Link
              href="/"
              aria-label="Dreevv Home"
              className="inline-block font-display text-5xl leading-none font-black tracking-[-0.02em] text-white uppercase transition-transform duration-200 hover:scale-[1.03]"
            >
              DREEVV
            </Link>

            <dl className="mt-5 space-y-2 font-sans text-sm leading-relaxed text-white/90">
              <div>
                <dt className="sr-only">Showroom Address</dt>
                <dd>{business.address}</dd>
              </div>
              <div>
                <dt className="sr-only">Showroom Hours</dt>
                <dd>{business.hours}</dd>
              </div>
              <div>
                <dt className="sr-only">Phone</dt>
                <dd>{business.phone}</dd>
              </div>
              <div>
                <dt className="sr-only">Email</dt>
                <dd>{business.email}</dd>
              </div>
            </dl>

            {/* Clean White Social Pills */}
            <div className="mt-6 flex items-center gap-2.5">
              <a
                href={`https://instagram.com/${business.instagram.replace(/^@/, "")}`}
                target="_blank"
                rel="noreferrer"
                aria-label="DREEVV Instagram"
                className="flex h-10 w-10 items-center justify-center rounded-full border border-white/45 text-white transition-colors hover:border-white hover:bg-white hover:text-[#C8102E]"
              >
                <svg
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.8"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  className="h-4 w-4"
                  aria-hidden="true"
                >
                  <rect width="20" height="20" x="2" y="2" rx="5" ry="5" />
                  <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
                  <line x1="17.5" x2="17.51" y1="6.5" y2="6.5" />
                </svg>
              </a>
              <a
                href={`mailto:${business.email}`}
                aria-label="Email DREEVV Studio"
                className="flex h-10 w-10 items-center justify-center rounded-full border border-white/45 text-white transition-colors hover:border-white hover:bg-white hover:text-[#C8102E]"
              >
                <Mail className="h-4 w-4" strokeWidth={1.8} />
              </a>
              <Link
                href="/shop"
                aria-label="DREEVV Online Store"
                className="flex h-10 w-10 items-center justify-center rounded-full border border-white/45 text-white transition-colors hover:border-white hover:bg-white hover:text-[#C8102E]"
              >
                <Globe className="h-4 w-4" strokeWidth={1.8} />
              </Link>
            </div>
          </div>

          {/* Column 2: SHOP */}
          <div>
            <h3 className="font-display text-2xl leading-none font-black tracking-[0.04em] text-white uppercase">
              SHOP
            </h3>
            <ul className="mt-4 space-y-2.5">
              {SHOP_LINKS.map((item) => (
                <li key={item.label}>
                  <Link
                    href={item.href}
                    className="group relative inline-block font-sans text-sm font-medium text-white/85 transition-colors hover:text-white"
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
          <div>
            <h3 className="font-display text-2xl leading-none font-black tracking-[0.04em] text-white uppercase">
              CUSTOMER SERVICE
            </h3>
            <ul className="mt-4 space-y-2.5">
              {CUSTOMER_SERVICE_LINKS.map((item) => (
                <li key={item.label}>
                  <Link
                    href={item.href}
                    className="group relative inline-block font-sans text-sm font-medium text-white/85 transition-colors hover:text-white"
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
          <div>
            <h3 className="font-display text-2xl leading-none font-black tracking-[0.04em] text-white uppercase">
              CONTACT &amp; BRAND
            </h3>
            <ul className="mt-4 space-y-2.5">
              {BRAND_LINKS.map((item) => (
                <li key={item.label}>
                  <Link
                    href={item.href}
                    className="group relative inline-block font-sans text-sm font-medium text-white/85 transition-colors hover:text-white"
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
        <div className="mx-auto flex w-full max-w-[1680px] flex-col items-start justify-between gap-3 px-4 pt-6 pb-[calc(1.5rem+env(safe-area-inset-bottom,0px))] sm:flex-row sm:items-center md:px-10">
          <p className="font-sans text-xs font-medium text-white/85">
            © 2026 DREEVV. All rights reserved.
          </p>
          <div className="flex items-center gap-3 font-sans text-xs font-medium text-white/85">
            <Link href="/shop" className="transition-colors hover:text-white">
              Terms &amp; Conditions
            </Link>
            <span aria-hidden="true">•</span>
            <Link href="/shop" className="transition-colors hover:text-white">
              Privacy Policy
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
