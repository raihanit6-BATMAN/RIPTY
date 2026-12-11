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

const QUICK_CATEGORY_TABS: readonly {
  id: string;
  label: string;
  category: CatalogCategoryFilter;
  collection: CatalogCollectionFilter;
}[] = [
  { id: "all", label: "All", category: "all", collection: "all" },
  { id: "sneakers", label: "Shoes", category: "sneakers", collection: "all" },
  { id: "clothing", label: "Clothing", category: "clothing", collection: "all" },
  { id: "accessories", label: "Accessories", category: "accessories", collection: "all" },
  { id: "new", label: "New Drops", category: "all", collection: "new" },
  { id: "sale", label: "Sale", category: "all", collection: "sale" },
];

const CATEGORY_FILTER_OPTIONS: readonly {
  id: CatalogCategoryFilter;
  label: string;
}[] = [
  { id: "all", label: "All Categories" },
  { id: "sneakers", label: "Shoes / Sneakers" },
  { id: "clothing", label: "Clothing" },
  { id: "garments", label: "Garments & Tees" },
  { id: "jerseys", label: "Jerseys" },
  { id: "caps", label: "Caps" },
  { id: "accessories", label: "Accessories" },
];

type MobileSheetSection = "all" | "gender" | "category" | "price" | "sort";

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
  const [mobileSheet, setMobileSheet] = useState<MobileSheetSection | null>(
    null
  );
  const [openDesktopPopover, setOpenDesktopPopover] = useState<
    "gender" | "category" | "price" | "sort" | null
  >(null);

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
    setOpenDesktopPopover(null);
    setDrawerDraft(state);
    setIsDrawerOpen(true);
  };

  const openMobileSheet = (section: MobileSheetSection) => {
    setOpenDesktopPopover(null);
    setDrawerDraft(state);
    setMobileSheet(section);
  };

  const handleFilterPillClick = (
    section: "gender" | "category" | "price" | "sort"
  ) => {
    if (
      typeof window !== "undefined" &&
      window.matchMedia("(max-width: 1023px)").matches
    ) {
      openMobileSheet(section);
      return;
    }
    setOpenDesktopPopover((prev) => (prev === section ? null : section));
  };

  const catalogTitle = getCatalogTitle(state);
  const activeSortLabel =
    SORT_OPTIONS.find((o) => o.id === state.sort)?.label ?? "Featured";
  const activeCategoryLabel =
    CATEGORY_FILTER_OPTIONS.find((o) => o.id === state.category)?.label ??
    "Category";
  const activeGenderLabel =
    state.gender === "all"
      ? "Gender"
      : GENDER_OPTIONS.find((o) => o.id === state.gender)?.label ?? "Gender";
  const hasPriceFilter = state.minPrice !== null || state.maxPrice !== null;

  return (
    <div className="w-full overflow-x-clip bg-[#FFFFFF] pb-[calc(5rem+env(safe-area-inset-bottom,0px))] text-[#111111] md:pb-24">
      <div className="mx-auto w-full max-w-[1680px] px-4 pt-5 sm:px-6 md:px-10 md:pt-8">
        {/* Clean Nike-Style Category Header + Live Count */}
        <header className="pb-4">
          <nav
            aria-label="Breadcrumb"
            className="mb-1.5 flex items-center gap-1.5 font-sans text-[11px] font-medium text-[#737373]"
          >
            <Link href="/" className="transition-colors hover:text-[#111111]">
              Home
            </Link>
            <span>/</span>
            <span className="text-[#111111]">{catalogTitle}</span>
          </nav>

          <div className="flex items-baseline gap-2.5">
            <h1 className="font-sans text-[24px] leading-tight font-semibold tracking-[-0.02em] text-[#111111] sm:text-[30px]">
              {catalogTitle}
            </h1>
            <span className="font-sans text-[14px] font-normal text-[#737373] tabular-nums sm:text-[16px]">
              ({filteredProducts.length})
            </span>
          </div>
        </header>

        {/* Horizontal Quick Sub-Category Tabs (Scrollable Underline Strip) */}
        <div className="no-scrollbar -mx-4 flex items-center gap-5 overflow-x-auto border-b border-neutral-200 px-4 sm:mx-0 sm:px-0">
          {state.category === "all" ? (
            QUICK_CATEGORY_TABS.map((tab) => {
              const isActive =
                state.category === tab.category &&
                state.collection === tab.collection;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() =>
                    updateStateAndUrl((prev) => ({
                      ...prev,
                      category: tab.category,
                      collection: tab.collection,
                      sub: "All",
                    }))
                  }
                  className={`relative shrink-0 pb-3 font-sans text-[14px] font-medium whitespace-nowrap transition-colors ${
                    isActive
                      ? "text-[#111111]"
                      : tab.id === "sale"
                        ? "text-[#E11D2E] hover:opacity-80"
                        : "text-[#737373] hover:text-[#111111]"
                  }`}
                >
                  {tab.label}
                  {isActive && (
                    <span className="absolute inset-x-0 bottom-0 h-[2px] bg-[#111111]" />
                  )}
                </button>
              );
            })
          ) : (
            <>
              <button
                type="button"
                onClick={() =>
                  updateStateAndUrl((p) => ({ ...p, sub: "All" }))
                }
                className={`relative shrink-0 pb-3 font-sans text-[14px] font-medium whitespace-nowrap transition-colors ${
                  state.sub === "All"
                    ? "text-[#111111]"
                    : "text-[#737373] hover:text-[#111111]"
                }`}
              >
                All
                {state.sub === "All" && (
                  <span className="absolute inset-x-0 bottom-0 h-[2px] bg-[#111111]" />
                )}
              </button>
              {subCategories.map((sub) => {
                const active = state.sub.toLowerCase() === sub.toLowerCase();
                return (
                  <button
                    key={sub}
                    type="button"
                    onClick={() => updateStateAndUrl((p) => ({ ...p, sub }))}
                    className={`relative shrink-0 pb-3 font-sans text-[14px] font-medium whitespace-nowrap transition-colors ${
                      active
                        ? "text-[#111111]"
                        : "text-[#737373] hover:text-[#111111]"
                    }`}
                  >
                    {sub}
                    {active && (
                      <span className="absolute inset-x-0 bottom-0 h-[2px] bg-[#111111]" />
                    )}
                  </button>
                );
              })}
            </>
          )}
        </div>

        {/* Sleek Nike-Style Filter Pill Row (Desktop Popovers + Mobile Bottom Sheet) */}
        <div className="relative flex items-center gap-2 overflow-x-auto py-3.5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden lg:overflow-visible">
          {/* Primary Filter Pill */}
          <button
            type="button"
            onClick={() => {
              if (
                typeof window !== "undefined" &&
                window.matchMedia("(max-width: 1023px)").matches
              ) {
                openMobileSheet("all");
              } else {
                openDrawer();
              }
            }}
            className={`inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full border px-3.5 font-sans text-[12.5px] font-medium transition-colors ${
              drawerFilterCount > 0
                ? "border-[#111111] bg-[#111111] text-white"
                : "border-neutral-300 bg-white text-[#111111] hover:border-[#111111]"
            }`}
          >
            <SlidersHorizontal className="h-3.5 w-3.5" strokeWidth={1.9} />
            <span>Filter</span>
            {drawerFilterCount > 0 && (
              <span className="flex h-4 min-w-4 items-center justify-center rounded-full bg-[#E11D2E] px-1 font-mono text-[10px] leading-none font-bold text-white tabular-nums">
                {drawerFilterCount}
              </span>
            )}
          </button>

          {/* Gender Pill */}
          <div className="relative shrink-0">
            <button
              type="button"
              onClick={() => handleFilterPillClick("gender")}
              className={`inline-flex h-9 items-center gap-1.5 rounded-full border px-3.5 font-sans text-[12.5px] font-medium transition-colors ${
                state.gender !== "all" || openDesktopPopover === "gender"
                  ? "border-[#111111] bg-[#111111] text-white"
                  : "border-neutral-300 bg-white text-[#111111] hover:border-[#111111]"
              }`}
            >
              <span>{activeGenderLabel}</span>
              <ChevronDown className="h-3.5 w-3.5 opacity-75" strokeWidth={2} />
            </button>
            {openDesktopPopover === "gender" && (
              <div className="absolute top-11 left-0 z-30 hidden w-44 rounded-2xl border border-neutral-200 bg-white p-1.5 shadow-xl lg:block">
                {GENDER_OPTIONS.map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => {
                      updateStateAndUrl((p) => ({ ...p, gender: opt.id }));
                      setOpenDesktopPopover(null);
                    }}
                    className={`flex w-full items-center justify-between rounded-xl px-3 py-2 text-left font-sans text-[13px] transition-colors ${
                      state.gender === opt.id
                        ? "bg-neutral-100 font-semibold text-[#111111]"
                        : "text-neutral-700 hover:bg-neutral-50"
                    }`}
                  >
                    <span>{opt.label}</span>
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Category Pill */}
          <div className="relative shrink-0">
            <button
              type="button"
              onClick={() => handleFilterPillClick("category")}
              className={`inline-flex h-9 items-center gap-1.5 rounded-full border px-3.5 font-sans text-[12.5px] font-medium transition-colors ${
                state.category !== "all" || openDesktopPopover === "category"
                  ? "border-[#111111] bg-[#111111] text-white"
                  : "border-neutral-300 bg-white text-[#111111] hover:border-[#111111]"
              }`}
            >
              <span>
                {state.category === "all" ? "Category" : activeCategoryLabel}
              </span>
              <ChevronDown className="h-3.5 w-3.5 opacity-75" strokeWidth={2} />
            </button>
            {openDesktopPopover === "category" && (
              <div className="absolute top-11 left-0 z-30 hidden w-48 rounded-2xl border border-neutral-200 bg-white p-1.5 shadow-xl lg:block">
                {CATEGORY_FILTER_OPTIONS.map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => {
                      updateStateAndUrl((p) => ({
                        ...p,
                        category: opt.id,
                        sub: "All",
                      }));
                      setOpenDesktopPopover(null);
                    }}
                    className={`flex w-full items-center justify-between rounded-xl px-3 py-2 text-left font-sans text-[13px] transition-colors ${
                      state.category === opt.id
                        ? "bg-neutral-100 font-semibold text-[#111111]"
                        : "text-neutral-700 hover:bg-neutral-50"
                    }`}
                  >
                    <span>{opt.label}</span>
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Shop By Price Pill */}
          <div className="relative shrink-0">
            <button
              type="button"
              onClick={() => handleFilterPillClick("price")}
              className={`inline-flex h-9 items-center gap-1.5 rounded-full border px-3.5 font-sans text-[12.5px] font-medium transition-colors ${
                hasPriceFilter || openDesktopPopover === "price"
                  ? "border-[#111111] bg-[#111111] text-white"
                  : "border-neutral-300 bg-white text-[#111111] hover:border-[#111111]"
              }`}
            >
              <span>Shop By Price</span>
              <ChevronDown className="h-3.5 w-3.5 opacity-75" strokeWidth={2} />
            </button>
            {openDesktopPopover === "price" && (
              <div className="absolute top-11 left-0 z-30 hidden w-56 rounded-2xl border border-neutral-200 bg-white p-1.5 shadow-xl lg:block">
                <button
                  type="button"
                  onClick={() => {
                    updateStateAndUrl((p) => ({
                      ...p,
                      minPrice: null,
                      maxPrice: null,
                    }));
                    setOpenDesktopPopover(null);
                  }}
                  className={`flex w-full items-center justify-between rounded-xl px-3 py-2 text-left font-sans text-[13px] ${
                    !hasPriceFilter
                      ? "bg-neutral-100 font-semibold text-[#111111]"
                      : "text-neutral-700 hover:bg-neutral-50"
                  }`}
                >
                  All Prices
                </button>
                {QUICK_PRICE_RANGES.map((range) => {
                  const active =
                    state.minPrice === range.min &&
                    state.maxPrice === range.max;
                  return (
                    <button
                      key={range.id}
                      type="button"
                      onClick={() => {
                        updateStateAndUrl((p) => ({
                          ...p,
                          minPrice: range.min,
                          maxPrice: range.max,
                        }));
                        setOpenDesktopPopover(null);
                      }}
                      className={`flex w-full items-center justify-between rounded-xl px-3 py-2 text-left font-sans text-[13px] tabular-nums ${
                        active
                          ? "bg-neutral-100 font-semibold text-[#111111]"
                          : "text-neutral-700 hover:bg-neutral-50"
                      }`}
                    >
                      {range.label}
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* Sort Pill */}
          <div className="relative shrink-0 lg:ml-auto">
            <button
              type="button"
              onClick={() => handleFilterPillClick("sort")}
              className={`inline-flex h-9 items-center gap-1.5 rounded-full border px-3.5 font-sans text-[12.5px] font-medium transition-colors ${
                openDesktopPopover === "sort"
                  ? "border-[#111111] bg-[#111111] text-white"
                  : "border-neutral-300 bg-white text-[#111111] hover:border-[#111111]"
              }`}
            >
              <span>Sort: {activeSortLabel}</span>
              <ChevronDown className="h-3.5 w-3.5 opacity-75" strokeWidth={2} />
            </button>
            {openDesktopPopover === "sort" && (
              <div className="absolute top-11 right-0 z-30 hidden w-52 rounded-2xl border border-neutral-200 bg-white p-1.5 shadow-xl lg:block">
                {SORT_OPTIONS.map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => {
                      updateStateAndUrl((p) => ({ ...p, sort: opt.id }));
                      setOpenDesktopPopover(null);
                    }}
                    className={`flex w-full items-center justify-between rounded-xl px-3 py-2 text-left font-sans text-[13px] ${
                      state.sort === opt.id
                        ? "bg-neutral-100 font-semibold text-[#111111]"
                        : "text-neutral-700 hover:bg-neutral-50"
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>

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

      {/* Slide-Over Filter Drawer (Desktop) */}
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

      {/* Nike-Style Mobile Bottom Sheet (< lg) */}
      <AnimatePresence>
        {mobileSheet && (
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Filter options"
            className="fixed inset-0 z-50 lg:hidden"
          >
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2 }}
              onClick={() => setMobileSheet(null)}
              className="fixed inset-0 bg-black/50 backdrop-blur-[2px]"
            />
            <motion.div
              initial={{ y: "100%" }}
              animate={{ y: 0 }}
              exit={{ y: "100%" }}
              transition={{ duration: 0.28, ease: EASE_OUT }}
              className="fixed inset-x-0 bottom-0 z-10 flex max-h-[82dvh] flex-col rounded-t-2xl bg-white text-[#111111] shadow-2xl"
            >
              {/* Drag Handle + Header */}
              <div className="flex flex-col items-center border-b border-neutral-200 px-5 pt-2.5 pb-3.5">
                <span className="mb-2.5 h-1 w-10 rounded-full bg-neutral-300" />
                <div className="flex w-full items-center justify-between">
                  <h2 className="font-sans text-[17px] font-semibold text-[#111111]">
                    {mobileSheet === "gender"
                      ? "Gender"
                      : mobileSheet === "category"
                        ? "Category"
                        : mobileSheet === "price"
                          ? "Shop By Price"
                          : mobileSheet === "sort"
                            ? "Sort By"
                            : "Filters"}
                  </h2>
                  <button
                    type="button"
                    onClick={() => setMobileSheet(null)}
                    aria-label="Close filter sheet"
                    className="flex h-8 w-8 items-center justify-center rounded-full text-neutral-600 hover:bg-neutral-100"
                  >
                    <X className="h-4.5 w-4.5" strokeWidth={2} />
                  </button>
                </div>
              </div>

              {/* Sheet Body */}
              <div className="flex-1 space-y-6 overflow-y-auto overscroll-contain px-5 py-5">
                {(mobileSheet === "all" || mobileSheet === "sort") && (
                  <div>
                    <p className="mb-2.5 font-sans text-[12px] font-semibold text-[#737373] uppercase">
                      Sort By
                    </p>
                    <div className="space-y-1.5">
                      {SORT_OPTIONS.map((opt) => {
                        const active = drawerDraft.sort === opt.id;
                        return (
                          <button
                            key={opt.id}
                            type="button"
                            onClick={() =>
                              setDrawerDraft((prev) => ({
                                ...prev,
                                sort: opt.id,
                              }))
                            }
                            className={`flex w-full items-center justify-between rounded-xl border px-3.5 py-2.5 text-left font-sans text-[14px] ${
                              active
                                ? "border-[#111111] bg-[#111111] font-medium text-white"
                                : "border-neutral-200 bg-white text-[#111111]"
                            }`}
                          >
                            <span>{opt.label}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

                {(mobileSheet === "all" || mobileSheet === "gender") && (
                  <div>
                    <p className="mb-2.5 font-sans text-[12px] font-semibold text-[#737373] uppercase">
                      Gender
                    </p>
                    <div className="grid grid-cols-2 gap-2">
                      {GENDER_OPTIONS.map((opt) => {
                        const active = drawerDraft.gender === opt.id;
                        return (
                          <button
                            key={opt.id}
                            type="button"
                            onClick={() =>
                              setDrawerDraft((prev) => ({
                                ...prev,
                                gender: opt.id,
                              }))
                            }
                            className={`h-11 rounded-xl border font-sans text-[14px] font-medium ${
                              active
                                ? "border-[#111111] bg-[#111111] text-white"
                                : "border-neutral-200 bg-white text-[#111111]"
                            }`}
                          >
                            {opt.label}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

                {(mobileSheet === "all" || mobileSheet === "category") && (
                  <div>
                    <p className="mb-2.5 font-sans text-[12px] font-semibold text-[#737373] uppercase">
                      Category
                    </p>
                    <div className="grid grid-cols-2 gap-2">
                      {CATEGORY_FILTER_OPTIONS.map((opt) => {
                        const active = drawerDraft.category === opt.id;
                        return (
                          <button
                            key={opt.id}
                            type="button"
                            onClick={() =>
                              setDrawerDraft((prev) => ({
                                ...prev,
                                category: opt.id,
                                sub: "All",
                              }))
                            }
                            className={`h-11 rounded-xl border px-3 font-sans text-[13px] font-medium ${
                              active
                                ? "border-[#111111] bg-[#111111] text-white"
                                : "border-neutral-200 bg-white text-[#111111]"
                            }`}
                          >
                            {opt.label}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

                {(mobileSheet === "all" || mobileSheet === "price") && (
                  <div>
                    <p className="mb-2.5 font-sans text-[12px] font-semibold text-[#737373] uppercase">
                      Shop By Price (৳)
                    </p>
                    <div className="space-y-2">
                      <button
                        type="button"
                        onClick={() =>
                          setDrawerDraft((prev) => ({
                            ...prev,
                            minPrice: null,
                            maxPrice: null,
                          }))
                        }
                        className={`flex w-full items-center justify-between rounded-xl border px-3.5 py-2.5 font-sans text-[14px] ${
                          drawerDraft.minPrice === null &&
                          drawerDraft.maxPrice === null
                            ? "border-[#111111] bg-[#111111] font-medium text-white"
                            : "border-neutral-200 bg-white text-[#111111]"
                        }`}
                      >
                        All Prices
                      </button>
                      {QUICK_PRICE_RANGES.map((range) => {
                        const active =
                          drawerDraft.minPrice === range.min &&
                          drawerDraft.maxPrice === range.max;
                        return (
                          <button
                            key={range.id}
                            type="button"
                            onClick={() =>
                              setDrawerDraft((prev) => ({
                                ...prev,
                                minPrice: range.min,
                                maxPrice: range.max,
                              }))
                            }
                            className={`flex w-full items-center justify-between rounded-xl border px-3.5 py-2.5 font-sans text-[14px] tabular-nums ${
                              active
                                ? "border-[#111111] bg-[#111111] font-medium text-white"
                                : "border-neutral-200 bg-white text-[#111111]"
                            }`}
                          >
                            {range.label}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>

              {/* Sticky Bottom Sheet Actions */}
              <div className="flex items-center gap-2.5 border-t border-neutral-200 bg-white px-5 pt-3.5 pb-[calc(1rem+env(safe-area-inset-bottom,0px))]">
                <button
                  type="button"
                  onClick={() =>
                    setDrawerDraft((prev) => ({
                      ...prev,
                      gender: "all",
                      category: routeCategory,
                      sizes: [],
                      minPrice: null,
                      maxPrice: null,
                      inStockOnly: false,
                      sort: "featured",
                    }))
                  }
                  className="h-11 rounded-full border border-neutral-300 px-5 font-sans text-[13px] font-semibold text-[#111111]"
                >
                  Clear
                </button>
                <button
                  type="button"
                  onClick={() => {
                    updateStateAndUrl(() => drawerDraft);
                    setMobileSheet(null);
                  }}
                  className="h-11 flex-1 rounded-full bg-[#111111] font-sans text-[13px] font-semibold text-white transition-colors active:bg-[#E11D2E]"
                >
                  Apply ({drawerPreviewCount})
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
