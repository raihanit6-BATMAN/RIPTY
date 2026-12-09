"use client";

import { useState } from "react";
import {
  Barcode,
  CheckCircle2,
  PackagePlus,
  Receipt,
  ScanLine,
  X,
} from "lucide-react";

const GUIDE_CONTENT = {
  en: {
    badge: "Quick Staff Guide",
    title: "Welcome to DREEVV Admin & POS",
    subtitle: "Everything you need to run the shop in 4 simple steps.",
    cta: "Got it, Start",
    steps: [
      {
        icon: PackagePlus,
        title: "1. Add a Product (Auto Barcodes)",
        body: "Go to Products → New Product. Pick the Category, add photos, set Main Price and Stock Qty. Every single piece automatically gets its own unique barcode number.",
      },
      {
        icon: Barcode,
        title: "2. Print Only New Stickers",
        body: "Open Barcodes and click Print Stickers. The 'Not Printed Yet' filter makes sure you never accidentally print the same sticker twice.",
      },
      {
        icon: ScanLine,
        title: "3. Hands-Free POS Scan & Photo Check",
        body: "On POS Counter, just scan any tag with your USB scanner — no need to click any box! The big product photo pops up so you can verify the item matches the sticker.",
      },
      {
        icon: Receipt,
        title: "4. Complete Bill & Easy Returns",
        body: "Choose Cash, bKash, Nagad, Card, or Split and press Complete Sale to print the 80mm receipt. For returns or size exchanges, open Orders and scan the receipt or product barcode.",
      },
    ],
  },
  bn: {
    badge: "দ্রুত স্টাফ গাইড",
    title: "DREEVV অ্যাডমিন ও POS-এ স্বাগতম",
    subtitle: "মাত্র ৪টি সহজ ধাপে শোরুম ও স্টক পরিচালনা করুন।",
    cta: "বুঝেছি, শুরু করুন",
    steps: [
      {
        icon: PackagePlus,
        title: "১. প্রোডাক্ট যোগ করুন (অটো ইউনিক বারকোড)",
        body: "Products → New Product-এ গিয়ে ক্যাটাগরি, ছবি, দাম এবং স্টক সংখ্যা দিন। সেভ করলেই প্রতিটি পিসের জন্য আলাদা ইউনিক বারকোড তৈরি হয়ে যাবে।",
      },
      {
        icon: Barcode,
        title: "২. শুধু নতুন স্টিকার প্রিন্ট করুন",
        body: "Barcodes পেজে গিয়ে Print Stickers চাপুন। 'Not Printed Yet' ফিল্টার থাকার কারণে একই বারকোড ভুলে দুইবার প্রিন্ট হবে না।",
      },
      {
        icon: ScanLine,
        title: "৩. হ্যান্ডস-ফ্রি স্ক্যান ও বড় ছবির ভেরিফিকেশন",
        body: "POS Counter-এ কোনো বক্সে ক্লিক না করেই সরাসরি USB স্ক্যানার দিয়ে বারকোড স্ক্যান করুন। সাথে সাথে প্রোডাক্টের বড় ছবি দেখাবে যাতে ট্যাগ বদলানো ধরা পড়ে।",
      },
      {
        icon: Receipt,
        title: "৪. বিল শেষ করা ও সহজ রিটার্ন/এক্সচেঞ্জ",
        body: "Cash, bKash, Nagad, Card অথবা Split সিলেক্ট করে Complete Sale চাপলেই রিসিপ্ট প্রিন্ট হবে। রিটার্ন বা সাইজ পরিবর্তনের জন্য Orders-এ গিয়ে রিসিপ্ট বা প্রোডাক্টের বারকোড স্ক্যান করুন।",
      },
    ],
  },
} as const;

export function PosQuickGuideModal({
  open,
  onDismiss,
}: {
  open: boolean;
  onDismiss: () => void;
}) {
  const [lang, setLang] = useState<"en" | "bn">("en");

  if (!open) return null;

  const t = GUIDE_CONTENT[lang];

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="DREEVV POS Quick Guide"
      className="fixed inset-0 z-[80] flex items-center justify-center bg-black/70 p-4 backdrop-blur-xs print:hidden"
      onClick={onDismiss}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-xl overflow-hidden rounded-3xl border border-[#ECEEF2] bg-white shadow-2xl"
      >
        {/* Top Header */}
        <div className="flex items-start justify-between gap-3 border-b border-[#ECEEF2] bg-[#F6F7F9]/70 px-6 py-5">
          <div>
            <span className="inline-block rounded-full bg-[#FFF1F2] px-3 py-0.5 font-sans text-[11px] font-bold text-[#E11D2E]">
              {t.badge}
            </span>
            <h2 className="mt-1.5 font-sans text-lg font-bold text-[#111111]">
              {t.title}
            </h2>
            <p className="mt-0.5 font-sans text-xs text-[#6B7280]">
              {t.subtitle}
            </p>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            {/* Language Switch Pill */}
            <div className="inline-flex rounded-full border border-[#ECEEF2] bg-white p-0.5">
              <button
                type="button"
                onClick={() => setLang("bn")}
                className={`rounded-full px-3 py-1 font-sans text-xs font-semibold transition-colors ${
                  lang === "bn"
                    ? "bg-[#E11D2E] text-white"
                    : "text-[#6B7280] hover:text-[#111111]"
                }`}
              >
                বাংলা
              </button>
              <button
                type="button"
                onClick={() => setLang("en")}
                className={`rounded-full px-3 py-1 font-sans text-xs font-semibold transition-colors ${
                  lang === "en"
                    ? "bg-[#E11D2E] text-white"
                    : "text-[#6B7280] hover:text-[#111111]"
                }`}
              >
                EN
              </button>
            </div>

            <button
              type="button"
              onClick={onDismiss}
              aria-label="Close guide"
              className="flex h-8 w-8 items-center justify-center rounded-full bg-white text-[#6B7280] hover:bg-[#111111] hover:text-white"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* 4 Steps Grid */}
        <div className="grid grid-cols-1 gap-3 p-6 sm:grid-cols-2">
          {t.steps.map((step) => {
            const Icon = step.icon;
            return (
              <div
                key={step.title}
                className="rounded-2xl border border-[#ECEEF2] bg-[#F6F7F9]/60 p-4"
              >
                <div className="flex h-9 w-9 items-center justify-center rounded-2xl bg-[#FFF1F2] text-[#E11D2E]">
                  <Icon className="h-4.5 w-4.5" strokeWidth={2} />
                </div>
                <h3 className="mt-3 font-sans text-xs font-bold text-[#111111]">
                  {step.title}
                </h3>
                <p className="mt-1 font-sans text-[11px] leading-relaxed text-[#6B7280]">
                  {step.body}
                </p>
              </div>
            );
          })}
        </div>

        {/* Footer CTA */}
        <div className="flex items-center justify-end border-t border-[#ECEEF2] px-6 py-4">
          <button
            type="button"
            onClick={onDismiss}
            className="inline-flex h-10 items-center gap-2 rounded-full bg-[#E11D2E] px-6 font-sans text-xs font-bold text-white transition-colors hover:bg-[#C81626]"
          >
            <CheckCircle2 className="h-4 w-4" />
            <span>{t.cta}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
