"use client";

import Link from "next/link";
import { ArrowRight, ArrowUpRight } from "lucide-react";
import { EditorialHeading } from "@/src/components/ui/EditorialHeading";

const EDITORIAL_FEATURES = [
  {
    tag: "SHOWROOM",
    title: "INSIDE THE DREEVV SHOWROOM",
    meta: "EXPERIENCE IN PERSON • KHULNA",
    href: "/shop",
    isCrimsonFeature: false,
    image:
      "https://images.unsplash.com/photo-1441986300917-64674bd600d8?auto=format&fit=crop&w=1200&q=85",
    alt: "Inside the DREEVV flagship showroom in Khulna",
  },
  {
    tag: "QUALITY",
    title: "3-POINT MASTER-GRADE QC STANDARD",
    meta: "VERIFIED BEFORE EVERY DISPATCH",
    href: "/shop/sneakers",
    isCrimsonFeature: true,
    image:
      "https://images.unsplash.com/photo-1552346154-21d32810aba3?auto=format&fit=crop&w=1200&q=85",
    alt: "Master-grade sneaker stitching and silhouette quality control",
  },
  {
    tag: "EDITORIAL",
    title: "ICONIC CLUB JERSEYS & DAILY ROTATION",
    meta: "DROP 01 • ARCHIVE 2026",
    href: "/shop/jerseys",
    isCrimsonFeature: false,
    image:
      "https://images.unsplash.com/photo-1577212017184-80cc0da11082?auto=format&fit=crop&w=1200&q=85",
    alt: "Player-issue football jerseys curated for streetwear rotation",
  },
] as const;

export function EditorialFeatures() {
  return (
    <section
      aria-labelledby="editorial-features-heading"
      className="w-full border-t-2 border-[#E11D2E]/15 bg-[#FFFFFF] py-16 text-[#0A0A0A] md:py-24"
    >
      <div className="mx-auto w-full max-w-[1680px] px-4 md:px-10">
        {/* Big Readable 2-Line Stacked Display Header */}
        <div className="mb-10 flex flex-wrap items-end justify-between gap-6 border-b-2 border-[#E11D2E]/15 pb-6 md:mb-12">
          <EditorialHeading
            id="editorial-features-heading"
            eyebrow="BEHIND THE LABEL"
            line1="STUDIO STORIES"
            line2="& FEATURES"
            sticker="Khulna • 2026"
          />

          <Link
            href="/shop"
            className="group inline-flex items-center gap-2 rounded-full border-2 border-[#E11D2E] bg-[#FFFFFF] px-6 py-2.5 font-display text-lg font-extrabold tracking-[0.06em] text-[#E11D2E] uppercase transition-all duration-200 hover:bg-[#E11D2E] hover:text-white active:scale-95"
          >
            <span>VIEW ALL</span>
            <ArrowRight
              className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-1"
              strokeWidth={2.2}
            />
          </Link>
        </div>

        {/* 3-Column Magazine Editorial Grid with Red & White Poster Contrast */}
        <div className="grid grid-cols-1 gap-6 md:grid-cols-3 md:gap-5">
          {EDITORIAL_FEATURES.map((story) => (
            <Link
              key={story.title}
              href={story.href}
              className={`group flex flex-col border transition-all duration-300 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#E11D2E] ${
                story.isCrimsonFeature
                  ? "border-[#C8102E] bg-[#C8102E] p-4 text-white shadow-[0_18px_40px_rgba(200,16,46,0.18)]"
                  : "border-neutral-200 bg-[#FFFFFF] p-4 text-[#0A0A0A] hover:border-[#E11D2E]"
              }`}
            >
              <div className="aspect-[16/10] w-full overflow-hidden rounded-none bg-[#F4F4F4]">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={story.image}
                  alt={story.alt}
                  loading="lazy"
                  decoding="async"
                  className="h-full w-full object-cover object-center transition-transform duration-700 ease-out group-hover:scale-[1.05]"
                />
              </div>

              <div className="flex flex-1 flex-col justify-between pt-5">
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className={`inline-block px-3 py-0.5 font-mono text-[10px] font-bold tracking-[0.16em] uppercase transition-colors duration-200 ${
                        story.isCrimsonFeature
                          ? "bg-white text-[#C8102E]"
                          : "border border-[#E11D2E] bg-[#FFF5F6] text-[#E11D2E] group-hover:bg-[#E11D2E] group-hover:text-white"
                      }`}
                    >
                      {story.tag}
                    </span>

                    <ArrowUpRight
                      className={`h-5 w-5 transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 ${
                        story.isCrimsonFeature
                          ? "text-white"
                          : "text-[#E11D2E]"
                      }`}
                      strokeWidth={2.2}
                    />
                  </div>

                  <h3
                    className={`mt-3.5 font-display text-2xl leading-[0.95] font-black tracking-[-0.01em] uppercase transition-colors duration-200 sm:text-3xl ${
                      story.isCrimsonFeature
                        ? "text-white"
                        : "text-[#0A0A0A] group-hover:text-[#E11D2E]"
                    }`}
                  >
                    {story.title}
                  </h3>
                </div>

                <p
                  className={`mt-3 font-mono text-[11px] font-semibold tracking-[0.14em] uppercase ${
                    story.isCrimsonFeature ? "text-white/80" : "text-neutral-500"
                  }`}
                >
                  {story.meta}
                </p>
              </div>
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}
