"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { ChevronDown, SlidersHorizontal, X } from "lucide-react";
import { formatPrice, type StoreCategory } from "@/src/config/store";
import {
  DEFAULT_CATALOG_STATE,
  buildCatalogQueryString,
  filterAndSortCatalog,
  getAvailableSizes,
  getAvailableSubCategories,
  getCatalogProducts,
  getCatalogTitle,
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

const PRIMARY_TABS: readonly {
  id: string;
  label: string;
  gender: CatalogGenderFilter;
  category: CatalogCategoryFilter;
  collection: CatalogCollectionFilter;
}[] = [
  { id: "all", label: "All", gender: "all", category: "all", collection: "all" },
  { id: "new", label: "New", gender: "all", category: "all", collection: "new" },
  { id: "men", label: "Men", gender: "men", category: "all", collection: "all" },
  {
    id: "women",
    label: "Women",
    gender: "women",
    category: "all",
    collection: "all",
  },
  {
    id: "unisex",
    label: "Unisex",
    gender: "unisex",
    category: "all",
    collection: "all",
  },
  {
    id: "sale",
    label: "Sale",
    gender: "all",
    category: "all",
    collection: "sale",
  },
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
  { id: "under-2000", label: `Under ${formatPrice(2000)}`, min: null, max: 2000 },
  {
    id: "2000-4000",
    label: `${formatPrice(2000)} – ${formatPrice(4000)}`,
    min: 2000,
    max: 4000,
  },
  { id: "over-4000", label: `Over ${formatPrice(4000)}`, min: 4000, max: null },
];

const SORT_OPTIONS: readonly { id: CatalogSortOption; label: string }[] = [
  { id: "featured", label: "Featured" },
  { id: "newest", label: "Newest" },
  { id: "price-asc", label: "Price: Low to High" },
  { id: "price-desc", label: "Price: High to Low" },
];

interface FilterDrawerProps {
  draft: CatalogQueryState;
  availableSizes: { clothing: string[]; sneakers: string[]; other: string[] };
  onSetGender: (gender: CatalogGenderFilter) => void;
  onToggleSize: (size: string) => void;
  onSetPrice: (min: number | null, max: number | null) => void;
  onToggleInStock: () => void;
  onReset: () => void;
  onApply: () => void;
  onClose: () => void;
  previewCount: number;
}

function SlideOverFilterDrawer({
  draft,
  availableSizes,
  onSetGender,
  onToggleSize,
  onSetPrice,
  onToggleInStock,
  onReset,
  onApply,
  onClose,
  previewCount,
}: FilterDrawerProps) {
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

  const activeQuickRange = QUICK_PRICE_RANGES.find(
    (r) => r.min === draft.minPrice && r.max === draft.maxPrice
  )?.id;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Filter catalog"
      className="fixed inset-0 z-50"
    >
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        transition={{ duration: 0.2 }}
        onClick={onClose}
        aria-hidden="true"
        className="fixed inset-0 bg-black/50 backdrop-blur-[2px]"
      />

      <motion.aside
        initial={prefersReducedMotion ? { opacity: 0 } : { x: "100%" }}
        animate={prefersReducedMotion ? { opacity: 1 } : { x: 0 }}
        exit={prefersReducedMotion ? { opacity: 0 } : { x: "100%" }}
        transition={
          prefersReducedMotion
            ? { duration: 0.16 }
            : { duration: 0.3, ease: EASE_OUT }
        }
        className="fixed inset-y-0 right-0 z-10 flex h-[100dvh] w-full max-w-md flex-col bg-[#FFFFFF] text-[#0A0A0A] shadow-[-16px_0_48px_rgba(0,0,0,0.18)]"
      >
        {/* Drawer Header */}
        <div className="flex items-center justify-between border-b border-neutral-200 px-5 pt-[calc(1rem+env(safe-area-inset-top,0px))] pb-4">
          <h2 className="font-display text-2xl leading-none font-black tracking-[0.02em] text-[#0A0A0A] uppercase">
            FILTERS
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close filters"
            className="flex h-9 w-9 items-center justify-center rounded-full text-[#0A0A0A] transition-colors hover:bg-neutral-100 active:scale-90"
          >
            <X className="h-5 w-5" strokeWidth={1.8} />
          </button>
        </div>

        {/* Drawer Body */}
        <div className="flex-1 space-y-7 overflow-y-auto overscroll-contain px-5 py-6">
          {/* Gender Filter */}
          <div>
            <p className="mb-3 font-mono text-[11px] font-bold tracking-[0.16em] text-neutral-500 uppercase">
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
                    className={`h-10 border font-mono text-xs font-semibold uppercase transition-colors ${
                      active
                        ? "border-[#0A0A0A] bg-[#0A0A0A] text-white"
                        : "border-neutral-200 bg-white text-[#0A0A0A] hover:border-[#0A0A0A]"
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
            <p className="mb-3 font-mono text-[11px] font-bold tracking-[0.16em] text-neutral-500 uppercase">
              Size
            </p>

            {availableSizes.clothing.length > 0 && (
              <div className="mb-3">
                <p className="mb-1.5 font-sans text-xs font-medium text-neutral-500">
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
                        className={`h-10 border font-mono text-xs font-semibold transition-colors ${
                          active
                            ? "border-[#0A0A0A] bg-[#0A0A0A] text-white"
                            : "border-neutral-200 bg-white text-[#0A0A0A] hover:border-[#0A0A0A]"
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
                <p className="mb-1.5 font-sans text-xs font-medium text-neutral-500">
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
                        className={`h-10 border font-mono text-xs font-semibold transition-colors ${
                          active
                            ? "border-[#0A0A0A] bg-[#0A0A0A] text-white"
                            : "border-neutral-200 bg-white text-[#0A0A0A] hover:border-[#0A0A0A]"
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
                      className={`h-10 border px-3.5 font-mono text-xs font-semibold transition-colors ${
                        active
                          ? "border-[#0A0A0A] bg-[#0A0A0A] text-white"
                          : "border-neutral-200 bg-white text-[#0A0A0A] hover:border-[#0A0A0A]"
                      }`}
                    >
                      {size}
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* Price Range (৳) */}
          <div>
            <p className="mb-3 font-mono text-[11px] font-bold tracking-[0.16em] text-neutral-500 uppercase">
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
                    className={`border px-3 py-2.5 font-sans text-xs font-medium transition-colors ${
                      isSelected
                        ? "border-[#0A0A0A] bg-[#0A0A0A] text-white"
                        : "border-neutral-200 bg-white text-[#0A0A0A] hover:border-[#0A0A0A]"
                    }`}
                  >
                    {range.label}
                  </button>
                );
              })}
            </div>

            <div className="mt-3 grid grid-cols-2 gap-2.5">
              <label className="flex flex-col gap-1">
                <span className="font-mono text-[10px] font-semibold tracking-[0.12em] text-neutral-500 uppercase">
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
                  className="h-10 border border-neutral-200 bg-white px-3 font-mono text-sm text-[#0A0A0A] focus:border-[#0A0A0A] focus:outline-none"
                />
              </label>

              <label className="flex flex-col gap-1">
                <span className="font-mono text-[10px] font-semibold tracking-[0.12em] text-neutral-500 uppercase">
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
                  className="h-10 border border-neutral-200 bg-white px-3 font-mono text-sm text-[#0A0A0A] focus:border-[#0A0A0A] focus:outline-none"
                />
              </label>
            </div>
          </div>

          {/* Availability Toggle */}
          <div className="flex items-center justify-between border-t border-neutral-200 pt-5">
            <div>
              <p className="font-sans text-sm font-semibold text-[#0A0A0A]">
                In Stock Only
              </p>
              <p className="font-sans text-xs text-neutral-500">
                Hide sold-out archive pieces
              </p>
            </div>

            <button
              type="button"
              role="switch"
              aria-checked={draft.inStockOnly}
              onClick={onToggleInStock}
              className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors duration-200 ${
                draft.inStockOnly ? "bg-[#E11D2E]" : "bg-neutral-300"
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

        {/* Sticky Drawer Footer */}
        <div className="flex items-center gap-2.5 border-t border-neutral-200 bg-[#FAFAFA] px-5 pt-4 pb-[calc(1rem+env(safe-area-inset-bottom,0px))]">
          <button
            type="button"
            onClick={onReset}
            className="h-12 border border-neutral-300 bg-white px-5 font-mono text-xs font-bold tracking-[0.12em] text-[#0A0A0A] uppercase transition-colors hover:border-[#0A0A0A] active:scale-[0.98]"
          >
            Reset
          </button>
          <button
            type="button"
            onClick={onApply}
            className="h-12 flex-1 bg-[#0A0A0A] font-mono text-xs font-bold tracking-[0.12em] text-white uppercase transition-colors hover:bg-[#E11D2E] active:scale-[0.98]"
          >
            Apply ({previewCount} {previewCount === 1 ? "Piece" : "Pieces"})
          </button>
        </div>
      </motion.aside>
    </div>
  );
}

import type { Product } from "@/src/data/products";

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
  const allProducts = useMemo(
    () => (initialProducts && initialProducts.length > 0 ? initialProducts : getCatalogProducts()),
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

  const subCategories = useMemo(
    () => getAvailableSubCategories(allProducts, state.category, state.gender),
    [allProducts, state.category, state.gender]
  );

  const drawerFilterCount =
    (state.gender !== "all" ? 1 : 0) +
    state.sizes.length +
    (state.minPrice !== null || state.maxPrice !== null ? 1 : 0) +
    (state.inStockOnly ? 1 : 0);

  const activeChips = useMemo(() => {
    const chips: { id: string; label: string; onRemove: () => void }[] = [];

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

  const openDrawer = () => {
    setDrawerDraft(state);
    setIsDrawerOpen(true);
  };

  const catalogTitle = getCatalogTitle(state);

  return (
    <div className="w-full overflow-x-clip bg-[#FFFFFF] pb-[calc(5rem+env(safe-area-inset-bottom,0px))] text-[#0A0A0A] md:pb-24">
      <div className="mx-auto w-full max-w-[1680px] px-4 pt-6 sm:px-6 md:px-10 md:pt-10">
        {/* Minimalist Editorial Header (No Eyebrow Dots) */}
        <header className="flex flex-col gap-3 border-b border-neutral-200 pb-6 md:flex-row md:items-end md:justify-between">
          <div>
            <nav
              aria-label="Breadcrumb"
              className="mb-2 flex items-center gap-2 font-mono text-[10px] font-semibold tracking-[0.14em] text-neutral-500 uppercase"
            >
              <Link href="/" className="transition-colors hover:text-[#0A0A0A]">
                HOME
              </Link>
              <span>/</span>
              <span className="text-[#0A0A0A]">{catalogTitle}</span>
            </nav>

            <div className="flex flex-wrap items-baseline gap-x-4 gap-y-1">
              <h1 className="font-display text-5xl leading-[0.88] font-black tracking-[-0.015em] text-[#0A0A0A] uppercase sm:text-6xl md:text-7xl">
                {catalogTitle}
              </h1>
              <span className="font-mono text-xs font-bold tracking-[0.14em] text-neutral-500 uppercase tabular-nums sm:text-sm">
                {filteredProducts.length}{" "}
                {filteredProducts.length === 1 ? "PIECE" : "PIECES"}
              </span>
            </div>
          </div>
        </header>

        {/* Sleek Gallery Filter & Sort Control Bar */}
        <div className="flex flex-col gap-3 border-b border-neutral-200 py-4 md:flex-row md:items-center md:justify-between">
          {/* Category / Collection Pill Strip */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5 [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden">
            {PRIMARY_TABS.map((tab) => {
              const isActive =
                state.gender === tab.gender &&
                state.category === tab.category &&
                state.collection === tab.collection;
              const isSaleTab = tab.id === "sale";

              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() =>
                    updateStateAndUrl((prev) => ({
                      ...prev,
                      gender: tab.gender,
                      category: tab.category,
                      collection: tab.collection,
                      sub: "All",
                    }))
                  }
                  className={`shrink-0 rounded-full border px-4 py-1.5 font-mono text-[11px] font-bold tracking-[0.1em] uppercase transition-colors duration-150 active:scale-[0.97] ${
                    isActive
                      ? isSaleTab
                        ? "border-[#E11D2E] bg-[#E11D2E] text-white"
                        : "border-[#0A0A0A] bg-[#0A0A0A] text-white"
                      : isSaleTab
                        ? "border-[#E11D2E]/35 bg-white text-[#E11D2E] hover:border-[#E11D2E]"
                        : "border-neutral-200 bg-white text-[#0A0A0A] hover:border-[#0A0A0A]"
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>

          {/* Right Controls: Filter Drawer Trigger + Sort Dropdown */}
          <div className="flex items-center justify-between gap-2.5 md:justify-end">
            <button
              type="button"
              onClick={openDrawer}
              className="inline-flex h-9 shrink-0 items-center gap-2 border border-neutral-300 bg-white px-3.5 font-mono text-[11px] font-bold tracking-[0.12em] text-[#0A0A0A] uppercase transition-colors hover:border-[#0A0A0A] active:scale-[0.98]"
            >
              <SlidersHorizontal className="h-3.5 w-3.5" strokeWidth={1.9} />
              <span>Filter</span>
              {drawerFilterCount > 0 && (
                <span className="flex h-4 min-w-4 items-center justify-center rounded-full bg-[#E11D2E] px-1 font-mono text-[10px] leading-none font-bold text-white tabular-nums">
                  {drawerFilterCount}
                </span>
              )}
            </button>

            <div className="relative flex items-center">
              <label htmlFor="catalog-sort" className="sr-only">
                Sort products
              </label>
              <select
                id="catalog-sort"
                value={state.sort}
                onChange={(e) =>
                  updateStateAndUrl((prev) => ({
                    ...prev,
                    sort: e.target.value as CatalogSortOption,
                  }))
                }
                className="h-9 appearance-none border border-neutral-300 bg-white pr-8 pl-3 font-mono text-[11px] font-bold tracking-[0.08em] text-[#0A0A0A] uppercase transition-colors hover:border-[#0A0A0A] focus:border-[#0A0A0A] focus:outline-none"
              >
                {SORT_OPTIONS.map((opt) => (
                  <option key={opt.id} value={opt.id}>
                    {opt.label}
                  </option>
                ))}
              </select>
              <ChevronDown
                aria-hidden="true"
                className="pointer-events-none absolute right-2.5 h-3.5 w-3.5 text-neutral-500"
                strokeWidth={2}
              />
            </div>
          </div>
        </div>

        {/* Sub-Category / Brand Pills (When Relevant) */}
        {subCategories.length > 1 &&
          (state.category !== "all" || state.gender !== "all") && (
          <div className="flex items-center gap-1.5 overflow-x-auto border-b border-neutral-100 py-3 [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden">
            <button
              type="button"
              onClick={() => updateStateAndUrl((p) => ({ ...p, sub: "All" }))}
              className={`shrink-0 px-3 py-1 font-mono text-[10px] font-bold tracking-[0.12em] uppercase transition-colors ${
                state.sub === "All"
                  ? "bg-neutral-900 text-white"
                  : "bg-neutral-100 text-neutral-700 hover:bg-neutral-200"
              }`}
            >
              All {catalogTitle}
            </button>
            {subCategories.map((sub) => {
              const active = state.sub.toLowerCase() === sub.toLowerCase();
              return (
                <button
                  key={sub}
                  type="button"
                  onClick={() => updateStateAndUrl((p) => ({ ...p, sub }))}
                  className={`shrink-0 px-3 py-1 font-mono text-[10px] font-bold tracking-[0.12em] uppercase transition-colors ${
                    active
                      ? "bg-[#E11D2E] text-white"
                      : "bg-neutral-100 text-neutral-700 hover:bg-neutral-200"
                  }`}
                >
                  {sub}
                </button>
              );
            })}
          </div>
        )}

        {/* Active Filter Chips + Clear All */}
        {activeChips.length > 0 && (
          <div className="flex flex-wrap items-center gap-2 pt-4">
            {activeChips.map((chip) => (
              <button
                key={chip.id}
                type="button"
                onClick={chip.onRemove}
                className="inline-flex items-center gap-1.5 rounded-full border border-neutral-300 bg-neutral-50 px-3 py-1 font-mono text-[10px] font-semibold tracking-[0.08em] text-[#0A0A0A] uppercase transition-colors hover:border-[#0A0A0A] hover:bg-neutral-100"
              >
                <span>{chip.label}</span>
                <X className="h-3 w-3" strokeWidth={2} />
              </button>
            ))}

            <button
              type="button"
              onClick={handleResetAll}
              className="ml-1 font-mono text-[10px] font-bold tracking-[0.12em] text-[#E11D2E] uppercase underline underline-offset-4 hover:opacity-80"
            >
              Clear All
            </button>
          </div>
        )}

        {/* High-End Editorial Product Grid */}
        {filteredProducts.length > 0 ? (
          <div className="mt-6 grid grid-cols-2 gap-x-3 gap-y-6 md:mt-8 md:grid-cols-3 md:gap-x-4 md:gap-y-8 lg:grid-cols-4 lg:gap-x-5 lg:gap-y-10">
            {filteredProducts.map((product) => (
              <EditorialProductCard key={product.id} product={product} />
            ))}
          </div>
        ) : (
          <div className="mt-12 flex flex-col items-center justify-center border border-neutral-200 bg-[#FAFAFA] px-6 py-20 text-center">
            <p className="font-display text-3xl font-black tracking-tight text-[#0A0A0A] uppercase">
              NO PIECES FOUND
            </p>
            <p className="mt-2 max-w-sm font-sans text-sm text-neutral-500">
              No items match your active filters. Reset to explore the full
              DREEVV rotation.
            </p>
            <button
              type="button"
              onClick={handleResetAll}
              className="mt-6 bg-[#0A0A0A] px-6 py-3 font-mono text-xs font-bold tracking-[0.14em] text-white uppercase transition-colors hover:bg-[#E11D2E] active:scale-[0.98]"
            >
              Reset Filters
            </button>
          </div>
        )}
      </div>

      {/* Slide-Over Filter Drawer (Desktop & Mobile) */}
      <AnimatePresence>
        {isDrawerOpen && (
          <SlideOverFilterDrawer
            draft={drawerDraft}
            availableSizes={availableSizes}
            previewCount={drawerPreviewCount}
            onSetGender={(gender) =>
              setDrawerDraft((prev) => ({ ...prev, gender }))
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
              setDrawerDraft((prev) => ({
                ...prev,
                gender: "all",
                sizes: [],
                minPrice: null,
                maxPrice: null,
                inStockOnly: false,
              }))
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
