"use client";

import { formatPrice } from "@/src/config/store";
import { BarcodeSvg } from "@/src/components/admin/BarcodeSvg";

export interface PrintableSticker {
  unitId: string;
  variantId: string;
  productName: string;
  variantLabel: string;
  sizeLabel?: string | null;
  serialNumber: number;
  barcode: string;
  printedAt: string | null;
  regularPrice: number;
  salePrice: number | null;
}

export function getCleanStickerSize(sticker: PrintableSticker): string | null {
  const raw = (sticker.sizeLabel ?? "").trim();
  if (!raw) return null;
  const lower = raw.toLowerCase();
  if (lower === "default" || lower === "one size" || lower === "free size") {
    return null;
  }
  // For footwear sizes like "EU 40", "UK 42", "US 9", strip prefix to show clean number (e.g. "40", "42")
  const numericMatch = raw.match(/^(?:eu|uk|us|size)\s*[-:]?\s*(\d+(?:\.\d+)?)$/i);
  if (numericMatch) {
    return numericMatch[1];
  }
  return raw;
}

export function StickerLabel({
  sticker,
  showPrice,
  size = "thermal",
}: {
  sticker: PrintableSticker;
  showPrice: boolean;
  size?: "thermal" | "large";
}) {
  const isLarge = size === "large";
  const cleanSize = getCleanStickerSize(sticker);

  return (
    <div
      className={`flex flex-col items-center justify-between overflow-hidden bg-white text-center text-black ${
        isLarge
          ? "w-full rounded-2xl border-2 border-[#111111] px-5 py-4 shadow-sm"
          : "w-full max-w-[260px] rounded-xl border border-neutral-300 px-3 py-2.5 shadow-2xs"
      }`}
    >
      {/* 1. Top Official DREEVV Logo + Centered Product Name + Centered Size */}
      <div className="flex w-full min-w-0 flex-col items-center leading-tight">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/images/dreevv-logo-black.png"
          alt="DREEVV"
          className={`w-auto object-contain ${isLarge ? "h-3.5" : "h-2.5"}`}
        />
        <p
          className={`mt-1 line-clamp-2 font-sans font-bold text-black ${
            isLarge ? "text-sm leading-snug" : "text-[11px] leading-[1.2]"
          }`}
        >
          {sticker.productName}
        </p>
        {cleanSize && (
          <p
            className={`mt-0.5 font-sans leading-none font-extrabold text-black uppercase ${
              isLarge ? "text-sm" : "text-[11px]"
            }`}
          >
            {cleanSize}
          </p>
        )}
      </div>

      {/* 2. Centered Price Directly Above Barcode */}
      {showPrice && (
        <p
          className={`font-mono leading-none font-black text-black tabular-nums ${
            isLarge ? "mt-2 mb-1.5 text-base" : "mt-1 mb-0.5 text-xs"
          }`}
        >
          {formatPrice(sticker.regularPrice)}
        </p>
      )}

      {/* 3. Very Bottom: Full-Width Crisp Code-128 Barcode + Tight Serial Text */}
      <div className="flex w-full flex-col items-center bg-white">
        <BarcodeSvg
          value={sticker.barcode}
          width={isLarge ? 2.6 : 1.8}
          height={isLarge ? 70 : 38}
          margin={0}
          marginTop={0}
          marginBottom={0}
          marginLeft={isLarge ? 14 : 8}
          marginRight={isLarge ? 14 : 8}
          displayValue={false}
          className="mx-auto h-auto w-full"
        />
        <p
          className={`mt-0.5 font-mono leading-none font-bold tracking-[0.06em] text-black tabular-nums ${
            isLarge ? "text-sm" : "text-[10.5px]"
          }`}
        >
          {sticker.barcode}
        </p>
      </div>
    </div>
  );
}
