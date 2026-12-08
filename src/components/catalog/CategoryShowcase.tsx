"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  ChevronLeft,
  ChevronRight,
  SlidersHorizontal,
  X,
} from "lucide-react";
import {
  STORE_CONFIG,
  formatPrice,
  getAllSubCategories,
} from "@/src/config/store";
import { PRODUCTS } from "@/src/data/products";
import { ProductCard } from "@/src/components/catalog/ProductCard";
import {
  CATALOG_SELECT_EVENT,
  consumePendingCatalogSelection,
  type CatalogCategoryTarget,
  type CatalogNavigationPayload,
} from "@/src/lib/catalogNavigation";

type PriceRangeFilter = "all" | "under-2000" | "2000-4000" | "over-4000";
type SortOption = "newest" | "price-asc" | "price-desc";

const CATEGORY_TABS: readonly {
  id: CatalogCategoryTarget;
  label: string;
}[] = [
  { id: "All", label: "Shop All" },
  { id: "Sneakers", label: "Sneakers" },
  { id: "Garments", label: "Garments" },
  { id: "Caps", label: "Caps" },
  { id: "Accessories", label: "Accessories" },
];

const VALID_CATEGORIES = new Set<string>([
  "All",
  "Sneakers",
  "Garments",
  "Caps",
  "Accessories",
]);

const HASH_TO_CATEGORY: Record<string, CatalogCategoryTarget> = {
  "#catalog": "All",
  "#shop-all": "All",
  "#sneakers": "Sneakers",
  "#garments": "Garments",
  "#caps": "Caps",
  "#accessories": "Accessories",
};

export function CategoryShowcase() {
  const [activeCategory, setActiveCategory] =
    useState<CatalogCategoryTarget>("All");
  const [activeSubCategory, setActiveSubCategory] = useState<string>("All");
  const [priceFilter, setPriceFilter] = useState<PriceRangeFilter>("all");
  const [sortBy, setSortBy] = useState<SortOption>("newest");
  const [isFilterOpen, setIsFilterOpen] = useState(false);

  // Horizontal Sub-Category Slider & Custom 2px Scrollbar State
  const sliderRef = useRef<HTMLDivElement>(null);
  const [thumbStyle, setThumbStyle] = useState({
    widthPercent: 30,
    leftPercent: 0,
  });
  const [canScrollPrev, setCanScrollPrev] = useState(false);
  const [canScrollNext, setCanScrollNext] = useState(true);

  // Sync cross-page Navbar clicks, URL ?category=&sub=, and #hash anchors
  useEffect(() => {
    const syncFromLocationOrPending = () => {
      const pending = consumePendingCatalogSelection();
      if (pending) {
        setActiveCategory(pending.category);
        setActiveSubCategory(pending.subCategory ?? "All");
        setPriceFilter("all");
        const el = document.getElementById("catalog");
        if (el) {
          window.setTimeout(() => {
            el.scrollIntoView({ behavior: "smooth", block: "start" });
          }, 60);
        }
        return;
      }

      const params = new URLSearchParams(window.location.search);
      const queryCat = params.get("category");
      const querySub = params.get("sub");

      if (queryCat && VALID_CATEGORIES.has(queryCat)) {
        setActiveCategory(queryCat as CatalogCategoryTarget);
        setActiveSubCategory(querySub || "All");
        if (window.location.hash === "#catalog") {
          const el = document.getElementById("catalog");
          el?.scrollIntoView({ behavior: "smooth", block: "start" });
        }
        return;
      }

      const hash = window.location.hash.toLowerCase();
      const mapped = HASH_TO_CATEGORY[hash];
      if (mapped) {
        setActiveCategory(mapped);
        setActiveSubCategory("All");
      }
    };

    const handleCustomSelect = (event: Event) => {
      const custom = event as CustomEvent<CatalogNavigationPayload>;
      if (!custom.detail) return;
      setActiveCategory(custom.detail.category);
      setActiveSubCategory(custom.detail.subCategory ?? "All");
      setPriceFilter("all");
    };

    const rafId = window.requestAnimationFrame(syncFromLocationOrPending);
    window.addEventListener(CATALOG_SELECT_EVENT, handleCustomSelect);
    window.addEventListener("hashchange", syncFromLocationOrPending);
    window.addEventListener("popstate", syncFromLocationOrPending);

    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener(CATALOG_SELECT_EVENT, handleCustomSelect);
      window.removeEventListener("hashchange", syncFromLocationOrPending);
      window.removeEventListener("popstate", syncFromLocationOrPending);
    };
  }, []);

  const visibleSubCategories = useMemo(() => {
    if (activeCategory === "All") {
      return getAllSubCategories();
    }
    const found = STORE_CONFIG.categories.find((c) => c.id === activeCategory);
    return found ? [...found.subCategories] : [];
  }, [activeCategory]);

  const updateSliderMetrics = useCallback(() => {
    const el = sliderRef.current;
    if (!el) return;

    const { scrollLeft, scrollWidth, clientWidth } = el;
    if (scrollWidth <= clientWidth + 2) {
      setThumbStyle({ widthPercent: 100, leftPercent: 0 });
      setCanScrollPrev(false);
      setCanScrollNext(false);
      return;
    }

    const ratio = clientWidth / scrollWidth;
    const widthPercent = Math.max(ratio * 100, 14);
    const maxScroll = scrollWidth - clientWidth;
    const scrollProgress = Math.min(Math.max(scrollLeft / maxScroll, 0), 1);
    const leftPercent = scrollProgress * (100 - widthPercent);

    setThumbStyle({ widthPercent, leftPercent });
    setCanScrollPrev(scrollLeft > 4);
    setCanScrollNext(scrollLeft < maxScroll - 4);
  }, []);

  useEffect(() => {
    const el = sliderRef.current;
    if (!el) return;

    el.scrollTo({ left: 0 });
    const rafId = window.requestAnimationFrame(updateSliderMetrics);

    const observer = new ResizeObserver(() => {
      updateSliderMetrics();
    });
    observer.observe(el);

    return () => {
      window.cancelAnimationFrame(rafId);
      observer.disconnect();
    };
  }, [visibleSubCategories, updateSliderMetrics]);

  const scrollSliderBy = (direction: -1 | 1) => {
    const el = sliderRef.current;
    if (!el) return;
    const amount = Math.max(el.clientWidth * 0.72, 320) * direction;
    el.scrollBy({ left: amount, behavior: "smooth" });
  };

  const filteredProducts = useMemo(() => {
    const base = PRODUCTS.filter((product) => {
      if (activeCategory !== "All" && product.category !== activeCategory) {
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
  }, [activeCategory, activeSubCategory, priceFilter, sortBy]);

  const activeFilterCount =
    (activeSubCategory !== "All" ? 1 : 0) +
    (priceFilter !== "all" ? 1 : 0) +
    (sortBy !== "newest" ? 1 : 0);

  const handleCategorySelect = (tab: CatalogCategoryTarget) => {
    setActiveCategory(tab);
    setActiveSubCategory("All");
  };

  const resetFilters = () => {
    setActiveSubCategory("All");
    setPriceFilter("all");
    setSortBy("newest");
  };

  return (
    <section
      id="catalog"
      aria-labelledby="catalog-showcase-heading"
      className="relative w-full scroll-mt-20 border-b border-[#E5E5E5] bg-[#FFFFFF] py-16 text-[#111111] md:py-24"
    >
      {/* Anchor aliases matching Hero CTA & direct category hashes */}
      <div id="shop-all" className="absolute -top-20" aria-hidden="true" />
      <div id="sneakers" className="absolute -top-20" aria-hidden="true" />
      <div id="garments" className="absolute -top-20" aria-hidden="true" />
      <div id="caps" className="absolute -top-20" aria-hidden="true" />
      <div id="accessories" className="absolute -top-20" aria-hidden="true" />

      {/* Full-Viewport Luxury Retail Width (max-w-[1680px] px-4 md:px-8) */}
      <div className="mx-auto w-full max-w-[1680px] px-4 md:px-8">
        {/* Section Title + Category Tabs */}
        <div className="flex flex-col gap-6 border-b border-[#E5E5E5] pb-6 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <p className="font-mono text-[11px] font-medium tracking-[0.14em] text-[#666666] uppercase">
              DREEVV CATALOG
            </p>
            <h2
              id="catalog-showcase-heading"
              className="mt-2 font-display text-3xl leading-none font-black tracking-[-0.03em] text-[#111111] uppercase md:text-4xl"
            >
              {activeCategory === "All" ? "SHOP ALL ROTATION" : activeCategory}
            </h2>
          </div>

          {/* Unified Category Tabs */}
          <div
            role="tablist"
            aria-label="Store categories"
            className="flex items-center gap-2 overflow-x-auto [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden"
          >
            {CATEGORY_TABS.map((tab) => {
              const isSelected = activeCategory === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={isSelected}
                  onClick={() => handleCategorySelect(tab.id)}
                  className={`shrink-0 border px-4 py-2 font-sans text-xs font-semibold tracking-tight uppercase transition-colors duration-150 sm:px-5 ${
                    isSelected
                      ? "border-[#111111] bg-[#111111] text-[#FFFFFF]"
                      : "border-[#E5E5E5] bg-[#FFFFFF] text-[#111111] hover:border-[#111111]"
                  } focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#111111]`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Top Sub-Category Horizontal Slider (Adidas-Inspired) */}
        <div className="mt-8">
          <div className="mb-3 flex items-center justify-between">
            <span className="font-sans text-xs font-semibold tracking-[0.08em] text-[#666666] uppercase">
              Browse by Sub-Category
            </span>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => scrollSliderBy(-1)}
                disabled={!canScrollPrev}
                aria-label="Scroll sub-categories left"
                className="flex h-9 w-9 items-center justify-center border border-[#E5E5E5] bg-[#FFFFFF] text-[#111111] transition-colors duration-150 hover:border-[#111111] disabled:cursor-not-allowed disabled:opacity-30"
              >
                <ChevronLeft className="h-4 w-4" strokeWidth={1.8} />
              </button>
              <button
                type="button"
                onClick={() => scrollSliderBy(1)}
                disabled={!canScrollNext}
                aria-label="Scroll sub-categories right"
                className="flex h-9 w-9 items-center justify-center border border-[#E5E5E5] bg-[#FFFFFF] text-[#111111] transition-colors duration-150 hover:border-[#111111] disabled:cursor-not-allowed disabled:opacity-30"
              >
                <ChevronRight className="h-4 w-4" strokeWidth={1.8} />
              </button>
            </div>
          </div>

          {/* Horizontal Scrollable Strip */}
          <div
            ref={sliderRef}
            onScroll={updateSliderMetrics}
            className="flex gap-3 overflow-x-auto pb-5 [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden"
          >
            {visibleSubCategories.map((sub) => {
              const isSubActive = activeSubCategory === sub.id;
              return (
                <button
                  key={`${sub.category}-${sub.id}`}
                  type="button"
                  onClick={() =>
                    setActiveSubCategory((prev) =>
                      prev === sub.id ? "All" : sub.id
                    )
                  }
                  aria-pressed={isSubActive}
                  className={`group relative flex w-[250px] shrink-0 flex-col bg-[#F4F4F4] text-left transition-colors duration-150 sm:w-[320px] md:w-[390px] lg:w-[440px] ${
                    isSubActive
                      ? "border border-[#111111]"
                      : "border border-transparent hover:border-[#111111]"
                  } focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#111111]`}
                >
                  <div className="relative aspect-[16/10] w-full overflow-hidden bg-[#F4F4F4]">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={sub.image}
                      alt={sub.label}
                      loading="lazy"
                      decoding="async"
                      className="h-full w-full object-cover object-center transition-transform duration-300 ease-out group-hover:scale-[1.03]"
                    />
                  </div>
                  <div className="flex w-full items-center justify-between border-t border-[#E5E5E5] bg-[#FFFFFF] px-3.5 py-3">
                    <div>
                      <span className="block font-sans text-sm font-bold tracking-tight text-[#111111] uppercase underline-offset-4 group-hover:underline">
                        {sub.label}
                      </span>
                      {activeCategory === "All" && (
                        <span className="block font-sans text-[11px] text-[#666666]">
                          {sub.category}
                        </span>
                      )}
                    </div>
                    {isSubActive && (
                      <span className="bg-[#111111] px-2 py-0.5 font-mono text-[10px] font-semibold text-[#FFFFFF] uppercase">
                        Active
                      </span>
                    )}
                  </div>
                </button>
              );
            })}
          </div>

          {/* Custom Thin Horizontal Scrollbar / Progress Track Line (h-[2px]) */}
          <div
            aria-hidden="true"
            className="relative h-[2px] w-full overflow-hidden bg-[#E5E5E5]"
          >
            <div
              className="absolute top-0 bottom-0 bg-[#111111] transition-[left,width] duration-75 ease-out"
              style={{
                width: `${thumbStyle.widthPercent}%`,
                left: `${thumbStyle.leftPercent}%`,
              }}
            />
          </div>
        </div>

        {/* Filter & Sort Header Row */}
        <div className="mt-10 flex flex-wrap items-center justify-between gap-4 border-b border-[#E5E5E5] pb-4">
          <div className="flex flex-wrap items-center gap-3">
            <span className="font-sans text-sm font-semibold text-[#111111]">
              {filteredProducts.length}{" "}
              {filteredProducts.length === 1 ? "Product" : "Products"}
            </span>

            {activeSubCategory !== "All" && (
              <button
                type="button"
                onClick={() => setActiveSubCategory("All")}
                className="inline-flex items-center gap-1.5 border border-[#111111] bg-[#F4F4F4] px-2.5 py-1 font-sans text-xs font-medium text-[#111111] hover:bg-[#E5E5E5]"
              >
                <span>{activeSubCategory}</span>
                <X className="h-3 w-3" strokeWidth={2} />
              </button>
            )}
          </div>

          <button
            type="button"
            onClick={() => setIsFilterOpen((prev) => !prev)}
            aria-expanded={isFilterOpen}
            className="inline-flex h-10 items-center gap-2.5 border border-[#111111] bg-[#FFFFFF] px-4 font-sans text-xs font-bold tracking-[0.08em] text-[#111111] uppercase transition-colors duration-150 hover:bg-[#111111] hover:text-[#FFFFFF]"
          >
            <span>Filter &amp; Sort</span>
            {activeFilterCount > 0 && (
              <span className="flex h-4 min-w-4 items-center justify-center bg-[#111111] px-1 font-mono text-[10px] text-[#FFFFFF]">
                {activeFilterCount}
              </span>
            )}
            <SlidersHorizontal className="h-3.5 w-3.5" strokeWidth={1.8} />
          </button>
        </div>

        {/* Crisp Architectural Filter & Sort Panel */}
        {isFilterOpen && (
          <div className="border-b border-[#E5E5E5] bg-[#FAFAFA] p-5 sm:p-6">
            <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
              {/* Sub-Category Filter */}
              <div>
                <p className="mb-2.5 font-mono text-[11px] font-semibold tracking-[0.12em] text-[#666666] uppercase">
                  Sub-Category
                </p>
                <div className="flex flex-wrap gap-1.5">
                  <button
                    type="button"
                    onClick={() => setActiveSubCategory("All")}
                    className={`border px-3 py-1.5 font-sans text-xs font-medium transition-colors ${
                      activeSubCategory === "All"
                        ? "border-[#111111] bg-[#111111] text-[#FFFFFF]"
                        : "border-[#E5E5E5] bg-[#FFFFFF] text-[#111111] hover:border-[#111111]"
                    }`}
                  >
                    All
                  </button>
                  {visibleSubCategories.map((sub) => (
                    <button
                      key={`filter-${sub.category}-${sub.id}`}
                      type="button"
                      onClick={() => setActiveSubCategory(sub.id)}
                      className={`border px-3 py-1.5 font-sans text-xs font-medium transition-colors ${
                        activeSubCategory === sub.id
                          ? "border-[#111111] bg-[#111111] text-[#FFFFFF]"
                          : "border-[#E5E5E5] bg-[#FFFFFF] text-[#111111] hover:border-[#111111]"
                      }`}
                    >
                      {sub.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Price Filter */}
              <div>
                <p className="mb-2.5 font-mono text-[11px] font-semibold tracking-[0.12em] text-[#666666] uppercase">
                  Price Range
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {(
                    [
                      { id: "all", label: "All Prices" },
                      { id: "under-2000", label: `Under ${formatPrice(2000)}` },
                      {
                        id: "2000-4000",
                        label: `${formatPrice(2000)} – ${formatPrice(4000)}`,
                      },
                      { id: "over-4000", label: `Over ${formatPrice(4000)}` },
                    ] as const
                  ).map((tier) => (
                    <button
                      key={tier.id}
                      type="button"
                      onClick={() => setPriceFilter(tier.id)}
                      className={`border px-3 py-1.5 font-sans text-xs font-medium transition-colors ${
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

              {/* Sort Order */}
              <div>
                <p className="mb-2.5 font-mono text-[11px] font-semibold tracking-[0.12em] text-[#666666] uppercase">
                  Sort By
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {(
                    [
                      { id: "newest", label: "Newest" },
                      { id: "price-asc", label: "Price: Low – High" },
                      { id: "price-desc", label: "Price: High – Low" },
                    ] as const
                  ).map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setSortBy(opt.id)}
                      className={`border px-3 py-1.5 font-sans text-xs font-medium transition-colors ${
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
                  className="font-sans text-xs font-semibold text-[#111111] underline underline-offset-4 hover:opacity-75"
                >
                  Reset all filters
                </button>
              </div>
            )}
          </div>
        )}

        {/* 4-Column Responsive Product Grid with Tight Retail Spacing */}
        {filteredProducts.length > 0 ? (
          <div className="mt-6 grid grid-cols-1 gap-x-2.5 gap-y-6 sm:grid-cols-2 md:gap-x-3 md:gap-y-8 lg:grid-cols-4">
            {filteredProducts.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        ) : (
          <div className="mt-10 border border-[#E5E5E5] bg-[#FAFAFA] py-16 text-center">
            <p className="font-sans text-base font-semibold text-[#111111]">
              No products match your selected filters.
            </p>
            <p className="mt-1 font-sans text-sm text-[#666666]">
              Clear the current price or sub-category filter to view the full
              collection.
            </p>
            <button
              type="button"
              onClick={resetFilters}
              className="mt-5 border border-[#111111] bg-[#111111] px-6 py-2.5 font-sans text-xs font-semibold text-[#FFFFFF] uppercase"
            >
              Clear Filters
            </button>
          </div>
        )}
      </div>
    </section>
  );
}
