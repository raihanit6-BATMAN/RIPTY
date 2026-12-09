"use client";

import { formatPrice } from "@/src/config/store";
import { BarcodeSvg } from "@/src/components/admin/BarcodeSvg";

export interface PrintableSticker {
  unitId: string;
  variantId: string;
  productName: string;
  variantLabel: string;
  serialNumber: number;
  barcode: string;
  printedAt: string | null;
  regularPrice: number;
  salePrice: number | null;
}

export function StickerLabel({
  sticker,
  showPrice,
  size = "compact",
}: {
  sticker: PrintableSticker;
  showPrice: boolean;
  size?: "compact" | "thermal" | "large";
}) {
  const isLarge = size === "large";
  const isThermal = size === "thermal";

  return (
    <div
      className={`flex flex-col items-center justify-between overflow-hidden bg-white text-center text-black ${
        isLarge
          ? "w-full rounded-2xl border-2 border-[#111111] px-5 py-4 shadow-sm"
          : isThermal
            ? "w-full max-w-[260px] rounded-xl border border-neutral-300 px-3 py-2.5 shadow-2xs"
            : "h-full w-full rounded-lg border border-dashed border-neutral-300 px-2 py-1.5"
      }`}
    >
      {/* 1. Top Brand + Product Info */}
      <div className="w-full min-w-0 leading-none">
        <p
          className={`font-brand font-extrabold tracking-tight text-black uppercase ${
            isLarge ? "text-sm" : isThermal ? "text-[11px]" : "text-[9px]"
          }`}
        >
          DREEVV
        </p>
        <p
          className={`mt-0.5 truncate font-sans font-bold text-black ${
            isLarge ? "text-sm" : isThermal ? "text-[11px]" : "text-[9px]"
          }`}
        >
          {sticker.productName}
        </p>
        <p
          className={`truncate font-mono text-neutral-600 ${
            isLarge ? "text-xs" : isThermal ? "text-[10px]" : "text-[8px]"
          }`}
        >
          {sticker.variantLabel}
        </p>
      </div>

      {/* 2. Full-Width Crisp Code-128 Barcode + Tight Serial Text */}
      <div
        className={`flex w-full flex-col items-center bg-white ${
          isLarge ? "my-3" : "my-1"
        }`}
      >
        <BarcodeSvg
          value={sticker.barcode}
          width={isLarge ? 2.6 : isThermal ? 1.8 : 1.5}
          height={isLarge ? 74 : isThermal ? 40 : 30}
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
            isLarge ? "text-sm" : isThermal ? "text-[11px]" : "text-[9px]"
          }`}
        >
          {sticker.barcode}
        </p>
      </div>

      {/* 3. Bottom MRP Row — Strictly Inside Sticker Border */}
      {showPrice && (
        <p
          className={`w-full truncate font-mono leading-none font-black text-black tabular-nums ${
            isLarge
              ? "border-t border-neutral-200 pt-2 text-base"
              : isThermal
                ? "text-xs"
                : "text-[10px]"
          }`}
        >
          MRP: {formatPrice(sticker.regularPrice)}
        </p>
      )}
    </div>
  );
}
