"use client";

import { useState, type MouseEvent } from "react";
import Link from "next/link";
import { Heart } from "lucide-react";
import { formatPrice } from "@/src/config/store";
import type { Product } from "@/src/data/products";
import { useCart } from "@/src/context/CartContext";
import {
  getDiscountPercent,
  hasVisibleColorSwatches,
  isNewArrivalProduct,
  isProductInStock,
  type ProductWithStock,
} from "@/src/lib/catalog";
import {
  EditorialMetaReveal,
  EditorialPhotoReveal,
  StudioImageFallback,
} from "@/src/components/ui/EditorialCardReveal";

interface EditorialProductCardProps {
  product: Product;
  index?: number;
}

const MAX_VISIBLE_SWATCHES = 5;

function formatCategoryGenderLine(product: Product): string {
  const extended = product as ProductWithStock;
  const categoryLabel =
    extended.dbCategoryName?.trim() ||
    (product.category === "Jerseys" ? "Jerseys" : product.category);

  if (product.gender === "men") return `Men's ${categoryLabel}`;
  if (product.gender === "women") return `Women's ${categoryLabel}`;
  return `Unisex · ${categoryLabel}`;
}

export function EditorialProductCard({
  product,
  index = 0,
}: EditorialProductCardProps) {
  const { isWishlisted, toggleWishlist } = useCart();

  const [isImageHovered, setIsImageHovered] = useState(false);
  const [activeColorIdx, setActiveColorIdx] = useState(0);
  const [failedSrcs, setFailedSrcs] = useState<Record<string, boolean>>({});

  const inStock = isProductInStock(product);
  const discountPct = getDiscountPercent(product);
  const isNew = isNewArrivalProduct(product);
  const wishlisted = isWishlisted(product.id);

  const hasMultipleColors = hasVisibleColorSwatches(product.colors);
  const activeColor = product.colors[activeColorIdx] ?? product.colors[0];

  const activeColorImages = (activeColor?.images ?? []).filter(Boolean);
  const fallbackImages = (product.colors[0]?.images ?? []).filter(Boolean);
  const resolvedImages =
    activeColorImages.length > 0 ? activeColorImages : fallbackImages;

  const primaryImg = resolvedImages[0] ?? "";
  const secondaryImg = resolvedImages[1] ?? "";
  const primaryFailed = Boolean(primaryImg && failedSrcs[primaryImg]);
  const secondaryFailed = Boolean(secondaryImg && failedSrcs[secondaryImg]);
  const hasSecondary = Boolean(
    secondaryImg && secondaryImg !== primaryImg && !secondaryFailed && !primaryFailed
  );

  const productHref =
    hasMultipleColors && activeColor?.name
      ? `/product/${product.slug}?color=${encodeURIComponent(activeColor.name)}`
      : `/product/${product.slug}`;

  const handleWishlist = (e: MouseEvent<HTMLButtonElement>) => {
    e.preventDefault();
    e.stopPropagation();
    toggleWishlist(product.id);
  };

  const handleImageMouseEnter = () => {
    if (
      typeof window !== "undefined" &&
      window.matchMedia("(hover: hover) and (pointer: fine)").matches
    ) {
      setIsImageHovered(true);
    }
  };

  const visibleColors = product.colors.slice(0, MAX_VISIBLE_SWATCHES);
  const overflowCount = Math.max(
    0,
    product.colors.length - MAX_VISIBLE_SWATCHES
  );

  const microStatus = !inStock
    ? "Sold out"
    : isNew
      ? "New"
      : product.badge &&
          !product.badge.toLowerCase().includes("off") &&
          !product.badge.toLowerCase().includes("sale")
        ? product.badge
        : null;

  const metaLine4Parts = [
    hasMultipleColors ? `${product.colors.length} colors` : null,
    microStatus,
  ].filter(Boolean);

  const metadataBlock = (isSpacer: boolean) => (
    <div className="flex min-w-0 flex-col px-2 pt-2.5 pb-3">
      {/* Line 1: Crisp Price (Left) + Mobile-Only Real-Color Dots (Right, 0px Extra Height) */}
      <div className="flex items-center justify-between gap-1.5 font-sans tabular-nums">
        <div className="flex min-w-0 flex-wrap items-baseline gap-x-1.5">
          {product.originalPrice && product.originalPrice > product.price ? (
            <>
              <span className="text-[13.5px] font-semibold text-[#E11D2E]">
                {formatPrice(product.price)}
              </span>
              <span className="text-[12px] font-normal text-[#767677] line-through">
                {formatPrice(product.originalPrice)}
              </span>
              {discountPct && (
                <span className="text-[11px] font-medium text-[#E11D2E]">
                  -{discountPct}%
                </span>
              )}
            </>
          ) : (
            <span className="text-[13.5px] font-semibold text-[#111111]">
              {formatPrice(product.price)}
            </span>
          )}
        </div>

        {!isSpacer && hasMultipleColors && (
          <div
            role="group"
            aria-label={`Color options for ${product.name}`}
            className="flex shrink-0 items-center gap-1.5 lg:hidden"
          >
            {product.colors.slice(0, 4).map((color, idx) => {
              const isSelected = idx === activeColorIdx;
              return (
                <button
                  key={`${product.id}-mobile-dot-${color.name}-${idx}`}
                  type="button"
                  onClick={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    setIsImageHovered(false);
                    setActiveColorIdx(idx);
                  }}
                  aria-label={`Preview ${color.name}`}
                  aria-pressed={isSelected}
                  className={`relative flex h-3.5 w-3.5 items-center justify-center rounded-full transition-transform before:absolute before:-inset-1.5 before:content-[''] active:scale-90 ${
                    isSelected
                      ? "ring-[1.5px] ring-[#111111] ring-offset-1"
                      : ""
                  }`}
                >
                  <span
                    className="h-3 w-3 rounded-full border border-black/25"
                    style={{ backgroundColor: color.hex || "#111111" }}
                  />
                </button>
              );
            })}
            {product.colors.length > 4 && (
              <span className="font-sans text-[10px] leading-none font-medium text-[#767677]">
                +{product.colors.length - 4}
              </span>
            )}
          </div>
        )}
      </div>

      {/* Line 2: Clean Product Name */}
      {isSpacer ? (
        <span className="mt-1 line-clamp-1 font-sans text-[13px] leading-snug font-medium text-[#111111]">
          {product.name}
        </span>
      ) : (
        <Link
          href={productHref}
          className="mt-1 line-clamp-1 font-sans text-[13px] leading-snug font-medium text-[#111111] transition-colors duration-150 hover:underline focus-visible:outline-2 focus-visible:outline-[#111111]"
        >
          {product.name}
        </Link>
      )}

      {/* Line 3: Muted Category / Gender Label */}
      <p className="mt-0.5 truncate font-sans text-[12px] leading-snug text-[#767677]">
        {formatCategoryGenderLine(product)}
      </p>

      {/* Line 4: Subtle Color Count / Status Micro-Label */}
      <p className="mt-0.5 min-h-[16px] truncate font-sans text-[12px] leading-snug text-[#767677] tabular-nums">
        {metaLine4Parts.join(" · ")}
      </p>
    </div>
  );

  return (
    <div className="group relative min-w-0 lg:hover:z-30">
      {/* Desktop-only resting height spacer: locks grid cell height identically so hover extension causes 0px shift */}
      <div
        aria-hidden="true"
        className="pointer-events-none hidden flex-col select-none opacity-0 lg:flex"
      >
        <div className="aspect-[4/5] w-full" />
        {metadataBlock(true)}
      </div>

      {/* Floating Card Surface: transparent text area at rest; sharp 1px black bordered white card extending down on lg:hover */}
      <article className="relative flex min-w-0 flex-col border border-transparent bg-transparent transition-[background-color,border-color,box-shadow] duration-150 lg:absolute lg:inset-x-0 lg:top-0 lg:group-hover:border-[#111111] lg:group-hover:bg-[#FFFFFF] lg:group-hover:shadow-[0_14px_30px_rgba(0,0,0,0.09)]">
        {/* Sharp Full-Bleed Portrait Image Canvas (Zero Inner Padding / Gray Borders) */}
        <div
          onMouseEnter={handleImageMouseEnter}
          onMouseLeave={() => setIsImageHovered(false)}
          className="relative aspect-[4/5] w-full overflow-hidden rounded-none bg-[#ECEFF1] p-0"
        >
          {/* Minimal Top-Right Wishlist Button */}
          <button
            type="button"
            onClick={handleWishlist}
            aria-label={
              wishlisted
                ? `Remove ${product.name} from wishlist`
                : `Save ${product.name} to wishlist`
            }
            aria-pressed={wishlisted}
            className="absolute top-2 right-2 z-20 flex h-7 w-7 items-center justify-center rounded-none text-[#111111] transition-[transform,color] duration-150 ease-out before:absolute before:-inset-1.5 before:content-[''] hover:text-[#E11D2E] active:scale-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#111111]"
          >
            <Heart
              className={`h-4 w-4 transition-colors duration-150 ${
                wishlisted ? "text-[#E11D2E]" : ""
              }`}
              strokeWidth={1.7}
              fill={wishlisted ? "#E11D2E" : "none"}
            />
          </button>

          <EditorialPhotoReveal index={index}>
            <Link
              href={productHref}
              aria-label={product.name}
              className="relative block h-full w-full focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-[#111111]"
            >
              {/* Primary Full-Bleed Image (with broken-URL runtime fallback) */}
              {primaryImg && !primaryFailed ? (
                /* eslint-disable-next-line @next/next/no-img-element */
                <img
                  src={primaryImg}
                  alt={`${product.name}${hasMultipleColors && activeColor?.name ? ` — ${activeColor.name}` : ""}`}
                  loading="lazy"
                  decoding="async"
                  onError={() =>
                    setFailedSrcs((prev) => ({ ...prev, [primaryImg]: true }))
                  }
                  className={`h-full w-full object-cover object-center ${
                    !inStock ? "opacity-60 grayscale" : ""
                  } ${
                    hasSecondary
                      ? `transition-opacity duration-200 ease-out ${
                          isImageHovered ? "opacity-0" : "opacity-100"
                        }`
                      : `transition-transform duration-300 ease-out ${
                          isImageHovered ? "scale-[1.05]" : "scale-100"
                        }`
                  }`}
                />
              ) : (
                <StudioImageFallback label={product.category} />
              )}

              {/* Secondary Angle Image (Crossfade on Desktop Image Hover) */}
              {hasSecondary && (
                /* eslint-disable-next-line @next/next/no-img-element */
                <img
                  src={secondaryImg}
                  alt=""
                  aria-hidden="true"
                  loading="lazy"
                  decoding="async"
                  onError={() =>
                    setFailedSrcs((prev) => ({ ...prev, [secondaryImg]: true }))
                  }
                  className={`pointer-events-none absolute inset-0 h-full w-full object-cover object-center transition-opacity duration-200 ease-out ${
                    !inStock ? "grayscale" : ""
                  } ${isImageHovered ? "opacity-100" : "opacity-0"}`}
                />
              )}
            </Link>
          </EditorialPhotoReveal>
        </div>

        {/* Desktop Hover-Only Mini Color Strip: expands downward smoothly over row below (0px neighbor jump!) */}
        {hasMultipleColors && (
          <div
            onMouseEnter={() => setIsImageHovered(false)}
            className="hidden lg:grid lg:grid-rows-[0fr] lg:opacity-0 lg:transition-[grid-template-rows,opacity] lg:duration-200 lg:ease-out lg:group-hover:grid-rows-[1fr] lg:group-hover:opacity-100"
          >
            <div className="overflow-hidden">
              <div className="flex items-center gap-1 px-2 pt-2 pb-0.5">
                {visibleColors.map((color, idx) => {
                  const isSelected = idx === activeColorIdx;
                  const thumbSrc = (color.images ?? []).find(Boolean) ?? "";
                  return (
                    <button
                      key={`${product.id}-desktop-color-${color.name}-${idx}`}
                      type="button"
                      onMouseEnter={() => {
                        setIsImageHovered(false);
                        setActiveColorIdx(idx);
                      }}
                      onFocus={() => {
                        setIsImageHovered(false);
                        setActiveColorIdx(idx);
                      }}
                      onClick={(e) => {
                        e.preventDefault();
                        e.stopPropagation();
                        setActiveColorIdx(idx);
                      }}
                      aria-label={`Select color ${color.name}`}
                      aria-pressed={isSelected}
                      title={color.name}
                      className={`relative h-9 w-9 shrink-0 overflow-hidden rounded-none border-b-2 bg-[#ECEFF1] transition-colors duration-150 focus-visible:outline-1 focus-visible:outline-[#111111] ${
                        isSelected
                          ? "border-[#111111]"
                          : "border-transparent hover:border-[#767677]"
                      }`}
                    >
                      {thumbSrc ? (
                        /* eslint-disable-next-line @next/next/no-img-element */
                        <img
                          src={thumbSrc}
                          alt={color.name}
                          loading="lazy"
                          decoding="async"
                          className="h-full w-full object-cover object-center"
                        />
                      ) : (
                        <span
                          className="block h-full w-full"
                          style={{ backgroundColor: color.hex || "#111111" }}
                        />
                      )}
                    </button>
                  );
                })}
                {overflowCount > 0 && (
                  <span className="pl-0.5 font-sans text-[11px] font-medium text-[#767677] tabular-nums">
                    +{overflowCount}
                  </span>
                )}
              </div>
            </div>
          </div>
        )}

        <EditorialMetaReveal index={index}>
          {metadataBlock(false)}
        </EditorialMetaReveal>
      </article>
    </div>
  );
}
