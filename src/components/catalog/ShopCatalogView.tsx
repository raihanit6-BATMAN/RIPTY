"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { ArrowLeft, SlidersHorizontal, X } from "lucide-react";
import { formatPrice, type StoreCategory } from "@/src/config/store";
import type { Product } from "@/src/data/products";
import {
  DEFAULT_CATALOG_STATE,
  buildCatalogQueryString,
  filterAndSortCatalog,
  getAvailableSizes,
  getCatalogTitle,
  isNewArrivalProduct,
  isSaleProduct,
  matchesCategoryFilter,
  matchesGenderFilter,
  parseCatalogSearchParams,
  storeCategoryToFilter,
  type CatalogCategoryFilter,
  type CatalogCollectionFilter,
  type CatalogGenderFilter,
  type CatalogQueryState,
  type CatalogSortOption,
} from "@/src/lib/catalog";
import { EditorialProductCard } from "@/src/components/catalog/EditorialProductCard";

const EASE_OUT: [number, number, number, number] = [0.22, 1, 0.36, 1];

interface UnderlineTabSpec {
  id: string;
  label: string;
  category: CatalogCategoryFilter;
  collection: CatalogCollectionFilter;
  accent?: boolean;
}

const CANDIDATE_CATEGORY_TABS: readonly UnderlineTabSpec[] = [
  { id: "all", label: "All", category: "all", collection: "all" },
  { id: "sneakers", label: "Sneakers", category: "sneakers", collection: "all" },
  { id: "heels", label: "Heels", category: "heels", collection: "all" },
  { id: "slides", label: "Slides & Clogs", category: "slides", collection: "all" },
  { id: "boots", label: "Boots", category: "boots", collection: "all" },
  { id: "bags", label: "Bags", category: "bags", collection: "all" },
  {
    id: "riding-gear",
    label: "Riding Gear",
    category: "riding-gear",
    collection: "all",
  },
  {
    id: "accessories",
    label: "Accessories",
    category: "accessories",
    collection: "all",
  },
  { id: "clothing", label: "Clothing", category: "clothing", collection: "all" },
  { id: "jerseys", label: "Jerseys", category: "jerseys", collection: "all" },
  { id: "caps", label: "Caps", category: "caps", collection: "all" },
  { id: "new", label: "New", category: "all", collection: "new" },
  {
    id: "sale",
    label: "Sale",
    category: "all",
    collection: "sale",
    accent: true,
  },
];

const CATEGORY_FILTER_OPTIONS: readonly {
  id: CatalogCategoryFilter;
  label: string;
}[] = [
  { id: "all", label: "All Categories" },
  { id: "sneakers", label: "Sneakers" },
  { id: "heels", label: "Heels & Women's Footwear" },
  { id: "slides", label: "Slides & Clogs" },
  { id: "boots", label: "Boots" },
  { id: "bags", label: "Bags" },
  { id: "riding-gear", label: "Riding Gear" },
  { id: "accessories", label: "Accessories & Care" },
  { id: "clothing", label: "Clothing" },
  { id: "garments", label: "Garments" },
  { id: "jerseys", label: "Jerseys" },
  { id: "caps", label: "Caps" },
];

const GENDER_OPTIONS: readonly { id: CatalogGenderFilter; label: string }[] = [
  { id: "all", label: "All" },
  { id: "men", label: "Men" },
  { id: "women", label: "Women" },
  { id: "unisex", label: "Unisex" },
];

const QUICK_PRICE_RANGES: readonly {
  id: string;
  label: string;
  min: number | null;
  max: number | null;
}[] = [
  {
    id: "under-2000",
    label: `Under ${formatPrice(2000)}`,
    min: null,
    max: 2000,
  },
  {
    id: "2000-4000",
    label: `${formatPrice(2000)} – ${formatPrice(4000)}`,
    min: 2000,
    max: 4000,
  },
  {
    id: "over-4000",
    label: `Over ${formatPrice(4000)}`,
    min: 4000,
    max: null,
  },
];

const SORT_OPTIONS: readonly { id: CatalogSortOption; label: string }[] = [
  { id: "featured", label: "Featured" },
  { id: "newest", label: "Newest" },
  { id: "price-asc", label: "Price: Low to High" },
  { id: "price-desc", label: "Price: High to Low" },
];

interface EditorialSectionBanner {
  key: string;
  title: string;
  description: string;
  desktopImage: string;
  mobileImage: string;
  objectPosition?: string;
}

function resolveEditorialBanner(
  state: CatalogQueryState
): EditorialSectionBanner {
  if (state.collection === "sale") {
    return {
      key: "sale",
      title: "Archive Reductions",
      description:
        "Limited-time studio archive pricing across master-grade sneakers, slides, bags, and 3-point QC inspected footwear.",
      desktopImage: "/images/editorial/banner-sale.jpg",
      mobileImage: "/images/editorial/card-sale.jpg",
    };
  }

  if (state.collection === "new") {
    return {
      key: "new",
      title: "New Arrivals",
      description:
        "Discover our latest Drop 01 flagship landings — grail sneakers, women's heels, sculpted slides, bags, and riding gear.",
      desktopImage: "/images/flagship/banner-new-wide.jpg",
      mobileImage: "/images/flagship/card-new.jpg",
    };
  }

  if (state.category === "heels") {
    return {
      key: `heels-${state.gender}`,
      title: "Heels & Women's Footwear",
      description:
        "Satin slingback stilettos, sculptural heeled sandals, flat double-straps, and sharp pointed-toe ankle boots in EU 36–39.",
      desktopImage: "/images/flagship/banner-heels-wide.jpg",
      mobileImage: "/images/flagship/card-heels.jpg",
    };
  }

  if (state.category === "slides") {
    return {
      key: `slides-${state.gender}`,
      title: "Slides & Clogs",
      description:
        "Comfort-engineered LV Pool Pillow slides, Nike ReactX Rejuven8 & Calm, Crocs Echo clogs, and Adidas recovery silhouettes.",
      desktopImage: "/images/flagship/banner-slides-wide.jpg",
      mobileImage: "/images/flagship/card-slides.jpg",
    };
  }

  if (state.category === "boots") {
    return {
      key: `boots-${state.gender}`,
      title:
        state.gender === "women"
          ? "Women's Ankle Boots"
          : state.gender === "men"
            ? "Men's Boots"
            : "Boots",
      description:
        "Polished dark brown & black Chelsea boots, Western silhouettes, and pointed-toe patent & kitten-heel ankle boots.",
      desktopImage: "/images/flagship/banner-boots-wide.jpg",
      mobileImage: "/images/flagship/card-boots.jpg",
    };
  }

  if (state.category === "bags") {
    return {
      key: `bags-${state.gender}`,
      title:
        state.gender === "women"
          ? "Women's Side Bags"
          : state.gender === "men"
            ? "Men's Bags & Carry"
            : "Bags & Carry",
      description:
        "Designer Dior, Gucci & LV side bags alongside technical chest slings, gym duffles, and travel carry built for rotation.",
      desktopImage: "/images/flagship/banner-bags-wide.jpg",
      mobileImage: "/images/flagship/card-bags.jpg",
    };
  }

  if (state.category === "riding-gear") {
    return {
      key: `riding-${state.gender}`,
      title:
        state.gender === "women" ? "Women's Riding Gear" : "Riding Gear",
      description:
        "Alpinestars Level 2 protective riding jackets, armored riding pants, and carbon-knuckle moto gear built for the road.",
      desktopImage: "/images/editorial/banner-riding-gear.jpg",
      mobileImage: "/images/editorial/card-riding.jpg",
    };
  }

  if (state.category === "sneakers") {
    return {
      key: `sneakers-${state.gender}`,
      title:
        state.gender === "men"
          ? "Men's Sneakers"
          : state.gender === "women"
            ? "Women's Sneakers"
            : "Sneakers",
      description:
        "Travis Scott, Jordan, Yeezy, New Balance 9060 / 2002R, ASICS, Onitsuka Tiger & LV Trainers — 3-point QC inspected.",
      desktopImage: "/images/editorial/banner-sneakers.webp",
      mobileImage: "/images/editorial/banner-sneakers.webp",
    };
  }

  if (state.category === "jerseys") {
    return {
      key: `jerseys-${state.gender}`,
      title: "Football Jerseys",
      description:
        "Breathable jacquard-knit matchday club kits, ribbed heritage collars, and archival terrace silhouettes built for everyday styling.",
      desktopImage: "/images/editorial/banner-jerseys.webp",
      mobileImage: "/images/editorial/banner-jerseys.webp",
    };
  }

  if (state.category === "accessories" || state.category === "caps") {
    return {
      key: `accessories-${state.category}`,
      title:
        state.category === "caps" ? "Headwear & Caps" : "Accessories & Care",
      description:
        "Gucci, Coach & LV belts, structured headwear, sunglasses, and Foamzone / GNCE sneaker care cleaners.",
      desktopImage: "/images/editorial/banner-accessories.webp",
      mobileImage: "/images/editorial/banner-accessories.webp",
    };
  }

  if (state.category === "clothing" || state.category === "garments") {
    return {
      key: `clothing-${state.gender}`,
      title:
        state.gender === "men"
          ? "Men's Clothing"
          : state.gender === "women"
            ? "Women's Clothing"
            : "Coats, Hoodies & Tees",
      description:
        "480GSM heavyweight boxy fleece, structured matte technical outerwear, and 280GSM drop-shoulder tees designed to last.",
      desktopImage: "/images/editorial/banner-clothing.webp",
      mobileImage: "/images/editorial/banner-clothing.webp",
    };
  }

  if (state.gender === "men") {
    return {
      key: "men-all",
      title: "Men's Collection",
      description:
        "Grail sneakers, Chelsea boots, comfort slides, gym & chest bags, and Alpinestars Level 2 riding gear.",
      desktopImage: "/images/editorial/banner-men.jpg",
      mobileImage: "/images/flagship/card-men.jpg",
    };
  }

  if (state.gender === "women") {
    return {
      key: "women-all",
      title: "Women's Collection",
      description:
        "Satin stiletto pumps, ankle boots, unisex sneakers, designer side bags, and sculpted everyday slides.",
      desktopImage: "/images/editorial/banner-women.jpg",
      mobileImage: "/images/flagship/card-heels.jpg",
      objectPosition: "center 35%",
    };
  }

  return {
    key: state.gender === "unisex" ? "unisex-all" : "all-products",
    title:
      state.gender === "unisex" ? "Unisex Essentials" : "All Products",
    description:
      "Explore the complete DREEVV flagship lineup — sneakers, women's heels, slides, boots, bags, riding gear & care.",
    desktopImage: "/images/editorial/banner-all.webp",
    mobileImage: "/images/editorial/banner-all.webp",
  };
}

interface FilterPanelBodyProps {
  draft: CatalogQueryState;
  availableSizes: { clothing: string[]; sneakers: string[]; other: string[] };
  availableCategories: readonly { id: CatalogCategoryFilter; label: string }[];
  onSetSort: (sort: CatalogSortOption) => void;
  onSetGender: (gender: CatalogGenderFilter) => void;
  onSetCategory: (category: CatalogCategoryFilter) => void;
  onToggleSize: (size: string) => void;
  onSetPrice: (min: number | null, max: number | null) => void;
  onToggleInStock: () => void;
}

function FilterPanelBody({
  draft,
  availableSizes,
  availableCategories,
  onSetSort,
  onSetGender,
  onSetCategory,
  onToggleSize,
  onSetPrice,
  onToggleInStock,
}: FilterPanelBodyProps) {
  const activeQuickRange = QUICK_PRICE_RANGES.find(
    (r) => r.min === draft.minPrice && r.max === draft.maxPrice
  )?.id;

  return (
    <div className="flex-1 space-y-6 overflow-y-auto overscroll-contain px-5 py-5">
      {/* Sort By */}
      <div>
        <p className="mb-2.5 font-sans text-[11px] font-bold tracking-[0.12em] text-[#767677] uppercase">
          Sort By
        </p>
        <div className="grid grid-cols-2 gap-1.5">
          {SORT_OPTIONS.map((opt) => {
            const active = draft.sort === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => onSetSort(opt.id)}
                className={`h-10 border px-3 text-left font-sans text-[12.5px] font-medium transition-colors duration-150 ${
                  active
                    ? "border-[#111111] bg-[#111111] text-white"
                    : "border-black/15 bg-white text-[#111111] hover:border-[#111111]"
                }`}
              >
                {opt.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Gender */}
      <div>
        <p className="mb-2.5 font-sans text-[11px] font-bold tracking-[0.12em] text-[#767677] uppercase">
          Gender
        </p>
        <div className="grid grid-cols-4 gap-1.5">
          {GENDER_OPTIONS.map((opt) => {
            const active = draft.gender === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => onSetGender(opt.id)}
                className={`h-10 border font-sans text-[12.5px] font-medium transition-colors duration-150 ${
                  active
                    ? "border-[#111111] bg-[#111111] text-white"
                    : "border-black/15 bg-white text-[#111111] hover:border-[#111111]"
                }`}
              >
                {opt.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Category */}
      <div>
        <p className="mb-2.5 font-sans text-[11px] font-bold tracking-[0.12em] text-[#767677] uppercase">
          Category
        </p>
        <div className="grid grid-cols-2 gap-1.5">
          {availableCategories.map((opt) => {
            const active = draft.category === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => onSetCategory(opt.id)}
                className={`h-10 border px-3 text-left font-sans text-[12.5px] font-medium transition-colors duration-150 ${
                  active
                    ? "border-[#111111] bg-[#111111] text-white"
                    : "border-black/15 bg-white text-[#111111] hover:border-[#111111]"
                }`}
              >
                {opt.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Size Selector */}
      <div>
        <p className="mb-2.5 font-sans text-[11px] font-bold tracking-[0.12em] text-[#767677] uppercase">
          Size
        </p>

        {availableSizes.clothing.length > 0 && (
          <div className="mb-3">
            <p className="mb-1.5 font-sans text-xs font-medium text-[#767677]">
              Apparel
            </p>
            <div className="grid grid-cols-5 gap-1.5">
              {availableSizes.clothing.map((size) => {
                const active = draft.sizes.includes(size);
                return (
                  <button
                    key={size}
                    type="button"
                    onClick={() => onToggleSize(size)}
                    className={`h-10 border font-sans text-xs font-semibold tabular-nums transition-colors duration-150 ${
                      active
                        ? "border-[#111111] bg-[#111111] text-white"
                        : "border-black/15 bg-white text-[#111111] hover:border-[#111111]"
                    }`}
                  >
                    {size}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {availableSizes.sneakers.length > 0 && (
          <div className="mb-3">
            <p className="mb-1.5 font-sans text-xs font-medium text-[#767677]">
              Sneakers (EU)
            </p>
            <div className="grid grid-cols-6 gap-1.5">
              {availableSizes.sneakers.map((size) => {
                const active = draft.sizes.includes(size);
                return (
                  <button
                    key={size}
                    type="button"
                    onClick={() => onToggleSize(size)}
                    className={`h-10 border font-sans text-xs font-semibold tabular-nums transition-colors duration-150 ${
                      active
                        ? "border-[#111111] bg-[#111111] text-white"
                        : "border-black/15 bg-white text-[#111111] hover:border-[#111111]"
                    }`}
                  >
                    {size}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {availableSizes.other.length > 0 && (
          <div className="flex flex-wrap gap-1.5">
            {availableSizes.other.map((size) => {
              const active = draft.sizes.includes(size);
              return (
                <button
                  key={size}
                  type="button"
                  onClick={() => onToggleSize(size)}
                  className={`h-10 border px-3.5 font-sans text-xs font-semibold transition-colors duration-150 ${
                    active
                      ? "border-[#111111] bg-[#111111] text-white"
                      : "border-black/15 bg-white text-[#111111] hover:border-[#111111]"
                  }`}
                >
                  {size}
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Price Range */}
      <div>
        <p className="mb-2.5 font-sans text-[11px] font-bold tracking-[0.12em] text-[#767677] uppercase">
          Price Range (৳)
        </p>
        <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-3">
          {QUICK_PRICE_RANGES.map((range) => {
            const isSelected = activeQuickRange === range.id;
            return (
              <button
                key={range.id}
                type="button"
                onClick={() =>
                  isSelected
                    ? onSetPrice(null, null)
                    : onSetPrice(range.min, range.max)
                }
                className={`border px-3 py-2.5 font-sans text-xs font-medium tabular-nums transition-colors duration-150 ${
                  isSelected
                    ? "border-[#111111] bg-[#111111] text-white"
                    : "border-black/15 bg-white text-[#111111] hover:border-[#111111]"
                }`}
              >
                {range.label}
              </button>
            );
          })}
        </div>

        <div className="mt-3 grid grid-cols-2 gap-2">
          <label className="flex flex-col gap-1">
            <span className="font-sans text-[10px] font-semibold tracking-[0.1em] text-[#767677] uppercase">
              Min (৳)
            </span>
            <input
              type="number"
              min={0}
              inputMode="numeric"
              placeholder="0"
              value={draft.minPrice ?? ""}
              onChange={(e) => {
                const val = e.target.value.trim();
                onSetPrice(val ? Number(val) : null, draft.maxPrice);
              }}
              className="h-10 border border-black/15 bg-white px-3 font-sans text-sm text-[#111111] tabular-nums focus:border-[#111111] focus:outline-none"
            />
          </label>

          <label className="flex flex-col gap-1">
            <span className="font-sans text-[10px] font-semibold tracking-[0.1em] text-[#767677] uppercase">
              Max (৳)
            </span>
            <input
              type="number"
              min={0}
              inputMode="numeric"
              placeholder="Any"
              value={draft.maxPrice ?? ""}
              onChange={(e) => {
                const val = e.target.value.trim();
                onSetPrice(draft.minPrice, val ? Number(val) : null);
              }}
              className="h-10 border border-black/15 bg-white px-3 font-sans text-sm text-[#111111] tabular-nums focus:border-[#111111] focus:outline-none"
            />
          </label>
        </div>
      </div>

      {/* Availability Toggle */}
      <div className="flex items-center justify-between border-t border-black/10 pt-5">
        <div>
          <p className="font-sans text-sm font-semibold text-[#111111]">
            In Stock Only
          </p>
          <p className="font-sans text-xs text-[#767677]">
            Hide sold-out items
          </p>
        </div>

        <button
          type="button"
          role="switch"
          aria-checked={draft.inStockOnly}
          onClick={onToggleInStock}
          className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors duration-200 ${
            draft.inStockOnly ? "bg-[#111111]" : "bg-neutral-300"
          }`}
        >
          <span
            className={`inline-block h-4 w-4 rounded-full bg-white shadow-xs transition-transform duration-200 ${
              draft.inStockOnly ? "translate-x-6" : "translate-x-1"
            }`}
          />
        </button>
      </div>
    </div>
  );
}

interface FilterDrawerModalProps extends FilterPanelBodyProps {
  onReset: () => void;
  onApply: () => void;
  onClose: () => void;
  previewCount: number;
}

function FilterAndSortModal({
  draft,
  availableSizes,
  availableCategories,
  onSetSort,
  onSetGender,
  onSetCategory,
  onToggleSize,
  onSetPrice,
  onToggleInStock,
  onReset,
  onApply,
  onClose,
  previewCount,
}: FilterDrawerModalProps) {
  const prefersReducedMotion = useReducedMotion();

  useEffect(() => {
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", handleKey);
    };
  }, [onClose]);

  const bodyProps: FilterPanelBodyProps = {
    draft,
    availableSizes,
    availableCategories,
    onSetSort,
    onSetGender,
    onSetCategory,
    onToggleSize,
    onSetPrice,
    onToggleInStock,
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Filter and Sort"
      className="fixed inset-0 z-50"
    >
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        transition={{ duration: 0.18 }}
        onClick={onClose}
        aria-hidden="true"
        className="fixed inset-0 bg-black/45 backdrop-blur-[1px]"
      />

      {/* Desktop Right Slide-Over Drawer (lg+) */}
      <motion.aside
        initial={prefersReducedMotion ? { opacity: 0 } : { x: "100%" }}
        animate={prefersReducedMotion ? { opacity: 1 } : { x: 0 }}
        exit={prefersReducedMotion ? { opacity: 0 } : { x: "100%" }}
        transition={
          prefersReducedMotion
            ? { duration: 0.15 }
            : { duration: 0.26, ease: EASE_OUT }
        }
        className="fixed inset-y-0 right-0 z-10 hidden h-[100dvh] w-full max-w-md flex-col bg-[#FFFFFF] text-[#111111] shadow-[-16px_0_48px_rgba(0,0,0,0.16)] lg:flex"
      >
        <div className="flex items-center justify-between border-b border-black/10 px-5 py-4">
          <h2 className="font-sans text-base font-bold tracking-[0.04em] text-[#111111] uppercase">
            Filter &amp; Sort
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close filter and sort"
            className="flex h-9 w-9 items-center justify-center text-[#111111] transition-colors hover:bg-neutral-100 active:scale-95"
          >
            <X className="h-5 w-5" strokeWidth={1.8} />
          </button>
        </div>

        <FilterPanelBody {...bodyProps} />

        <div className="flex items-center gap-2.5 border-t border-black/10 bg-[#FAFAFA] px-5 py-4">
          <button
            type="button"
            onClick={onReset}
            className="h-11 border border-[#111111] bg-white px-5 font-sans text-xs font-semibold tracking-[0.08em] text-[#111111] uppercase transition-colors hover:bg-neutral-100 active:scale-[0.98]"
          >
            Clear All
          </button>
          <button
            type="button"
            onClick={onApply}
            className="h-11 flex-1 bg-[#111111] font-sans text-xs font-semibold tracking-[0.08em] text-white uppercase tabular-nums transition-colors hover:bg-[#E11D2E] active:scale-[0.98]"
          >
            Apply ({previewCount})
          </button>
        </div>
      </motion.aside>

      {/* Mobile Bottom Sheet (< lg) */}
      <motion.div
        initial={prefersReducedMotion ? { opacity: 0 } : { y: "100%" }}
        animate={prefersReducedMotion ? { opacity: 1 } : { y: 0 }}
        exit={prefersReducedMotion ? { opacity: 0 } : { y: "100%" }}
        transition={
          prefersReducedMotion
            ? { duration: 0.15 }
            : { duration: 0.26, ease: EASE_OUT }
        }
        className="fixed inset-x-0 bottom-0 z-10 flex max-h-[86dvh] flex-col bg-[#FFFFFF] text-[#111111] shadow-2xl lg:hidden"
      >
        <div className="flex flex-col items-center border-b border-black/10 px-5 pt-2.5 pb-3.5">
          <span className="mb-2.5 h-1 w-10 rounded-full bg-neutral-300" />
          <div className="flex w-full items-center justify-between">
            <h2 className="font-sans text-[15px] font-bold tracking-[0.04em] text-[#111111] uppercase">
              Filter &amp; Sort
            </h2>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close filter sheet"
              className="flex h-8 w-8 items-center justify-center text-[#111111] hover:bg-neutral-100"
            >
              <X className="h-4.5 w-4.5" strokeWidth={1.8} />
            </button>
          </div>
        </div>

        <FilterPanelBody {...bodyProps} />

        <div className="flex items-center gap-2.5 border-t border-black/10 bg-[#FFFFFF] px-5 pt-3.5 pb-[calc(1rem+env(safe-area-inset-bottom,0px))]">
          <button
            type="button"
            onClick={onReset}
            className="h-11 border border-[#111111] bg-white px-5 font-sans text-xs font-semibold tracking-[0.08em] text-[#111111] uppercase"
          >
            Clear
          </button>
          <button
            type="button"
            onClick={onApply}
            className="h-11 flex-1 bg-[#111111] font-sans text-xs font-semibold tracking-[0.08em] text-white uppercase tabular-nums active:bg-[#E11D2E]"
          >
            Apply ({previewCount})
          </button>
        </div>
      </motion.div>
    </div>
  );
}

interface ShopCatalogViewProps {
  /** `null` renders `/shop`; a `StoreCategory` renders `/shop/[category]` */
  category: StoreCategory | null;
  initialCategoryFilter?: CatalogCategoryFilter;
  initialCollection?: CatalogCollectionFilter;
  initialGender?: CatalogGenderFilter;
  initialProducts?: Product[];
}

export function ShopCatalogView({
  category,
  initialCategoryFilter,
  initialCollection,
  initialGender,
  initialProducts,
}: ShopCatalogViewProps) {
  const router = useRouter();
  const prefersReducedMotion = useReducedMotion();

  const allProducts = useMemo(
    () => initialProducts ?? [],
    [initialProducts]
  );

  const routeCategory: CatalogCategoryFilter =
    initialCategoryFilter ?? storeCategoryToFilter(category);
  const routeCollection: CatalogCollectionFilter = initialCollection ?? "all";
  const routeGender: CatalogGenderFilter = initialGender ?? "all";

  const [state, setState] = useState<CatalogQueryState>(() => ({
    ...DEFAULT_CATALOG_STATE,
    gender: routeGender,
    category: routeCategory,
    collection: routeCollection,
  }));

  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [drawerDraft, setDrawerDraft] = useState<CatalogQueryState>(state);

  // Hydrate & sync from browser URL query params (mount + popstate)
  useEffect(() => {
    const syncFromUrl = () => {
      const parsed = parseCatalogSearchParams(
        window.location.search,
        routeCategory,
        routeCollection,
        routeGender
      );
      setState(parsed);
    };

    syncFromUrl();
    window.addEventListener("popstate", syncFromUrl);
    return () => window.removeEventListener("popstate", syncFromUrl);
  }, [routeCategory, routeCollection, routeGender]);

  // Push filter changes cleanly to URL without triggering full page reload
  const updateStateAndUrl = useCallback(
    (updater: (prev: CatalogQueryState) => CatalogQueryState) => {
      setState((prev) => {
        const next = updater(prev);
        if (typeof window !== "undefined") {
          const qs = buildCatalogQueryString(next, routeCategory, routeGender);
          const nextUrl = `${window.location.pathname}${qs}`;
          window.history.replaceState(null, "", nextUrl);
        }
        return next;
      });
    },
    [routeCategory, routeGender]
  );

  const filteredProducts = useMemo(
    () => filterAndSortCatalog(allProducts, state),
    [allProducts, state]
  );

  const drawerPreviewCount = useMemo(
    () => filterAndSortCatalog(allProducts, drawerDraft).length,
    [allProducts, drawerDraft]
  );

  const availableSizes = useMemo(
    () => getAvailableSizes(allProducts),
    [allProducts]
  );

  // Build contextual underline tabs containing ONLY real categories present in DB for the active gender
  const visibleCategoryTabs = useMemo(() => {
    const genderScoped = allProducts.filter((p) =>
      matchesGenderFilter(p, state.gender)
    );

    return CANDIDATE_CATEGORY_TABS.filter((tab) => {
      if (tab.id === "all") return true;
      if (tab.collection === "new") {
        return genderScoped.some((p) => isNewArrivalProduct(p));
      }
      if (tab.collection === "sale") {
        return genderScoped.some((p) => isSaleProduct(p));
      }
      return genderScoped.some((p) => matchesCategoryFilter(p, tab.category));
    });
  }, [allProducts, state.gender]);

  // Real category options for the Filter & Sort drawer
  const availableCategoryOptions = useMemo(() => {
    return CATEGORY_FILTER_OPTIONS.filter((opt) => {
      if (opt.id === "all") return true;
      return allProducts.some((p) => matchesCategoryFilter(p, opt.id));
    });
  }, [allProducts]);

  const activeFilterCount =
    (state.gender !== "all" ? 1 : 0) +
    state.sizes.length +
    (state.minPrice !== null || state.maxPrice !== null ? 1 : 0) +
    (state.inStockOnly ? 1 : 0) +
    (state.sort !== "featured" ? 1 : 0);

  const activeChips = useMemo(() => {
    const chips: { id: string; label: string; onRemove: () => void }[] = [];

    if (state.gender !== "all") {
      const genderLabel =
        GENDER_OPTIONS.find((g) => g.id === state.gender)?.label ??
        state.gender;
      chips.push({
        id: `gender-${state.gender}`,
        label: genderLabel,
        onRemove: () => updateStateAndUrl((p) => ({ ...p, gender: "all" })),
      });
    }

    if (state.sub !== "All") {
      chips.push({
        id: `sub-${state.sub}`,
        label: state.sub,
        onRemove: () => updateStateAndUrl((p) => ({ ...p, sub: "All" })),
      });
    }

    for (const size of state.sizes) {
      chips.push({
        id: `size-${size}`,
        label: `Size ${size}`,
        onRemove: () =>
          updateStateAndUrl((p) => ({
            ...p,
            sizes: p.sizes.filter((s) => s !== size),
          })),
      });
    }

    if (state.minPrice !== null || state.maxPrice !== null) {
      const label =
        state.minPrice !== null && state.maxPrice !== null
          ? `${formatPrice(state.minPrice)} – ${formatPrice(state.maxPrice)}`
          : state.minPrice !== null
            ? `From ${formatPrice(state.minPrice)}`
            : `Up to ${formatPrice(state.maxPrice!)}`;
      chips.push({
        id: "price-range",
        label,
        onRemove: () =>
          updateStateAndUrl((p) => ({
            ...p,
            minPrice: null,
            maxPrice: null,
          })),
      });
    }

    if (state.inStockOnly) {
      chips.push({
        id: "in-stock",
        label: "In Stock Only",
        onRemove: () =>
          updateStateAndUrl((p) => ({ ...p, inStockOnly: false })),
      });
    }

    if (state.sort !== "featured") {
      const sortLabel =
        SORT_OPTIONS.find((o) => o.id === state.sort)?.label ?? state.sort;
      chips.push({
        id: `sort-${state.sort}`,
        label: sortLabel,
        onRemove: () =>
          updateStateAndUrl((p) => ({ ...p, sort: "featured" })),
      });
    }

    if (state.q.trim()) {
      chips.push({
        id: "search-q",
        label: `"${state.q.trim()}"`,
        onRemove: () => updateStateAndUrl((p) => ({ ...p, q: "" })),
      });
    }

    return chips;
  }, [state, updateStateAndUrl]);

  const handleResetAll = () => {
    updateStateAndUrl(() => ({
      ...DEFAULT_CATALOG_STATE,
      gender: routeGender,
      category: routeCategory,
      collection: routeCollection,
    }));
  };

  const openFilterModal = () => {
    setDrawerDraft(state);
    setIsDrawerOpen(true);
  };

  const handleBack = () => {
    if (typeof window !== "undefined" && window.history.length > 1) {
      router.back();
    } else {
      router.push("/");
    }
  };

  const catalogTitle = getCatalogTitle(state);
  const editorialBanner = useMemo(
    () => resolveEditorialBanner(state),
    [state]
  );

  // Build contextual breadcrumb segments (e.g., Home / Men / Sneakers)
  const breadcrumbSegments = useMemo(() => {
    const crumbs: { label: string; onClick?: () => void }[] = [];

    if (state.gender !== "all") {
      const genderLabel =
        state.gender === "men"
          ? "Men"
          : state.gender === "women"
            ? "Women"
            : "Unisex";
      crumbs.push({
        label: genderLabel,
        onClick:
          state.category !== "all" || state.collection !== "all"
            ? () =>
                updateStateAndUrl((p) => ({
                  ...p,
                  category: "all",
                  collection: "all",
                  sub: "All",
                }))
            : undefined,
      });
    }

    if (state.collection === "sale") {
      crumbs.push({ label: "Sale" });
    } else if (state.collection === "new") {
      crumbs.push({ label: "New Arrivals" });
    } else if (state.category !== "all") {
      const catLabel =
        CATEGORY_FILTER_OPTIONS.find((c) => c.id === state.category)?.label ??
        state.category;
      crumbs.push({ label: catLabel });
    } else if (crumbs.length === 0) {
      crumbs.push({ label: "Shop" });
    }

    return crumbs;
  }, [state.gender, state.category, state.collection, updateStateAndUrl]);

  return (
    <div className="w-full overflow-x-clip bg-[#F4F4F5] pb-[calc(5rem+env(safe-area-inset-bottom,0px))] text-[#111111] md:pb-24">
      {/* Full-Bleed Editorial Fashion Detail Hero Banner (Panoramic 4:1 / 2.33:1 Responsive Fit) */}
      <header
        aria-label={catalogTitle}
        className="relative h-[176px] w-full overflow-hidden bg-[#161618] sm:h-[245px] md:h-[290px] lg:h-[355px] xl:h-[385px]"
      >
        <AnimatePresence mode="popLayout" initial={false}>
          <motion.div
            key={editorialBanner.key}
            initial={prefersReducedMotion ? false : { opacity: 0, scale: 1.03 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={prefersReducedMotion ? undefined : { opacity: 0 }}
            transition={{ duration: 0.42, ease: EASE_OUT }}
            className="absolute inset-0 h-full w-full"
          >
            <picture className="block h-full w-full">
              <source
                media="(min-width: 640px)"
                srcSet={editorialBanner.desktopImage}
              />
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={editorialBanner.mobileImage}
                alt={editorialBanner.title}
                style={
                  editorialBanner.objectPosition
                    ? { objectPosition: editorialBanner.objectPosition }
                    : undefined
                }
                className="h-full w-full object-cover object-center"
              />
            </picture>
          </motion.div>
        </AnimatePresence>

        {/* Directional Editorial Scrim: keeps left copy razor-sharp while center/right studio products shine clearly */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-gradient-to-r from-black/68 via-black/28 to-transparent sm:from-black/70 sm:via-black/34 sm:to-black/10"
        />

        <div className="relative z-10 mx-auto flex h-full w-full max-w-[1680px] flex-col justify-between px-3.5 py-3 sm:px-8 sm:py-6 md:px-12 lg:py-8">
          {/* Top-Left Compact Breadcrumbs */}
          <nav
            aria-label="Breadcrumb"
            className="flex flex-wrap items-center gap-x-2 gap-y-1 font-sans text-[11.5px] text-white/80"
          >
            <button
              type="button"
              onClick={handleBack}
              className="mr-1.5 inline-flex items-center gap-1 font-medium text-white underline underline-offset-4 transition-colors hover:text-[#FF6B78]"
            >
              <ArrowLeft className="h-3.5 w-3.5" strokeWidth={1.8} />
              <span>Back</span>
            </button>

            <Link href="/" className="transition-colors hover:text-white">
              Home
            </Link>

            {breadcrumbSegments.map((seg, idx) => {
              const isLast = idx === breadcrumbSegments.length - 1;
              return (
                <span
                  key={`${seg.label}-${idx}`}
                  className="inline-flex items-center gap-2"
                >
                  <span aria-hidden="true" className="text-white/50">
                    /
                  </span>
                  {seg.onClick && !isLast ? (
                    <button
                      type="button"
                      onClick={seg.onClick}
                      className="transition-colors hover:text-white"
                    >
                      {seg.label}
                    </button>
                  ) : (
                    <span className={isLast ? "font-medium text-white" : ""}>
                      {seg.label}
                    </span>
                  )}
                </span>
              );
            })}
          </nav>

          {/* Left-Aligned Myriad-Style Editorial Title & Fashion Detail Description */}
          <div className="max-w-[520px] pb-0.5 sm:pb-3">
            <h1 className="font-sans text-[22px] leading-[1.12] font-light tracking-[-0.02em] text-white sm:text-[34px] lg:text-[40px]">
              {editorialBanner.title}
              <sup className="ml-1.5 align-super font-sans text-[11px] font-normal text-white/75 tabular-nums sm:ml-2 sm:text-[13px]">
                {filteredProducts.length}
              </sup>
            </h1>
            <p className="mt-1 line-clamp-2 max-w-[300px] font-sans text-[11.5px] leading-[1.45] font-normal text-white/88 sm:mt-2.5 sm:line-clamp-3 sm:max-w-none sm:text-[13.5px] sm:leading-[1.55]">
              {editorialBanner.description}
            </p>
          </div>
        </div>
      </header>

      <div className="mx-auto w-full max-w-[1680px] px-3 pt-4 sm:px-6 sm:pt-6 md:px-10">

        {/* Horizontal Underline Sub-Category Tabs + Right-Aligned Filter & Sort Button */}
        <div className="flex items-end justify-between gap-3 border-b border-black/10">
          <div
            role="tablist"
            aria-label="Category tabs"
            className="no-scrollbar -mb-px flex flex-1 items-center gap-5 overflow-x-auto sm:gap-7"
          >
            {visibleCategoryTabs.map((tab) => {
              const isActive =
                state.category === tab.category &&
                state.collection === tab.collection;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  onClick={() =>
                    updateStateAndUrl((prev) => ({
                      ...prev,
                      category: tab.category,
                      collection: tab.collection,
                      sub: "All",
                    }))
                  }
                  className={`relative shrink-0 border-b-2 pb-3 font-sans text-[13.5px] whitespace-nowrap transition-colors duration-150 ${
                    isActive
                      ? "border-[#111111] font-semibold text-[#111111]"
                      : tab.accent
                        ? "border-transparent font-medium text-[#E11D2E] hover:border-[#E11D2E]/50"
                        : "border-transparent font-medium text-[#767677] hover:text-[#111111]"
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>

          <div className="shrink-0 pb-2">
            <button
              type="button"
              onClick={openFilterModal}
              className="inline-flex h-9 items-center gap-2 rounded-none border border-[#111111] bg-[#FFFFFF] px-3.5 font-sans text-[12px] font-semibold tracking-[0.06em] text-[#111111] uppercase transition-colors duration-150 hover:bg-[#111111] hover:text-[#FFFFFF] active:scale-[0.98]"
            >
              <span>Filter &amp; Sort</span>
              <SlidersHorizontal className="h-3.5 w-3.5" strokeWidth={1.9} />
              {activeFilterCount > 0 && (
                <span className="flex h-4 min-w-4 items-center justify-center bg-[#E11D2E] px-1 font-sans text-[10px] leading-none font-bold text-white tabular-nums">
                  {activeFilterCount}
                </span>
              )}
            </button>
          </div>
        </div>

        {/* Active Filter Chips (Only when secondary filters are applied) */}
        {activeChips.length > 0 && (
          <div className="flex flex-wrap items-center gap-2 pt-3.5">
            {activeChips.map((chip) => (
              <button
                key={chip.id}
                type="button"
                onClick={chip.onRemove}
                className="inline-flex items-center gap-1.5 border border-black/15 bg-[#F4F4F5] px-2.5 py-1 font-sans text-[11.5px] font-medium text-[#111111] transition-colors hover:border-[#111111]"
              >
                <span>{chip.label}</span>
                <X className="h-3 w-3" strokeWidth={2} />
              </button>
            ))}

            <button
              type="button"
              onClick={handleResetAll}
              className="ml-1 font-sans text-[12px] font-medium text-[#767677] underline underline-offset-4 transition-colors hover:text-[#111111]"
            >
              Clear all
            </button>
          </div>
        )}

        {/* Ultra-Minimal Tight-Gap 4-Column Storefront Grid */}
        {filteredProducts.length > 0 ? (
          <div className="mt-5 grid grid-cols-2 gap-x-1.5 gap-y-4 md:mt-6 md:grid-cols-3 md:gap-x-2 md:gap-y-5 lg:grid-cols-4 lg:gap-x-1.5 lg:gap-y-5 xl:gap-x-2">
            {filteredProducts.map((product, idx) => (
              <EditorialProductCard
                key={product.id}
                product={product}
                index={idx}
              />
            ))}
          </div>
        ) : allProducts.length === 0 ? (
          <div className="mt-10 flex flex-col items-center justify-center border border-black/10 bg-[#FAFAFA] px-6 py-20 text-center">
            <p className="font-sans text-xl font-bold tracking-tight text-[#111111] uppercase">
              New Collection Coming Soon
            </p>
            <p className="mt-2 max-w-sm font-sans text-sm text-[#767677]">
              No active products are currently published in the store. Add
              products from the admin panel to display them here.
            </p>
            <Link
              href="/"
              className="mt-6 bg-[#111111] px-6 py-3 font-sans text-xs font-semibold tracking-[0.1em] text-white uppercase transition-colors hover:bg-[#E11D2E] active:scale-[0.98]"
            >
              Back to Home
            </Link>
          </div>
        ) : (
          <div className="mt-10 flex flex-col items-center justify-center border border-black/10 bg-[#FAFAFA] px-6 py-20 text-center">
            <p className="font-sans text-xl font-bold tracking-tight text-[#111111] uppercase">
              No Products Found
            </p>
            <p className="mt-2 max-w-sm font-sans text-sm text-[#767677]">
              No items match your active filters. Reset to browse the full
              DREEVV catalog.
            </p>
            <button
              type="button"
              onClick={handleResetAll}
              className="mt-6 bg-[#111111] px-6 py-3 font-sans text-xs font-semibold tracking-[0.1em] text-white uppercase transition-colors hover:bg-[#E11D2E] active:scale-[0.98]"
            >
              Reset Filters
            </button>
          </div>
        )}
      </div>

      {/* Unified Filter & Sort Modal (Desktop Slide-Over Drawer + Mobile Bottom Sheet) */}
      <AnimatePresence>
        {isDrawerOpen && (
          <FilterAndSortModal
            draft={drawerDraft}
            availableSizes={availableSizes}
            availableCategories={availableCategoryOptions}
            previewCount={drawerPreviewCount}
            onSetSort={(sort) =>
              setDrawerDraft((prev) => ({ ...prev, sort }))
            }
            onSetGender={(gender) =>
              setDrawerDraft((prev) => ({ ...prev, gender }))
            }
            onSetCategory={(cat) =>
              setDrawerDraft((prev) => ({
                ...prev,
                category: cat,
                collection: "all",
                sub: "All",
              }))
            }
            onToggleSize={(size) =>
              setDrawerDraft((prev) => ({
                ...prev,
                sizes: prev.sizes.includes(size)
                  ? prev.sizes.filter((s) => s !== size)
                  : [...prev.sizes, size],
              }))
            }
            onSetPrice={(minPrice, maxPrice) =>
              setDrawerDraft((prev) => ({ ...prev, minPrice, maxPrice }))
            }
            onToggleInStock={() =>
              setDrawerDraft((prev) => ({
                ...prev,
                inStockOnly: !prev.inStockOnly,
              }))
            }
            onReset={() =>
              setDrawerDraft({
                ...DEFAULT_CATALOG_STATE,
                gender: routeGender,
                category: routeCategory,
                collection: routeCollection,
              })
            }
            onApply={() => {
              updateStateAndUrl(() => drawerDraft);
              setIsDrawerOpen(false);
            }}
            onClose={() => setIsDrawerOpen(false)}
          />
        )}
      </AnimatePresence>
    </div>
  );
}
