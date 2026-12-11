"use client";

import { useMemo, useState, type MouseEvent } from "react";
import Link from "next/link";
import { motion, useReducedMotion } from "framer-motion";
import { Heart } from "lucide-react";
import { formatPrice } from "@/src/config/store";
import type { Product } from "@/src/data/products";
import { useCart } from "@/src/context/CartContext";
import { hasVisibleColorSwatches } from "@/src/lib/catalog";

interface ProductCardProps {
  product: Product;
}

interface MiniThumbOption {
  id: string;
  label: string;
  src: string;
  colorIdx: number;
}

function getCategoryDisplayLabel(category: Product["category"]): string {
  if (category === "Jerseys") return "Football Jerseys";
  return category;
}

export function ProductCard({ product }: ProductCardProps) {
  const shouldReduceMotion = useReducedMotion();
  const { isWishlisted, toggleWishlist } = useCart();

  const [selectedThumbIdx, setSelectedThumbIdx] = useState(0);
  const [hoveredThumbIdx, setHoveredThumbIdx] = useState<number | null>(null);
  const [isCardHovered, setIsCardHovered] = useState(false);

  const showColorSwatches = hasVisibleColorSwatches(product.colors);

  // Build 2–4 mini thumbnails only when product has 2+ real visible colors
  const miniThumbs = useMemo<MiniThumbOption[]>(() => {
    if (!showColorSwatches) return [];
    return product.colors.slice(0, 4).map((color, idx) => ({
      id: `color-${idx}-${color.name}`,
      label: color.name,
      src: color.images[0] ?? "",
      colorIdx: idx,
    }));
  }, [product.colors, showColorSwatches]);

  const activeThumbIdx = hoveredThumbIdx ?? selectedThumbIdx;
  const activeThumb = miniThumbs[activeThumbIdx] ?? miniThumbs[0];
  const activeColor =
    product.colors[activeThumb?.colorIdx ?? 0] ?? product.colors[0];

  const primaryImg = activeThumb?.src || activeColor?.images[0] || "";
  const secondAngleImg = activeColor?.images[1] ?? primaryImg;
  const showSecondAngle =
    isCardHovered &&
    hoveredThumbIdx === null &&
    selectedThumbIdx === 0 &&
    secondAngleImg !== primaryImg;

  const wishlisted = isWishlisted(product.id);
  const microTag = product.badge ?? "New";

  const handleWishlistClick = (e: MouseEvent<HTMLButtonElement>) => {
    e.preventDefault();
    e.stopPropagation();
    toggleWishlist(product.id);
  };

  const handleMiniThumbClick = (
    e: MouseEvent<HTMLButtonElement>,
    idx: number
  ) => {
    e.preventDefault();
    e.stopPropagation();
    setSelectedThumbIdx(idx);
    setHoveredThumbIdx(null);
  };

  const handleCardMouseEnter = () => {
    if (
      typeof window !== "undefined" &&
      window.matchMedia("(hover: hover) and (pointer: fine)").matches
    ) {
      setIsCardHovered(true);
    }
  };

  return (
    <Link
      href={
        showColorSwatches && activeColor?.name
          ? `/product/${product.slug}?color=${encodeURIComponent(activeColor.name)}`
          : `/product/${product.slug}`
      }
      onMouseEnter={handleCardMouseEnter}
      onMouseLeave={() => {
        setIsCardHovered(false);
        setHoveredThumbIdx(null);
      }}
      className="group relative flex min-w-0 flex-col rounded-none border border-transparent bg-[#FFFFFF] transition-colors duration-150 active:scale-[0.985] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#111111] [@media(hover:hover)]:hover:border-[#111111]"
    >
      {/* Sharp Full-Bleed Portrait Image Container (Zero Inner Padding / Gray Borders) */}
      <div className="relative aspect-[4/5] w-full overflow-hidden rounded-none bg-[#F4F4F5] p-0">
        {/* Top-Right Minimal Wishlist Heart Button (Crimson Pop Toggle) */}
        <motion.button
          type="button"
          whileTap={shouldReduceMotion ? undefined : { scale: 0.84 }}
          transition={{ type: "spring", stiffness: 520, damping: 22 }}
          onClick={handleWishlistClick}
          aria-label={
            wishlisted
              ? `Remove ${product.name} from wishlist`
              : `Add ${product.name} to wishlist`
          }
          aria-pressed={wishlisted}
          className="absolute top-2.5 right-2.5 z-20 flex h-8 w-8 items-center justify-center rounded-full bg-[#FFFFFF]/90 text-[#0A0A0A] transition-colors duration-150 hover:bg-[#FFFFFF] hover:text-[#E11D2E] focus-visible:outline-2 focus-visible:outline-[#0A0A0A] sm:top-3 sm:right-3 sm:h-9 sm:w-9"
        >
          <motion.span
            key={wishlisted ? "saved" : "unsaved"}
            initial={wishlisted && !shouldReduceMotion ? { scale: 0.7 } : false}
            animate={
              wishlisted && !shouldReduceMotion
                ? { scale: [0.7, 1.35, 0.92, 1] }
                : { scale: 1 }
            }
            transition={{ type: "spring", stiffness: 520, damping: 16 }}
            className="flex items-center justify-center"
          >
            <Heart
              className={`h-3.5 w-3.5 transition-colors sm:h-4 sm:w-4 ${
                wishlisted ? "text-[#E11D2E]" : ""
              }`}
              strokeWidth={1.75}
              fill={wishlisted ? "#E11D2E" : "none"}
            />
          </motion.span>
        </motion.button>

        {/* Primary Full-Bleed Variant Image */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={primaryImg}
          alt={
            showColorSwatches && activeColor?.name
              ? `${product.name} — ${activeColor.name}`
              : product.name
          }
          loading="lazy"
          decoding="async"
          className={`h-full w-full object-cover object-center ${
            secondAngleImg && secondAngleImg !== primaryImg
              ? `transition-opacity duration-200 ease-out ${
                  showSecondAngle ? "opacity-0" : "opacity-100"
                }`
              : `transition-transform duration-300 ease-out ${
                  isCardHovered ? "scale-[1.05]" : "scale-100"
                }`
          }`}
        />

        {/* 2nd-Angle Image Swap on Desktop Hover */}
        {secondAngleImg && secondAngleImg !== primaryImg && (
          /* eslint-disable-next-line @next/next/no-img-element */
          <img
            src={secondAngleImg}
            alt=""
            aria-hidden="true"
            loading="lazy"
            decoding="async"
            className={`pointer-events-none absolute inset-0 h-full w-full object-cover object-center transition-opacity duration-200 ease-out ${
              showSecondAngle ? "opacity-100" : "opacity-0"
            }`}
          />
        )}
      </div>

      {/* Adidas-Style Card Info Area (p-3) + Hover Mini-Thumbnail Strip */}
      <div className="flex min-w-0 flex-1 flex-col p-3">
        {/* Interactive Variant / Angle Mini-Thumbnail Strip (Desktop Hover Only) */}
        {miniThumbs.length > 1 && (
          <div className="mb-2 hidden h-9 items-center gap-1.5 opacity-0 transition-opacity duration-200 [@media(hover:hover)]:flex [@media(hover:hover)]:group-hover:opacity-100">
            {miniThumbs.map((thumb, idx) => {
              const isActive = idx === activeThumbIdx;
              return (
                <button
                  key={thumb.id}
                  type="button"
                  onMouseEnter={() => setHoveredThumbIdx(idx)}
                  onClick={(e) => handleMiniThumbClick(e, idx)}
                  aria-label={`Preview ${thumb.label}`}
                  className={`relative h-9 w-9 shrink-0 overflow-hidden bg-[#F5F5F5] border-b-2 transition-colors ${
                    isActive
                      ? "border-[#111111] opacity-100"
                      : "border-transparent opacity-75 hover:opacity-100"
                  }`}
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={thumb.src}
                    alt=""
                    loading="lazy"
                    decoding="async"
                    className="h-full w-full object-cover object-center"
                  />
                </button>
              );
            })}
          </div>
        )}

        {/* 1. Clean Sans Price */}
        <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5 tabular-nums">
          <span className="font-sans text-[15px] leading-snug font-semibold tracking-[-0.01em] text-[#111111]">
            {formatPrice(product.price)}
          </span>
          {product.originalPrice && (
            <span className="font-sans text-xs font-normal text-neutral-400 line-through">
              {formatPrice(product.originalPrice)}
            </span>
          )}
        </div>

        {/* 2. Clean Sans Product Title */}
        <h3 className="mt-1 line-clamp-1 font-sans text-[13.5px] font-medium text-[#111111] transition-colors duration-200 group-hover:text-[#E11D2E]">
          {product.name}
        </h3>

        {/* 3. Subtle Clean Sans Category Label */}
        <p className="mt-0.5 truncate font-sans text-[11.5px] font-normal text-[#737373]">
          {getCategoryDisplayLabel(product.category)}
        </p>

        {/* 4. Subtle Clean Sans Micro-Tag */}
        <p className="mt-1 font-sans text-[10px] font-semibold tracking-[0.08em] text-[#E11D2E] uppercase">
          {microTag}
        </p>
      </div>
    </Link>
  );
}
