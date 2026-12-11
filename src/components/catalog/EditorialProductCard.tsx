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

interface EditorialProductCardProps {
  product: Product;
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

export function EditorialProductCard({ product }: EditorialProductCardProps) {
  const { isWishlisted, toggleWishlist } = useCart();

  const [isImageHovered, setIsImageHovered] = useState(false);
  const [activeColorIdx, setActiveColorIdx] = useState(0);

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
  const hasSecondary = Boolean(secondaryImg && secondaryImg !== primaryImg);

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

  const handleImageMouseLeave = () => {
    setIsImageHovered(false);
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

  return (
    <article className="group relative flex min-w-0 flex-col bg-[#FFFFFF] lg:hover:z-20">
      {/* Crisp 1px Adidas-style desktop hover frame — zero layout shift */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -inset-[1px] z-30 hidden border border-[#111111] opacity-0 transition-opacity duration-150 ease-out lg:block lg:group-hover:opacity-100"
      />

      {/* Sharp Full-Bleed Portrait Image Canvas (Zero Inner Padding / Gray Borders) */}
      <div
        onMouseEnter={handleImageMouseEnter}
        onMouseLeave={handleImageMouseLeave}
        className="relative aspect-[4/5] w-full overflow-hidden rounded-none bg-[#F4F4F5] p-0"
      >
        {/* Minimal Top-Right Wishlist Button (40x40 touch target via pseudo-area) */}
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

        <Link
          href={productHref}
          aria-label={product.name}
          className="relative block h-full w-full focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-[#111111]"
        >
          {/* Primary Full-Bleed Image */}
          {primaryImg && (
            /* eslint-disable-next-line @next/next/no-img-element */
            <img
              src={primaryImg}
              alt={`${product.name}${hasMultipleColors && activeColor?.name ? ` — ${activeColor.name}` : ""}`}
              loading="lazy"
              decoding="async"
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
              className={`pointer-events-none absolute inset-0 h-full w-full object-cover object-center transition-opacity duration-200 ease-out ${
                !inStock ? "grayscale" : ""
              } ${isImageHovered ? "opacity-100" : "opacity-0"}`}
            />
          )}
        </Link>

        {/* Desktop Hover-Only Mini Color Thumbnail Strip (2+ Colors Only, Zero Layout Shift) */}
        {hasMultipleColors && (
          <div
            onMouseEnter={() => setIsImageHovered(false)}
            className="pointer-events-none absolute inset-x-0 bottom-0 z-20 hidden items-center gap-1 bg-[#FFFFFF] px-2 pt-1.5 pb-1 opacity-0 transition-opacity duration-150 ease-out lg:flex lg:group-hover:pointer-events-auto lg:group-hover:opacity-100"
          >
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
                  className={`relative h-9 w-9 shrink-0 overflow-hidden rounded-none border-b-2 bg-[#F4F4F5] transition-colors duration-150 focus-visible:outline-1 focus-visible:outline-[#111111] ${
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
                      className="h-full w-full object-contain object-center p-0.5"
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
        )}
      </div>

      {/* Mobile Compact Color Swatches (< lg) */}
      {hasMultipleColors && (
        <div className="flex items-center gap-1.5 px-1.5 pt-2 lg:hidden">
          {visibleColors.map((color, idx) => {
            const isSelected = idx === activeColorIdx;
            const thumbSrc = (color.images ?? []).find(Boolean) ?? "";
            return (
              <button
                key={`${product.id}-mobile-color-${color.name}-${idx}`}
                type="button"
                onClick={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  setActiveColorIdx(idx);
                }}
                aria-label={`Select color ${color.name}`}
                aria-pressed={isSelected}
                title={color.name}
                className={`relative h-5 w-5 shrink-0 overflow-hidden rounded-none border bg-[#F4F4F5] transition-colors duration-150 ${
                  isSelected
                    ? "border-[#111111] ring-1 ring-[#111111] ring-offset-1"
                    : "border-black/15"
                }`}
              >
                {thumbSrc ? (
                  /* eslint-disable-next-line @next/next/no-img-element */
                  <img
                    src={thumbSrc}
                    alt={color.name}
                    loading="lazy"
                    decoding="async"
                    className="h-full w-full object-contain object-center"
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
            <span className="font-sans text-[11px] text-[#767677] tabular-nums">
              +{overflowCount}
            </span>
          )}
        </div>
      )}

      {/* Clean Minimal 4-Line Metadata */}
      <div className="flex min-w-0 flex-1 flex-col px-2 pt-2.5 pb-3">
        {/* Line 1: Crisp Price */}
        <div className="flex flex-wrap items-baseline gap-x-1.5 font-sans tabular-nums">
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

        {/* Line 2: Clean Product Name */}
        <Link
          href={productHref}
          className="mt-1 line-clamp-1 font-sans text-[13px] leading-snug font-medium text-[#111111] transition-colors duration-150 hover:underline focus-visible:outline-2 focus-visible:outline-[#111111]"
        >
          {product.name}
        </Link>

        {/* Line 3: Muted Category / Gender Label */}
        <p className="mt-0.5 truncate font-sans text-[12px] leading-snug text-[#767677]">
          {formatCategoryGenderLine(product)}
        </p>

        {/* Line 4: Subtle Color Count / Status Micro-Label */}
        {metaLine4Parts.length > 0 && (
          <p className="mt-0.5 truncate font-sans text-[12px] leading-snug text-[#767677] tabular-nums">
            {metaLine4Parts.join(" · ")}
          </p>
        )}
      </div>
    </article>
  );
}
