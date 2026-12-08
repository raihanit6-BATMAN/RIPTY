"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  AnimatePresence,
  animate,
  motion,
  useMotionValue,
  useReducedMotion,
  useTransform,
  type PanInfo,
} from "framer-motion";
import { SlidersHorizontal, X } from "lucide-react";
import {
  STORE_CONFIG,
  formatPrice,
  getAllSubCategories,
  type StoreCategory,
} from "@/src/config/store";
import { PRODUCTS } from "@/src/data/products";
import { ProductCard } from "@/src/components/catalog/ProductCard";

type PriceRangeFilter = "all" | "under-2000" | "2000-4000" | "over-4000";
type SortOption = "newest" | "price-asc" | "price-desc";

const PRICE_TIERS = [
  { id: "all", label: "All Prices" },
  { id: "under-2000", label: `Under ${formatPrice(2000)}` },
  { id: "2000-4000", label: `${formatPrice(2000)} – ${formatPrice(4000)}` },
  { id: "over-4000", label: `Over ${formatPrice(4000)}` },
] as const;

const SORT_OPTIONS = [
  { id: "newest", label: "Newest" },
  { id: "price-asc", label: "Price: Low – High" },
  { id: "price-desc", label: "Price: High – Low" },
] as const;

interface MobileFilterSheetProps {
  priceFilter: PriceRangeFilter;
  sortBy: SortOption;
  activeFilterCount: number;
  resultCount: number;
  onSelectPrice: (tier: PriceRangeFilter) => void;
  onSelectSort: (opt: SortOption) => void;
  onReset: () => void;
  onClose: () => void;
}

function MobileFilterSheet({
  priceFilter,
  sortBy,
  activeFilterCount,
  resultCount,
  onSelectPrice,
  onSelectSort,
  onReset,
  onClose,
}: MobileFilterSheetProps) {
  const shouldReduceMotion = useReducedMotion();
  const dragY = useMotionValue(0);
  const backdropOpacity = useTransform(dragY, [0, 300], [1, 0]);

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

  const handleDragEnd = (
    _: MouseEvent | TouchEvent | PointerEvent,
    info: PanInfo
  ) => {
    if (info.offset.y > 90 || info.velocity.y > 450) {
      onClose();
    } else {
      animate(dragY, 0, {
        type: "spring",
        stiffness: 420,
        damping: 32,
        velocity: info.velocity.y,
      });
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Filter and sort products"
      className="fixed inset-0 z-50 md:hidden"
    >
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        transition={{ duration: 0.2 }}
        style={{ opacity: backdropOpacity }}
        onClick={onClose}
        className="fixed inset-0 bg-black/45 backdrop-blur-[2px]"
      />

      <motion.div
        drag={!shouldReduceMotion ? "y" : false}
        dragConstraints={{ top: 0 }}
        dragElastic={{ top: 0.05, bottom: 0.4 }}
        dragMomentum={false}
        onDragEnd={handleDragEnd}
        initial={shouldReduceMotion ? { opacity: 0 } : { y: "100%" }}
        animate={shouldReduceMotion ? { opacity: 1 } : { y: 0 }}
        exit={shouldReduceMotion ? { opacity: 0 } : { y: "100%" }}
        transition={
          shouldReduceMotion
            ? { duration: 0.16 }
            : { type: "spring", bounce: 0, duration: 0.36 }
        }
        style={{ y: dragY, touchAction: "pan-x" }}
        className="fixed inset-x-0 bottom-0 z-10 max-h-[85dvh] overflow-y-auto rounded-t-2xl border-t border-[#E5E5E5] bg-[#FFFFFF] px-5 pt-3 pb-[calc(1.25rem+env(safe-area-inset-bottom,0px))]"
      >
        {/* Drag Handle Pill */}
        <div className="mb-3 flex justify-center">
          <span className="h-1 w-10 rounded-full bg-[#D4D4D4]" />
        </div>

        {/* Sheet Header */}
        <div className="flex items-center justify-between border-b border-[#E5E5E5] pb-3.5">
          <h2 className="font-display text-lg font-bold tracking-tight text-[#111111] uppercase">
            Filter &amp; Sort
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close filter sheet"
            className="flex h-9 w-9 items-center justify-center rounded-full border border-[#E5E5E5] text-[#111111] active:scale-[0.94]"
          >
            <X className="h-4 w-4" strokeWidth={1.8} />
          </button>
        </div>

        {/* Filter Controls */}
        <div className="mt-5 space-y-6">
          <div>
            <p className="mb-2.5 font-mono text-[11px] font-semibold tracking-[0.12em] text-[#666666] uppercase">
              Price Range
            </p>
            <div className="grid grid-cols-2 gap-2">
              {PRICE_TIERS.map((tier) => (
                <button
                  key={tier.id}
                  type="button"
                  onClick={() => onSelectPrice(tier.id)}
                  className={`border px-3 py-2.5 font-sans text-xs font-medium transition-[border-color,background-color,color,transform] duration-150 active:scale-[0.97] ${
                    priceFilter === tier.id
                      ? "border-[#111111] bg-[#111111] text-[#FFFFFF]"
                      : "border-[#E5E5E5] bg-[#FFFFFF] text-[#111111]"
                  }`}
                >
                  {tier.label}
                </button>
              ))}
            </div>
          </div>

          <div>
            <p className="mb-2.5 font-mono text-[11px] font-semibold tracking-[0.12em] text-[#666666] uppercase">
              Sort By
            </p>
            <div className="flex flex-wrap gap-2">
              {SORT_OPTIONS.map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => onSelectSort(opt.id)}
                  className={`border px-3.5 py-2.5 font-sans text-xs font-medium transition-[border-color,background-color,color,transform] duration-150 active:scale-[0.97] ${
                    sortBy === opt.id
                      ? "border-[#111111] bg-[#111111] text-[#FFFFFF]"
                      : "border-[#E5E5E5] bg-[#FFFFFF] text-[#111111]"
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Sticky Footer CTA */}
        <div className="mt-7 flex items-center gap-2.5 border-t border-[#E5E5E5] pt-4">
          {activeFilterCount > 0 && (
            <button
              type="button"
              onClick={onReset}
              className="h-12 border border-[#E5E5E5] bg-[#FFFFFF] px-4 font-sans text-xs font-semibold text-[#111111] uppercase transition-transform active:scale-[0.97]"
            >
              Reset
            </button>
          )}
          <button
            type="button"
            onClick={onClose}
            className="h-12 flex-1 bg-[#111111] font-sans text-xs font-semibold tracking-[0.08em] text-[#FFFFFF] uppercase transition-transform active:scale-[0.97]"
          >
            Show {resultCount} {resultCount === 1 ? "Product" : "Products"}
          </button>
        </div>
      </motion.div>
    </div>
  );
}

interface ShopCatalogViewProps {
  /** `null` renders `/shop` (Shop All); a `StoreCategory` renders `/shop/[category]` */
  category: StoreCategory | null;
}

export function ShopCatalogView({ category }: ShopCatalogViewProps) {
  const shouldReduceMotion = useReducedMotion();
  const [activeSubCategory, setActiveSubCategory] = useState<string>("All");
  const [priceFilter, setPriceFilter] = useState<PriceRangeFilter>("all");
  const [sortBy, setSortBy] = useState<SortOption>("newest");
  const [isFilterOpen, setIsFilterOpen] = useState(false);

  const subCategories = useMemo(() => {
    if (!category) {
      return getAllSubCategories();
    }
    const catDef = STORE_CONFIG.categories.find((c) => c.id === category);
    return catDef ? [...catDef.subCategories] : [];
  }, [category]);

  // Preserve optional `?sub=` URL support (e.g. `/shop/sneakers?sub=Nike` from Navbar dropdown)
  useEffect(() => {
    const syncSubFromUrl = () => {
      const params = new URLSearchParams(window.location.search);
      const subParam = params.get("sub");
      if (
        subParam &&
        subCategories.some(
          (s) => s.id.toLowerCase() === subParam.trim().toLowerCase()
        )
      ) {
        const matched = subCategories.find(
          (s) => s.id.toLowerCase() === subParam.trim().toLowerCase()
        );
        setActiveSubCategory(matched ? matched.id : "All");
      } else {
        setActiveSubCategory("All");
      }
    };

    const rafId = window.requestAnimationFrame(syncSubFromUrl);
    window.addEventListener("popstate", syncSubFromUrl);
    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener("popstate", syncSubFromUrl);
    };
  }, [subCategories]);

  const filteredProducts = useMemo(() => {
    const base = PRODUCTS.filter((product) => {
      if (category && product.category !== category) {
        return false;
      }
      if (
        activeSubCategory !== "All" &&
        product.subCategory !== activeSubCategory
      ) {
        return false;
      }
      if (priceFilter === "under-2000" && product.price >= 2000) {
        return false;
      }
      if (
        priceFilter === "2000-4000" &&
        (product.price < 2000 || product.price > 4000)
      ) {
        return false;
      }
      if (priceFilter === "over-4000" && product.price <= 4000) {
        return false;
      }
      return true;
    });

    if (sortBy === "price-asc") {
      return [...base].sort((a, b) => a.price - b.price);
    }
    if (sortBy === "price-desc") {
      return [...base].sort((a, b) => b.price - a.price);
    }
    return base;
  }, [category, activeSubCategory, priceFilter, sortBy]);

  const activeFilterCount =
    (activeSubCategory !== "All" ? 1 : 0) +
    (priceFilter !== "all" ? 1 : 0) +
    (sortBy !== "newest" ? 1 : 0);

  const resetFilters = () => {
    setActiveSubCategory("All");
    setPriceFilter("all");
    setSortBy("newest");
  };

  return (
    <div className="w-full overflow-x-clip bg-[#FFFFFF] pb-[calc(5rem+env(safe-area-inset-bottom,0px))] text-[#111111] md:pb-28">
      {/* Breadcrumb Bar */}
      <div className="border-b border-[#E5E5E5] bg-[#FFFFFF]">
        <div className="mx-auto flex w-full max-w-[1680px] items-center gap-2 px-4 py-3.5 font-sans text-xs text-[#666666] md:px-8">
          <Link href="/" className="hover:text-[#111111] hover:underline">
            Home
          </Link>
          <span>/</span>
          {category ? (
            <>
              <Link
                href="/shop"
                className="hover:text-[#111111] hover:underline"
              >
                Shop
              </Link>
              <span>/</span>
              <span className="font-medium text-[#111111]">{category}</span>
            </>
          ) : (
            <span className="font-medium text-[#111111]">Shop All</span>
          )}
        </div>
      </div>

      {/* Main Container */}
      <div className="mx-auto w-full max-w-[1680px] px-4 pt-8 md:px-8 md:pt-12">
        {/* Clean Single Top Header Row: Title + Count (Left) | Main Category Tabs + Filter & Sort (Right) */}
        <div className="flex flex-col gap-5 border-b border-[#E5E5E5] pb-6 xl:flex-row xl:items-center xl:justify-between">
          <div className="flex flex-wrap items-baseline gap-3">
            <h1 className="font-display text-5xl leading-[0.9] font-black tracking-[-0.015em] text-[#0A0A0A] uppercase md:text-7xl">
              {category ? (
                <>
                  <span className="text-[#E11D2E]">DREEVV</span> {category}
                </>
              ) : (
                <>
                  SHOP <span className="text-[#E11D2E]">ALL</span>
                </>
              )}{" "}
              <span className="font-mono text-base font-bold text-[#E11D2E] tabular-nums md:text-xl">
                ({filteredProducts.length})
              </span>
            </h1>

            {activeSubCategory !== "All" && (
              <button
                type="button"
                onClick={() => setActiveSubCategory("All")}
                className="inline-flex items-center gap-1 border border-[#111111] bg-[#F4F4F4] px-2.5 py-1 font-sans text-xs font-semibold text-[#111111] transition-transform hover:bg-[#E5E5E5] active:scale-[0.97]"
              >
                <span>{activeSubCategory}</span>
                <X className="h-3 w-3" strokeWidth={2} />
              </button>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {/* Clean Main Category Tabs */}
            <nav
              aria-label="Shop categories"
              className="flex items-center gap-1.5 overflow-x-auto [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden"
            >
              <Link
                href="/shop"
                className={`shrink-0 border px-3.5 py-2 font-sans text-xs font-semibold tracking-tight uppercase transition-[border-color,background-color,color,transform] duration-150 active:scale-[0.97] ${
                  category === null
                    ? "border-[#111111] bg-[#111111] text-[#FFFFFF]"
                    : "border-[#E5E5E5] bg-[#FFFFFF] text-[#111111] hover:border-[#111111]"
                }`}
              >
                ALL
              </Link>
              {STORE_CONFIG.categories.map((cat) => {
                const isCurrent = category === cat.id;
                return (
                  <Link
                    key={cat.id}
                    href={`/shop/${cat.slug}`}
                    className={`shrink-0 border px-3.5 py-2 font-sans text-xs font-semibold tracking-tight uppercase transition-[border-color,background-color,color,transform] duration-150 active:scale-[0.97] ${
                      isCurrent
                        ? "border-[#111111] bg-[#111111] text-[#FFFFFF]"
                        : "border-[#E5E5E5] bg-[#FFFFFF] text-[#111111] hover:border-[#111111]"
                    }`}
                  >
                    {cat.label}
                  </Link>
                );
              })}
            </nav>

            {/* Filter & Sort Toggle */}
            <button
              type="button"
              onClick={() => setIsFilterOpen((prev) => !prev)}
              aria-expanded={isFilterOpen}
              className="inline-flex h-[34px] shrink-0 items-center gap-2 border border-[#111111] bg-[#FFFFFF] px-4 font-sans text-xs font-bold tracking-[0.08em] text-[#111111] uppercase transition-[background-color,color,transform] duration-150 hover:bg-[#111111] hover:text-[#FFFFFF] active:scale-[0.97]"
            >
              <span>FILTER &amp; SORT</span>
              {activeFilterCount > 0 && (
                <span className="font-mono text-[10px]">
                  ({activeFilterCount})
                </span>
              )}
              <SlidersHorizontal className="h-3.5 w-3.5" strokeWidth={1.8} />
            </button>
          </div>
        </div>

        {/* Desktop Expandable Filter & Sort Panel with Fluid Spring Reveal */}
        <div className="hidden md:block">
          <AnimatePresence initial={false}>
            {isFilterOpen && (
              <motion.div
                initial={
                  shouldReduceMotion
                    ? { opacity: 0 }
                    : { opacity: 0, height: 0 }
                }
                animate={
                  shouldReduceMotion
                    ? { opacity: 1 }
                    : { opacity: 1, height: "auto" }
                }
                exit={
                  shouldReduceMotion
                    ? { opacity: 0 }
                    : { opacity: 0, height: 0 }
                }
                transition={
                  shouldReduceMotion
                    ? { duration: 0.16 }
                    : { type: "spring", bounce: 0, duration: 0.34 }
                }
                className="overflow-hidden border-b border-[#E5E5E5] bg-[#FAFAFA]"
              >
                <div className="p-6">
                  <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
                    <div>
                      <p className="mb-2.5 font-mono text-[11px] font-semibold tracking-[0.12em] text-[#666666] uppercase">
                        Price Range
                      </p>
                      <div className="flex flex-wrap gap-1.5">
                        {PRICE_TIERS.map((tier) => (
                          <button
                            key={tier.id}
                            type="button"
                            onClick={() => setPriceFilter(tier.id)}
                            className={`border px-3 py-1.5 font-sans text-xs font-medium transition-[border-color,background-color,color,transform] duration-150 active:scale-[0.97] ${
                              priceFilter === tier.id
                                ? "border-[#111111] bg-[#111111] text-[#FFFFFF]"
                                : "border-[#E5E5E5] bg-[#FFFFFF] text-[#111111] hover:border-[#111111]"
                            }`}
                          >
                            {tier.label}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div>
                      <p className="mb-2.5 font-mono text-[11px] font-semibold tracking-[0.12em] text-[#666666] uppercase">
                        Sort By
                      </p>
                      <div className="flex flex-wrap gap-1.5">
                        {SORT_OPTIONS.map((opt) => (
                          <button
                            key={opt.id}
                            type="button"
                            onClick={() => setSortBy(opt.id)}
                            className={`border px-3 py-1.5 font-sans text-xs font-medium transition-[border-color,background-color,color,transform] duration-150 active:scale-[0.97] ${
                              sortBy === opt.id
                                ? "border-[#111111] bg-[#111111] text-[#FFFFFF]"
                                : "border-[#E5E5E5] bg-[#FFFFFF] text-[#111111] hover:border-[#111111]"
                            }`}
                          >
                            {opt.label}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>

                  {activeFilterCount > 0 && (
                    <div className="mt-4 flex justify-end border-t border-[#E5E5E5] pt-4">
                      <button
                        type="button"
                        onClick={resetFilters}
                        className="font-sans text-xs font-semibold text-[#111111] underline underline-offset-4 hover:opacity-75 active:scale-[0.97]"
                      >
                        Reset filters
                      </button>
                    </div>
                  )}
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Mobile Swipe-Down Filter & Sort Bottom Sheet */}
        <AnimatePresence>
          {isFilterOpen && (
            <MobileFilterSheet
              priceFilter={priceFilter}
              sortBy={sortBy}
              activeFilterCount={activeFilterCount}
              resultCount={filteredProducts.length}
              onSelectPrice={setPriceFilter}
              onSelectSort={setSortBy}
              onReset={resetFilters}
              onClose={() => setIsFilterOpen(false)}
            />
          )}
        </AnimatePresence>

        {/* 2-Column Mobile / 4-Column Desktop ProductCard Grid Directly Below the Clean Header Bar */}
        {filteredProducts.length > 0 ? (
          <div className="mt-6 grid grid-cols-2 gap-x-2.5 gap-y-6 md:mt-7 md:gap-x-3 md:gap-y-8 lg:grid-cols-4">
            {filteredProducts.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        ) : (
          <div className="mt-10 border border-[#E5E5E5] bg-[#FAFAFA] py-16 text-center">
            <p className="font-sans text-base font-semibold text-[#111111]">
              No items match your active filters.
            </p>
            <button
              type="button"
              onClick={resetFilters}
              className="mt-4 border border-[#111111] bg-[#111111] px-6 py-2.5 font-sans text-xs font-semibold text-[#FFFFFF] uppercase transition-transform active:scale-[0.97]"
            >
              Reset Filters
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
