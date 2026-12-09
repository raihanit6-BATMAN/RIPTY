"use client";

import { useState, type MouseEvent } from "react";
import Link from "next/link";
import { motion, useReducedMotion } from "framer-motion";
import { Heart } from "lucide-react";
import { formatPrice } from "@/src/config/store";
import type { Product } from "@/src/data/products";
import { useCart } from "@/src/context/CartContext";
import {
  getDiscountPercent,
  isNewArrivalProduct,
  isProductInStock,
} from "@/src/lib/catalog";

interface EditorialProductCardProps {
  product: Product;
}

const EASE_OUT: [number, number, number, number] = [0.22, 1, 0.36, 1];

export function EditorialProductCard({ product }: EditorialProductCardProps) {
  const prefersReducedMotion = useReducedMotion();
  const { isWishlisted, toggleWishlist } = useCart();

  const [isHovered, setIsHovered] = useState(false);

  const inStock = isProductInStock(product);
  const discountPct = getDiscountPercent(product);
  const isNew = isNewArrivalProduct(product);
  const wishlisted = isWishlisted(product.id);

  const activeColor = product.colors[0];
  const primaryImg = activeColor?.images[0] ?? "";
  const secondaryImg = activeColor?.images[1] ?? primaryImg;
  const hasSecondary = Boolean(secondaryImg && secondaryImg !== primaryImg);

  const handleWishlist = (e: MouseEvent<HTMLButtonElement>) => {
    e.preventDefault();
    e.stopPropagation();
    toggleWishlist(product.id);
  };

  const statusPill = !inStock
    ? { label: "SOLD OUT", className: "bg-[#0A0A0A]/85 text-white" }
    : discountPct
      ? { label: `SALE -${discountPct}%`, className: "bg-[#E11D2E] text-white" }
      : isNew
        ? { label: "NEW", className: "bg-[#0A0A0A] text-white" }
        : null;

  return (
    <article
      onMouseEnter={() => {
        if (
          typeof window !== "undefined" &&
          window.matchMedia("(hover: hover) and (pointer: fine)").matches
        ) {
          setIsHovered(true);
        }
      }}
      onMouseLeave={() => setIsHovered(false)}
      className="group relative flex min-w-0 flex-col bg-[#FFFFFF]"
    >
      {/* 3:4 Portrait Image Stage — 100% Clean (No Quick-Add / Size Overlays) */}
      <Link
        href={`/product/${product.slug}`}
        className="relative block aspect-[3/4] w-full overflow-hidden bg-[#F5F5F5] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#E11D2E]"
      >
        {/* Top-Left Status Pill (Only when relevant) */}
        {statusPill && (
          <span
            className={`pointer-events-none absolute top-2.5 left-2.5 z-20 px-2 py-0.5 font-sans text-[10px] leading-tight font-semibold tracking-[0.08em] uppercase sm:top-3 sm:left-3 ${statusPill.className}`}
          >
            {statusPill.label}
          </span>
        )}

        {/* Top-Right Wishlist Button */}
        <motion.button
          type="button"
          whileTap={prefersReducedMotion ? undefined : { scale: 0.86 }}
          transition={{ duration: 0.16, ease: EASE_OUT }}
          onClick={handleWishlist}
          aria-label={
            wishlisted
              ? `Remove ${product.name} from wishlist`
              : `Save ${product.name} to wishlist`
          }
          aria-pressed={wishlisted}
          className="absolute top-2.5 right-2.5 z-20 flex h-8 w-8 items-center justify-center rounded-full bg-[#FFFFFF]/90 text-[#0A0A0A] transition-colors duration-150 hover:bg-[#FFFFFF] hover:text-[#E11D2E] sm:top-3 sm:right-3"
        >
          <Heart
            className={`h-3.5 w-3.5 transition-colors sm:h-4 sm:w-4 ${
              wishlisted ? "text-[#E11D2E]" : ""
            }`}
            strokeWidth={1.8}
            fill={wishlisted ? "#E11D2E" : "none"}
          />
        </motion.button>

        {/* Primary Image */}
        {primaryImg && (
          /* eslint-disable-next-line @next/next/no-img-element */
          <img
            src={primaryImg}
            alt={`${product.name}${activeColor?.name ? ` — ${activeColor.name}` : ""}`}
            loading="lazy"
            decoding="async"
            className={`h-full w-full object-cover object-center transition-[transform,opacity] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] ${
              !inStock ? "opacity-65 grayscale" : ""
            } ${
              hasSecondary && isHovered
                ? "opacity-0"
                : isHovered
                  ? "scale-[1.04] opacity-100"
                  : "scale-100 opacity-100"
            }`}
          />
        )}

        {/* Secondary Angle Image on Desktop Hover */}
        {hasSecondary && (
          /* eslint-disable-next-line @next/next/no-img-element */
          <img
            src={secondaryImg}
            alt=""
            aria-hidden="true"
            loading="lazy"
            decoding="async"
            className={`pointer-events-none absolute inset-0 h-full w-full object-cover object-center transition-[transform,opacity] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] ${
              !inStock ? "grayscale" : ""
            } ${
              isHovered
                ? "scale-[1.03] opacity-100"
                : "scale-100 opacity-0"
            }`}
          />
        )}
      </Link>

      {/* Crisp Editorial Metadata Below */}
      <div className="flex min-w-0 flex-1 flex-col pt-3">
        <p className="truncate font-sans text-[10.5px] font-medium tracking-[0.08em] text-[#737373] uppercase">
          {product.category === "Jerseys" ? "Football Jerseys" : product.category}
          {product.subCategory ? ` / ${product.subCategory}` : ""}
        </p>

        <Link
          href={`/product/${product.slug}`}
          className="mt-1 line-clamp-1 font-sans text-[13.5px] font-medium text-[#111111] transition-colors duration-150 hover:text-[#E11D2E] focus-visible:outline-2 focus-visible:outline-[#E11D2E]"
        >
          {product.name}
        </Link>

        <div className="mt-1 flex flex-wrap items-baseline gap-x-2 tabular-nums">
          <span className="font-sans text-[14px] font-semibold text-[#111111]">
            {formatPrice(product.price)}
          </span>
          {product.originalPrice && product.originalPrice > product.price && (
            <span className="font-sans text-xs font-normal text-neutral-400 line-through">
              {formatPrice(product.originalPrice)}
            </span>
          )}
        </div>
      </div>
    </article>
  );
}
