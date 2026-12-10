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
      {/* 1. Top Brand + Clean Product Name (Full width, up to 2 lines, NO variant/default clutter) */}
      <div className="w-full min-w-0 leading-tight">
        <p
          className={`font-brand font-extrabold tracking-tight text-black uppercase ${
            isLarge ? "text-sm" : "text-[11px]"
          }`}
        >
          DREEVV
        </p>
        <p
          className={`mt-0.5 line-clamp-2 font-sans font-bold text-black ${
            isLarge ? "text-sm leading-snug" : "text-[11px] leading-[1.2]"
          }`}
        >
          {sticker.productName}
        </p>
      </div>

      {/* 2. Full-Width Crisp Code-128 Barcode + Tight Serial Text */}
      <div
        className={`flex w-full flex-col items-center bg-white ${
          isLarge ? "my-3" : "my-1.5"
        }`}
      >
        <BarcodeSvg
          value={sticker.barcode}
          width={isLarge ? 2.6 : 1.8}
          height={isLarge ? 74 : 40}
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
            isLarge ? "text-sm" : "text-[11px]"
          }`}
        >
          {sticker.barcode}
        </p>
      </div>

      {/* 3. Bottom Corner Row: Size (left corner) + MRP (right corner) */}
      {(cleanSize || showPrice) && (
        <div
          className={`flex w-full items-center gap-2 leading-none text-black ${
            cleanSize && showPrice
              ? "justify-between"
              : cleanSize
                ? "justify-start"
                : "justify-center"
          } ${isLarge ? "border-t border-neutral-200 pt-2" : "pt-0.5"}`}
        >
          {cleanSize && (
            <span
              className={`font-sans font-extrabold uppercase ${
                isLarge ? "text-sm" : "text-[11px]"
              }`}
            >
              Size: {cleanSize}
            </span>
          )}
          {showPrice && (
            <span
              className={`font-mono font-black tabular-nums ${
                isLarge ? "text-base" : "text-xs"
              }`}
            >
              MRP: {formatPrice(sticker.regularPrice)}
            </span>
          )}
        </div>
      )}
    </div>
  );
}
