"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type MouseEvent as ReactMouseEvent,
  type TouchEvent as ReactTouchEvent,
} from "react";
import Link from "next/link";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Plus,
  RotateCcw,
  X,
} from "lucide-react";
import { formatPrice } from "@/src/config/store";
import { useCart } from "@/src/context/CartContext";
import {
  LOOKS_DATA,
  getLookBundleTotals,
  resolveLookItems,
  type LookbookEntry,
  type ResolvedLookItem,
} from "@/src/data/looksData";

const ZOOM_EASE: [number, number, number, number] = [0.22, 1, 0.36, 1];
const IS_DEV = process.env.NODE_ENV === "development";
const RELATIVE_SLOTS = [-3, -2, -1, 0, 1, 2, 3] as const;

function getShortestCircularDelta(
  fromIdx: number,
  toIdx: number,
  total: number
) {
  let delta = ((toIdx - fromIdx) % total + total) % total;
  if (delta > Math.floor(total / 2)) {
    delta -= total;
  }
  return delta;
}

/**
 * Full-width 3D circular orbit pose for each relative slot `rel ∈ [-3..+3]`.
 * Slots ±3 curve inward behind ±2 so entering/exiting models revolve around
 * the back of the circle rather than flying straight across.
 */
function getOrbitPose(rel: number, containerWidth: number) {
  const sign = rel < 0 ? -1 : 1;
  const abs = Math.abs(rel);

  if (abs === 0) {
    return { x: 0, y: 8, scale: 1.0, opacity: 1, blur: 0, zIndex: 30 };
  }

  // Desktop (>= 1024px)
  if (containerWidth >= 1024) {
    if (abs === 1) {
      return {
        x: sign * containerWidth * 0.225,
        y: -14,
        scale: 0.85,
        opacity: 0.94,
        blur: 1.2,
        zIndex: 20,
      };
    }
    if (abs === 2) {
      return {
        x: sign * containerWidth * 0.355,
        y: -28,
        scale: 0.74,
        opacity: 0.82,
        blur: 2.5,
        zIndex: 10,
      };
    }
    return {
      x: sign * containerWidth * 0.285,
      y: -46,
      scale: 0.56,
      opacity: 0,
      blur: 6,
      zIndex: 1,
    };
  }

  // Tablet (768px – 1023px)
  if (containerWidth >= 768) {
    if (abs === 1) {
      return {
        x: sign * containerWidth * 0.25,
        y: -12,
        scale: 0.82,
        opacity: 0.92,
        blur: 1.5,
        zIndex: 20,
      };
    }
    if (abs === 2) {
      return {
        x: sign * containerWidth * 0.39,
        y: -24,
        scale: 0.68,
        opacity: 0.75,
        blur: 3,
        zIndex: 10,
      };
    }
    return {
      x: sign * containerWidth * 0.3,
      y: -40,
      scale: 0.5,
      opacity: 0,
      blur: 6,
      zIndex: 1,
    };
  }

  // Mobile (< 768px)
  if (abs === 1) {
    return {
      x: sign * containerWidth * 0.34,
      y: -10,
      scale: 0.78,
      opacity: 0.88,
      blur: 1.5,
      zIndex: 20,
    };
  }
  if (abs === 2) {
    return {
      x: sign * containerWidth * 0.54,
      y: -20,
      scale: 0.62,
      opacity: 0.45,
      blur: 3,
      zIndex: 10,
    };
  }
  return {
    x: sign * containerWidth * 0.42,
    y: -32,
    scale: 0.46,
    opacity: 0,
    blur: 5,
    zIndex: 1,
  };
}

/**
 * Clean editorial full-body mannequin silhouette SVG rendered ONLY if a local
 * `/images/looks/look-X.png` cutout has not been dropped into `public/images/looks/` yet.
 * Never shows a broken image icon and never draws a rectangular card box.
 */
function EditorialMannequinSilhouette({
  filename,
  compact = false,
}: {
  filename: string;
  compact?: boolean;
}) {
  return (
    <div className="relative flex h-full w-full flex-col items-center justify-end">
      <svg
        viewBox="0 0 220 520"
        fill="none"
        aria-hidden="true"
        className="h-full w-auto max-w-full drop-shadow-[0_14px_24px_rgba(10,10,10,0.08)]"
      >
        <defs>
          <linearGradient id="dreevv-mannequin" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#1D191A" stopOpacity="0.88" />
            <stop offset="55%" stopColor="#2A2224" stopOpacity="0.82" />
            <stop offset="100%" stopColor="#151213" stopOpacity="0.9" />
          </linearGradient>
        </defs>
        {/* Head */}
        <ellipse cx="110" cy="46" rx="22" ry="27" fill="url(#dreevv-mannequin)" />
        {/* Neck */}
        <rect x="100" y="70" width="20" height="18" rx="6" fill="url(#dreevv-mannequin)" />
        {/* Boxy Streetwear Shoulders & Oversized Hoodie / Jersey Torso */}
        <path
          d="M52 104C58 90 76 86 110 86C144 86 162 90 168 104L184 224C185 234 176 242 166 240L154 236L148 168L146 266C146 274 139 280 130 280H90C81 280 74 274 74 266L72 168L66 236L54 240C44 242 35 234 36 224L52 104Z"
          fill="url(#dreevv-mannequin)"
        />
        {/* Wide-Leg Architectural Trousers */}
        <path
          d="M74 276H146L154 468C154 474 149 478 143 478H118C113 478 110 474 110 468L108 352L106 468C106 474 103 478 98 478H73C67 478 62 474 62 468L74 276Z"
          fill="url(#dreevv-mannequin)"
        />
        {/* Sculpted Low-Top Sneakers */}
        <path
          d="M64 478H102L106 498C106 504 101 508 94 508H56C50 508 46 503 48 497L64 478Z"
          fill="#111111"
        />
        <path
          d="M118 478H156L172 497C174 503 170 508 164 508H126C119 508 114 504 114 498L118 478Z"
          fill="#111111"
        />
        {/* Subtle Crimson Accent Seam */}
        <line
          x1="110"
          y1="102"
          x2="110"
          y2="262"
          stroke="#E11D2E"
          strokeOpacity="0.45"
          strokeWidth="1.5"
          strokeDasharray="3 5"
        />
      </svg>

      {!compact && (
        <span className="pointer-events-none absolute bottom-10 rounded-full bg-white/80 px-2.5 py-1 font-mono text-[10px] tracking-[0.04em] whitespace-nowrap text-[#0A0A0A]/65 backdrop-blur-xs">
          Drop {filename} in /public/images/looks/
        </span>
      )}
    </div>
  );
}

interface CutoutAvatarProps {
  look: LookbookEntry;
  alt: string;
  compact?: boolean;
  className?: string;
}

function CutoutAvatar({
  look,
  alt,
  compact = false,
  className = "",
}: CutoutAvatarProps) {
  const [hasError, setHasError] = useState(false);

  if (hasError) {
    return (
      <EditorialMannequinSilhouette
        filename={look.filename}
        compact={compact}
      />
    );
  }

  return (
    /* eslint-disable-next-line @next/next/no-img-element */
    <img
      src={look.avatarSrc}
      alt={alt}
      draggable={false}
      onError={() => setHasError(true)}
      className={className}
    />
  );
}

interface DrawerBodyProps {
  look: LookbookEntry;
  items: ResolvedLookItem[];
  activeItemId: string | null;
  selectedSizes: Record<string, string>;
  addedItemIds: Record<string, boolean>;
  sizeErrorItemId: string | null;
  fullLookAdded: boolean;
  onSelectItem: (itemId: string) => void;
  onSelectSize: (itemId: string, size: string) => void;
  onAddItem: (item: ResolvedLookItem) => void;
  onAddFullLook: () => void;
  onClose: () => void;
  prefersReducedMotion: boolean | null;
}

function InThisLookDrawer({
  look,
  items,
  activeItemId,
  selectedSizes,
  addedItemIds,
  sizeErrorItemId,
  fullLookAdded,
  onSelectItem,
  onSelectSize,
  onAddItem,
  onAddFullLook,
  onClose,
  prefersReducedMotion,
}: DrawerBodyProps) {
  const { inStockItems, originalSubtotal, discountedTotal } = useMemo(
    () => getLookBundleTotals(items, look.bundleDiscountPercent),
    [items, look.bundleDiscountPercent]
  );

  return (
    <div className="flex h-full min-h-0 flex-col bg-[#0B0B0B] text-white">
      {/* Header */}
      <div className="flex shrink-0 items-center justify-between border-b border-white/10 px-5 py-4 sm:px-7 sm:py-5">
        <div>
          <h3 className="font-display text-lg leading-tight font-semibold tracking-[-0.02em] text-white sm:text-xl">
            In this look
          </h3>
          <p className="mt-0.5 font-sans text-xs text-white/50">
            {items.length} pieces
          </p>
        </div>

        <button
          type="button"
          onClick={onClose}
          aria-label="Close In this look drawer"
          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-white/15 bg-white/5 text-white transition-colors duration-200 hover:border-[#E11D2E] hover:bg-[#E11D2E] active:scale-95"
        >
          <X className="h-4 w-4" strokeWidth={1.9} />
        </button>
      </div>

      {/* Scrollable Piece List */}
      <div className="min-h-0 flex-1 space-y-2.5 overflow-y-auto overscroll-contain px-4 py-4 sm:px-7 sm:py-5">
        {items.map((item) => {
          const isExpanded = activeItemId === item.id;
          const isAdded = Boolean(addedItemIds[item.id]);
          const chosenSize =
            selectedSizes[item.id] ??
            (item.sizes.length === 1 ? item.sizes[0] : "");
          const hasSizeError = sizeErrorItemId === item.id;

          return (
            <div
              key={item.id}
              className={`overflow-hidden rounded-xl border transition-colors duration-200 ${
                isExpanded
                  ? "border-white/25 bg-white/[0.06]"
                  : "border-white/10 bg-white/[0.025] hover:border-white/20"
              }`}
            >
              {/* Row Header */}
              <button
                type="button"
                onClick={() => onSelectItem(item.id)}
                aria-expanded={isExpanded}
                className="flex w-full items-center gap-3.5 p-3 text-left sm:p-3.5"
              >
                <div className="h-14 w-14 shrink-0 overflow-hidden rounded-lg bg-[#1A1A1A]">
                  {item.image ? (
                    /* eslint-disable-next-line @next/next/no-img-element */
                    <img
                      src={item.image}
                      alt={item.title}
                      loading="lazy"
                      decoding="async"
                      className="h-full w-full object-cover object-center"
                    />
                  ) : (
                    <div className="flex h-full w-full items-center justify-center font-mono text-[10px] text-white/35 uppercase">
                      Item
                    </div>
                  )}
                </div>

                <div className="min-w-0 flex-1">
                  <p className="truncate font-sans text-sm font-medium text-white">
                    {item.title}
                  </p>
                  <p className="mt-0.5 font-sans text-xs text-white/50">
                    {item.category}
                  </p>
                  <div className="mt-1 flex items-center gap-2">
                    <span className="font-sans text-xs font-semibold text-white tabular-nums">
                      {formatPrice(item.price)}
                    </span>
                    {!item.inStock && (
                      <span className="rounded-full border border-white/15 bg-white/10 px-2 py-0.5 font-sans text-[10px] font-medium text-white/70">
                        Restocking Soon
                      </span>
                    )}
                  </div>
                </div>

                {/* Circular + / Checkmark Toggle */}
                <span
                  aria-hidden="true"
                  className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full border transition-all duration-200 ${
                    isAdded
                      ? "border-[#E11D2E] bg-[#E11D2E] text-white"
                      : isExpanded
                        ? "border-white bg-white text-[#0A0A0A]"
                        : "border-white/20 bg-white/5 text-white"
                  }`}
                >
                  {isAdded ? (
                    <Check className="h-3.5 w-3.5" strokeWidth={2.4} />
                  ) : (
                    <Plus
                      className={`h-3.5 w-3.5 transition-transform duration-200 ${
                        isExpanded ? "rotate-45" : ""
                      }`}
                      strokeWidth={2}
                    />
                  )}
                </span>
              </button>

              {/* Smoothly Expanding Size Picker + Add to Bag */}
              <AnimatePresence initial={false}>
                {isExpanded && (
                  <motion.div
                    initial={
                      prefersReducedMotion
                        ? { opacity: 0 }
                        : { height: 0, opacity: 0 }
                    }
                    animate={
                      prefersReducedMotion
                        ? { opacity: 1 }
                        : { height: "auto", opacity: 1 }
                    }
                    exit={
                      prefersReducedMotion
                        ? { opacity: 0 }
                        : { height: 0, opacity: 0 }
                    }
                    transition={{ duration: 0.28, ease: ZOOM_EASE }}
                    className="overflow-hidden border-t border-white/10"
                  >
                    <div className="space-y-3.5 p-3.5 sm:p-4">
                      {item.inStock ? (
                        <>
                          <div>
                            <div className="mb-2 flex items-center justify-between">
                              <span className="font-sans text-[11px] font-medium text-white/55">
                                Size
                              </span>
                              {hasSizeError && (
                                <span className="font-sans text-[11px] font-medium text-[#FF3B4E]">
                                  Select a size
                                </span>
                              )}
                            </div>

                            <div className="flex flex-wrap gap-1.5">
                              {item.sizes.map((size) => {
                                const isPicked = chosenSize === size;
                                return (
                                  <button
                                    key={size}
                                    type="button"
                                    onClick={() => onSelectSize(item.id, size)}
                                    aria-pressed={isPicked}
                                    className={`min-w-[40px] rounded-full border px-3 py-1.5 font-sans text-xs font-medium transition-all duration-150 active:scale-95 ${
                                      isPicked
                                        ? "border-white bg-white text-[#0A0A0A]"
                                        : hasSizeError
                                          ? "border-[#E11D2E]/70 bg-white/5 text-white hover:border-white"
                                          : "border-white/20 bg-white/5 text-white/80 hover:border-white/60 hover:text-white"
                                    }`}
                                  >
                                    {size}
                                  </button>
                                );
                              })}
                            </div>
                          </div>

                          <div className="flex flex-col gap-2">
                            <button
                              type="button"
                              onClick={() => onAddItem(item)}
                              className={`w-full rounded-full py-2.5 font-sans text-xs font-medium transition-colors duration-200 active:scale-[0.98] ${
                                isAdded
                                  ? "bg-[#E11D2E] text-white"
                                  : "bg-white text-[#0A0A0A] hover:bg-[#E11D2E] hover:text-white"
                              }`}
                            >
                              {isAdded ? "Added ✓" : "Add to bag"}
                            </button>

                            <Link
                              href={item.productHref}
                              className="inline-flex items-center justify-center gap-1 py-0.5 font-sans text-[11px] text-white/55 transition-colors hover:text-white"
                            >
                              <span>View product</span>
                              <ArrowRight className="h-3 w-3" strokeWidth={1.8} />
                            </Link>
                          </div>
                        </>
                      ) : (
                        <div className="flex items-center justify-between gap-3">
                          <span className="font-sans text-xs text-white/60">
                            Restocking Soon
                          </span>
                          <Link
                            href={item.productHref}
                            className="inline-flex shrink-0 items-center gap-1 rounded-full border border-white/25 px-3.5 py-1.5 font-sans text-xs font-medium text-white transition-colors hover:border-[#E11D2E] hover:bg-[#E11D2E]"
                          >
                            <span>View Product</span>
                            <ArrowRight className="h-3 w-3" strokeWidth={1.8} />
                          </Link>
                        </div>
                      )}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          );
        })}
      </div>

      {/* Sticky Bottom "Complete the look" Bundle Footer */}
      <div className="shrink-0 border-t border-white/10 bg-[#0B0B0B] px-5 pt-4 pb-[calc(1rem+env(safe-area-inset-bottom,0px))] sm:px-7 sm:py-5">
        <div className="mb-3 flex items-center gap-2">
          <span className="font-sans text-xs font-medium text-white/80">
            Complete the look
          </span>
          <span className="rounded-full border border-[#E11D2E]/40 bg-[#E11D2E]/15 px-2 py-0.5 font-mono text-[10px] font-semibold tracking-wider text-[#FF3B4E] uppercase">
            SAVE {look.bundleDiscountPercent}%
          </span>
        </div>

        <button
          type="button"
          disabled={inStockItems.length === 0}
          onClick={onAddFullLook}
          className={`flex w-full items-center justify-between rounded-full px-5 py-3.5 font-sans text-xs font-semibold transition-colors duration-200 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-40 sm:text-sm ${
            fullLookAdded
              ? "bg-[#E11D2E] text-white"
              : "bg-white text-[#0A0A0A] hover:bg-[#E11D2E] hover:text-white"
          }`}
        >
          <span>
            {fullLookAdded ? "Full look added ✓" : "Add full look"}
          </span>
          <span className="flex items-baseline gap-2 tabular-nums">
            {originalSubtotal > 0 && (
              <span className="text-xs font-normal line-through opacity-55">
                {formatPrice(originalSubtotal)}
              </span>
            )}
            <span className="font-bold">{formatPrice(discountedTotal)}</span>
          </span>
        </button>
      </div>
    </div>
  );
}

export function ShopTheFitLookbook() {
  const prefersReducedMotion = useReducedMotion();
  const { addToCart } = useCart();

  const [virtualIndex, setVirtualIndex] = useState(0);
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [activeItemId, setActiveItemId] = useState<string | null>(null);
  const [selectedSizes, setSelectedSizes] = useState<Record<string, string>>(
    {}
  );
  const [addedItemIds, setAddedItemIds] = useState<Record<string, boolean>>({});
  const [sizeErrorItemId, setSizeErrorItemId] = useState<string | null>(null);
  const [fullLookAdded, setFullLookAdded] = useState(false);
  const [bagToast, setBagToast] = useState<string | null>(null);
  const [devToast, setDevToast] = useState<string | null>(null);
  const [containerWidth, setContainerWidth] = useState(1440);

  const sectionRef = useRef<HTMLElement>(null);
  const stepTimersRef = useRef<number[]>([]);
  const touchStartXRef = useRef<number | null>(null);
  const toastTimerRef = useRef<number | null>(null);
  const devToastTimerRef = useRef<number | null>(null);
  const fullLookTimerRef = useRef<number | null>(null);

  const totalLooks = LOOKS_DATA.length;
  const activeLookIdx =
    ((virtualIndex % totalLooks) + totalLooks) % totalLooks;
  const isMobileViewport = containerWidth < 1024;

  const activeLook = LOOKS_DATA[activeLookIdx] ?? LOOKS_DATA[0];
  const resolvedItems = useMemo(
    () => resolveLookItems(activeLook),
    [activeLook]
  );
  const activeItem = useMemo(
    () => resolvedItems.find((it) => it.id === activeItemId) ?? null,
    [resolvedItems, activeItemId]
  );

  // Measure live full-width runway stage width via ResizeObserver
  useEffect(() => {
    const el = sectionRef.current;
    if (!el) return;

    const updateWidth = (w: number) => {
      if (w > 0) setContainerWidth(w);
    };
    updateWidth(el.getBoundingClientRect().width);

    const observer = new ResizeObserver((entries) => {
      const width = entries[0]?.contentRect.width;
      if (width) updateWidth(width);
    });
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  // Lock body scroll cleanly when mobile overlay is open
  useEffect(() => {
    if (!isDrawerOpen || !isMobileViewport) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, [isDrawerOpen, isMobileViewport]);

  // Escape closes drawer/zoom cleanly
  useEffect(() => {
    if (!isDrawerOpen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setIsDrawerOpen(false);
        setActiveItemId(null);
      }
    };
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [isDrawerOpen]);

  const clearStepQueue = useCallback(() => {
    for (const id of stepTimersRef.current) {
      window.clearTimeout(id);
    }
    stepTimersRef.current = [];
  }, []);

  useEffect(() => {
    return () => {
      clearStepQueue();
      if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
      if (devToastTimerRef.current)
        window.clearTimeout(devToastTimerRef.current);
      if (fullLookTimerRef.current)
        window.clearTimeout(fullLookTimerRef.current);
    };
  }, [clearStepQueue]);

  const showBagToast = useCallback((message: string) => {
    setBagToast(message);
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => {
      setBagToast(null);
    }, 2200);
  }, []);

  // Strict sequential stepping queue: never jumps ±2 in one frame; always orbits ±1 per tick
  const rotateBy = useCallback(
    (delta: number) => {
      if (delta === 0) return;
      clearStepQueue();
      setActiveItemId(null);
      setSizeErrorItemId(null);
      setFullLookAdded(false);

      const direction = delta > 0 ? 1 : -1;
      const steps = Math.abs(delta);

      setVirtualIndex((v) => v + direction);

      for (let i = 1; i < steps; i++) {
        const timerId = window.setTimeout(() => {
          setVirtualIndex((v) => v + direction);
        }, i * 210);
        stepTimersRef.current.push(timerId);
      }
    },
    [clearStepQueue]
  );

  const selectLookByTargetIndex = useCallback(
    (targetIdx: number) => {
      const delta = getShortestCircularDelta(
        activeLookIdx,
        targetIdx,
        totalLooks
      );
      rotateBy(delta);
    },
    [activeLookIdx, rotateBy, totalLooks]
  );

  const handleOpenDrawer = useCallback(() => {
    setIsDrawerOpen(true);
    setActiveItemId(null);
  }, []);

  const handleCloseDrawer = useCallback(() => {
    setIsDrawerOpen(false);
    setActiveItemId(null);
    setSizeErrorItemId(null);
  }, []);

  const handleSelectItem = useCallback((itemId: string) => {
    setActiveItemId((prev) => (prev === itemId ? null : itemId));
    setSizeErrorItemId(null);
  }, []);

  const handleSelectSize = useCallback((itemId: string, size: string) => {
    setSelectedSizes((prev) => ({ ...prev, [itemId]: size }));
    setSizeErrorItemId((prev) => (prev === itemId ? null : prev));
  }, []);

  const handleAddItem = useCallback(
    (item: ResolvedLookItem) => {
      if (!item.inStock) return;
      const chosenSize =
        selectedSizes[item.id] ??
        (item.sizes.length === 1 ? item.sizes[0] : "");

      if (!chosenSize) {
        setSizeErrorItemId(item.id);
        return;
      }

      addToCart({
        name: item.title,
        size: chosenSize,
        price: item.price,
        colorName: item.colorName,
        image: item.image,
      });

      setAddedItemIds((prev) => ({ ...prev, [item.id]: true }));
      showBagToast("Added to bag");
    },
    [addToCart, selectedSizes, showBagToast]
  );

  const handleAddFullLook = useCallback(() => {
    const inStockItems = resolvedItems.filter((it) => it.inStock);
    if (inStockItems.length === 0) return;

    const discountMultiplier = 1 - activeLook.bundleDiscountPercent / 100;
    const nextAdded: Record<string, boolean> = {};

    for (const item of inStockItems) {
      const size =
        selectedSizes[item.id] ??
        item.sizes[Math.min(1, item.sizes.length - 1)] ??
        item.sizes[0] ??
        "One Size";

      addToCart({
        name: item.title,
        size,
        price: Math.round(item.price * discountMultiplier),
        colorName: item.colorName,
        image: item.image,
      });
      nextAdded[item.id] = true;
    }

    setAddedItemIds((prev) => ({ ...prev, ...nextAdded }));
    setFullLookAdded(true);
    showBagToast("Full look added to bag");

    if (fullLookTimerRef.current) {
      window.clearTimeout(fullLookTimerRef.current);
    }
    fullLookTimerRef.current = window.setTimeout(() => {
      setFullLookAdded(false);
    }, 2200);
  }, [
    activeLook.bundleDiscountPercent,
    addToCart,
    resolvedItems,
    selectedSizes,
    showBagToast,
  ]);

  // Development-only Shift + Click hotspot coordinate helper
  const handleModelClick = (
    e: ReactMouseEvent<HTMLDivElement>,
    onNormalClick?: () => void
  ) => {
    if (IS_DEV && e.shiftKey) {
      e.preventDefault();
      e.stopPropagation();
      const rect = e.currentTarget.getBoundingClientRect();
      const x = Math.max(
        0,
        Math.min(100, ((e.clientX - rect.left) / rect.width) * 100)
      );
      const y = Math.max(
        0,
        Math.min(100, ((e.clientY - rect.top) / rect.height) * 100)
      );
      const xFixed = x.toFixed(1);
      const yFixed = y.toFixed(1);
      const snippet = `hotspot_x: ${xFixed}, hotspot_y: ${yFixed}`;

      console.log(`[ShopTheFit Dev Helper] ${snippet}`);

      try {
        void navigator.clipboard?.writeText(snippet);
      } catch {
        // Ignore clipboard errors in restricted contexts
      }

      setDevToast(`hotspot_x: ${xFixed}, hotspot_y: ${yFixed}`);
      if (devToastTimerRef.current) {
        window.clearTimeout(devToastTimerRef.current);
      }
      devToastTimerRef.current = window.setTimeout(() => {
        setDevToast(null);
      }, 3000);
      return;
    }

    onNormalClick?.();
  };

  // Horizontal touch swipe for mobile runway carousel
  const handleRunwayTouchStart = (e: ReactTouchEvent<HTMLDivElement>) => {
    if (isDrawerOpen) return;
    touchStartXRef.current = e.touches[0]?.clientX ?? null;
  };

  const handleRunwayTouchEnd = (e: ReactTouchEvent<HTMLDivElement>) => {
    if (isDrawerOpen || touchStartXRef.current === null) return;
    const endX = e.changedTouches[0]?.clientX;
    if (endX === undefined) return;
    const diff = touchStartXRef.current - endX;
    touchStartXRef.current = null;
    if (Math.abs(diff) > 45) {
      rotateBy(diff > 0 ? 1 : -1);
    }
  };

  const zoomScale = activeItem ? activeItem.zoomScale : 1;
  const zoomOrigin = activeItem
    ? `${activeItem.hotspot_x}% ${activeItem.hotspot_y}%`
    : "50% 50%";

  const stageStyle = {
    backgroundColor: "#FFFFFF",
    "--active-glow": "transparent",
  } as CSSProperties;

  return (
    <section
      ref={sectionRef}
      aria-label="Shop the Fit Runway Lookbook"
      style={stageStyle}
      className="relative h-[88dvh] min-h-[640px] max-h-[960px] w-full overflow-hidden bg-[#FFFFFF] text-[#0A0A0A] select-none md:h-[92vh]"
    >
      {/* Main Stage Wrapper (Full-Width Runway or Desktop 50/50 Split) */}
      <div
        onTouchStart={handleRunwayTouchStart}
        onTouchEnd={handleRunwayTouchEnd}
        className="relative flex h-full w-full flex-col lg:flex-row"
      >
        {/* LEFT / MAIN FRAMELESS STUDIO RUNWAY STAGE */}
        <motion.div
          layout={!prefersReducedMotion}
          transition={{ duration: 0.55, ease: ZOOM_EASE }}
          onClick={() => {
            if (isDrawerOpen && activeItemId) {
              setActiveItemId(null);
            }
          }}
          className={`relative flex h-full flex-col justify-end overflow-hidden px-5 pb-6 sm:px-8 md:px-12 md:pb-8 ${
            isDrawerOpen ? "w-full lg:w-1/2" : "w-full"
          }`}
        >
          {/* Giant Sleek Lowercase Background Typography (Bruno. Style) */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 flex items-center justify-center overflow-hidden select-none"
          >
            <AnimatePresence mode="wait" initial={false}>
              <motion.span
                key={activeLook.bgWord}
                initial={
                  prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: 18 }
                }
                animate={
                  prefersReducedMotion ? { opacity: 1 } : { opacity: 1, y: 0 }
                }
                exit={
                  prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: -18 }
                }
                transition={{ duration: 0.45, ease: ZOOM_EASE }}
                className={`font-display leading-none font-black tracking-[-0.02em] text-[#E11D2E]/85 uppercase ${
                  isDrawerOpen
                    ? "text-[22vw] lg:text-[12vw]"
                    : "text-[26vw] md:text-[20vw]"
                }`}
              >
                {activeLook.bgWord}
              </motion.span>
            </AnimatePresence>
          </div>

          {/* Frameless Cutout Standing Lineup — Full-Width 3D Circular Orbit (7 Continuous Virtual Slots) */}
          <div className="relative z-20 flex flex-1 items-center justify-center">
            {RELATIVE_SLOTS.map((rel) => {
              const slotIndex = virtualIndex + rel;
              const lookIndex =
                ((slotIndex % totalLooks) + totalLooks) % totalLooks;
              const look = LOOKS_DATA[lookIndex];
              const isCenter = rel === 0;
              const isHiddenEdge = Math.abs(rel) === 3;
              const hiddenByDrawer = isDrawerOpen && !isCenter;
              const isNonInteractive = isHiddenEdge || hiddenByDrawer;

              const pose = getOrbitPose(rel, containerWidth);
              const blurStr = prefersReducedMotion
                ? "blur(0px)"
                : `blur(${pose.blur}px)`;

              return (
                <motion.div
                  key={slotIndex}
                  initial={
                    isHiddenEdge
                      ? {
                          x: pose.x,
                          y: pose.y,
                          scale: pose.scale,
                          opacity: 0,
                          filter: blurStr,
                        }
                      : false
                  }
                  animate={{
                    x: hiddenByDrawer ? pose.x * 1.1 : pose.x,
                    y: pose.y,
                    scale: pose.scale,
                    opacity: hiddenByDrawer ? 0 : pose.opacity,
                    filter: blurStr,
                  }}
                  transition={
                    prefersReducedMotion
                      ? { duration: 0.2 }
                      : { duration: 0.58, ease: ZOOM_EASE }
                  }
                  style={{
                    zIndex: pose.zIndex,
                    pointerEvents: isNonInteractive ? "none" : "auto",
                  }}
                  className="absolute flex flex-col items-center justify-end will-change-transform"
                >
                  {/* Frameless Standing Model Container (ZERO card border, ZERO background, ZERO box shadow) */}
                  <div
                    role="button"
                    tabIndex={isNonInteractive ? -1 : 0}
                    aria-hidden={isNonInteractive ? "true" : undefined}
                    aria-label={
                      isCenter
                        ? `Inspect and shop ${look.title}`
                        : `Bring ${look.title} to center`
                    }
                    onKeyDown={(e) => {
                      if (e.key === "Enter" || e.key === " ") {
                        e.preventDefault();
                        if (isCenter) {
                          handleOpenDrawer();
                        } else {
                          rotateBy(rel);
                        }
                      }
                    }}
                    onClick={(e) => {
                      e.stopPropagation();
                      if (isCenter) {
                        handleModelClick(e, () => {
                          if (!isDrawerOpen) {
                            handleOpenDrawer();
                          } else if (activeItemId) {
                            setActiveItemId(null);
                          }
                        });
                      } else {
                        rotateBy(rel);
                      }
                    }}
                    className="relative flex h-[54vh] max-h-[560px] min-h-[340px] cursor-pointer items-end justify-center bg-transparent focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#E11D2E] sm:h-[58vh] lg:h-[63vh]"
                  >
                    <motion.div
                      animate={
                        isCenter && isDrawerOpen && !isMobileViewport
                          ? { scale: prefersReducedMotion ? 1 : zoomScale }
                          : { scale: 1 }
                      }
                      transition={{ duration: 0.65, ease: ZOOM_EASE }}
                      style={{
                        transformOrigin:
                          isCenter && isDrawerOpen ? zoomOrigin : "50% 50%",
                      }}
                      className="relative flex h-full items-end justify-center will-change-transform"
                    >
                      <CutoutAvatar
                        look={look}
                        alt={look.title}
                        className="h-[54vh] max-h-[560px] min-h-[340px] w-auto max-w-none rounded-none border-0 bg-transparent object-contain shadow-none sm:h-[58vh] lg:h-[63vh]"
                      />

                      {/* Pulsing Crimson Hotspot Dot + Counter-Scaled Crisp White Pill Label (Desktop Split View) */}
                      <AnimatePresence>
                        {isCenter &&
                          isDrawerOpen &&
                          !isMobileViewport &&
                          activeItem && (
                            <motion.div
                              key={activeItem.id}
                              initial={{ opacity: 0, scale: 0.5 }}
                              animate={{
                                opacity: 1,
                                scale: prefersReducedMotion
                                  ? 1
                                  : 1 / activeItem.zoomScale,
                              }}
                              exit={{ opacity: 0, scale: 0.5 }}
                              transition={{ duration: 0.3, ease: ZOOM_EASE }}
                              style={{
                                left: `${activeItem.hotspot_x}%`,
                                top: `${activeItem.hotspot_y}%`,
                              }}
                              className="pointer-events-none absolute z-30 -translate-x-1/2 -translate-y-1/2"
                            >
                              <div className="relative flex items-center justify-center">
                                <span className="absolute h-7 w-7 animate-ping rounded-full bg-[#E11D2E]/45" />
                                <span className="relative flex h-4 w-4 items-center justify-center rounded-full bg-white shadow-md">
                                  <span className="h-2 w-2 rounded-full bg-[#E11D2E]" />
                                </span>

                                <div className="absolute left-6 rounded-full bg-white px-2.5 py-1 text-[11px] font-medium whitespace-nowrap text-[#0A0A0A] shadow-xl">
                                  <span>{activeItem.title}</span>
                                  <span className="ml-2 font-semibold text-[#E11D2E] tabular-nums">
                                    {formatPrice(activeItem.price)}
                                  </span>
                                </div>
                              </div>
                            </motion.div>
                          )}
                      </AnimatePresence>
                    </motion.div>
                  </div>

                  {/* Realistic Soft Elliptical Ground Contact Shadow Directly Under Shoes */}
                  <div
                    aria-hidden="true"
                    className={`pointer-events-none -mt-2 h-[16px] w-[140px] rounded-full bg-black/20 blur-md transition-opacity duration-500 md:w-[190px] ${
                      isCenter && activeItem ? "opacity-0" : "opacity-100"
                    }`}
                  />
                </motion.div>
              );
            })}
          </div>

          {/* Minimal Bruno. Bottom Chrome (No Clutter, No Capsule, No Round Avatars) */}
          <motion.div
            initial={prefersReducedMotion ? false : { opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.15 }}
            transition={{ duration: 0.5, ease: ZOOM_EASE }}
            className="relative z-30 flex items-end justify-between gap-4"
          >
            {isDrawerOpen ? (
              <div className="flex w-full items-center justify-center">
                <AnimatePresence>
                  {activeItem && (
                    <motion.button
                      type="button"
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: 8 }}
                      transition={{ duration: 0.2 }}
                      onClick={(e) => {
                        e.stopPropagation();
                        setActiveItemId(null);
                      }}
                      className="inline-flex items-center gap-1.5 rounded-full border border-black/10 bg-white/85 px-4 py-1.5 font-sans text-xs font-medium text-[#0A0A0A] shadow-xs backdrop-blur-md transition-colors hover:border-[#E11D2E] hover:text-[#E11D2E] active:scale-95"
                    >
                      <RotateCcw className="h-3.5 w-3.5" strokeWidth={1.9} />
                      <span>Reset view</span>
                    </motion.button>
                  )}
                </AnimatePresence>
              </div>
            ) : (
              <div className="relative flex w-full flex-col items-center gap-4 md:flex-row md:items-end md:justify-between">
                {/* Bottom-Left Big Condensed Editorial Copy */}
                <div className="text-center md:text-left">
                  <p className="font-display text-3xl leading-[0.92] font-black tracking-[-0.01em] text-[#0A0A0A] uppercase md:text-4xl">
                    FIVE LOOKS,{" "}
                    <span className="text-[#E11D2E]">ONE FLOOR.</span>
                  </p>
                  <p className="mt-1 font-sans text-xs font-medium text-[#0A0A0A]/65 md:text-sm">
                    Click a look to inspect &amp; shop the pieces.
                  </p>
                </div>

                {/* Bottom-Center Open Vertical Cutout Thumbnail Strip (Bruno. Style) */}
                <div className="flex items-center gap-2.5 md:absolute md:bottom-0 md:left-1/2 md:-translate-x-1/2">
                  <button
                    type="button"
                    onClick={() => rotateBy(-1)}
                    aria-label="Previous look"
                    className="flex h-8 w-8 items-center justify-center text-[#0A0A0A]/70 transition-colors hover:text-[#E11D2E] active:scale-90"
                  >
                    <ArrowLeft className="h-4 w-4" strokeWidth={1.7} />
                  </button>

                  <div className="flex items-end gap-2">
                    {LOOKS_DATA.map((look, idx) => {
                      const isActive = idx === activeLookIdx;
                      return (
                        <button
                          key={look.id}
                          type="button"
                          onClick={() => selectLookByTargetIndex(idx)}
                          aria-label={`Select ${look.title}`}
                          aria-current={isActive ? "true" : undefined}
                          className={`flex h-12 w-9 items-end justify-center border-[1.5px] bg-transparent p-0.5 transition-all duration-200 md:h-14 md:w-10 ${
                            isActive
                              ? "border-[#E11D2E] opacity-100"
                              : "border-transparent opacity-60 hover:opacity-100"
                          }`}
                        >
                          <CutoutAvatar
                            look={look}
                            alt=""
                            compact
                            className="h-full w-auto object-contain object-bottom"
                          />
                        </button>
                      );
                    })}
                  </div>

                  <button
                    type="button"
                    onClick={() => rotateBy(1)}
                    aria-label="Next look"
                    className="flex h-8 w-8 items-center justify-center text-[#0A0A0A]/70 transition-colors hover:text-[#E11D2E] active:scale-90"
                  >
                    <ArrowRight className="h-4 w-4" strokeWidth={1.7} />
                  </button>
                </div>

                {/* Empty right spacer to keep layout balanced on desktop */}
                <div aria-hidden="true" className="hidden w-44 md:block" />
              </div>
            )}
          </motion.div>
        </motion.div>

        {/* DESKTOP RIGHT 50% MATTE-BLACK "IN THIS LOOK" DRAWER */}
        <AnimatePresence>
          {isDrawerOpen && (
            <motion.aside
              key="desktop-bruno-drawer"
              initial={
                prefersReducedMotion ? { opacity: 0 } : { x: "100%", opacity: 0 }
              }
              animate={
                prefersReducedMotion ? { opacity: 1 } : { x: 0, opacity: 1 }
              }
              exit={
                prefersReducedMotion ? { opacity: 0 } : { x: "100%", opacity: 0 }
              }
              transition={
                prefersReducedMotion
                  ? { duration: 0.2 }
                  : { type: "spring", bounce: 0, duration: 0.42 }
              }
              className="hidden h-full w-1/2 shrink-0 border-l border-white/10 bg-[#0B0B0B] lg:flex lg:flex-col"
            >
              <InThisLookDrawer
                look={activeLook}
                items={resolvedItems}
                activeItemId={activeItemId}
                selectedSizes={selectedSizes}
                addedItemIds={addedItemIds}
                sizeErrorItemId={sizeErrorItemId}
                fullLookAdded={fullLookAdded}
                onSelectItem={handleSelectItem}
                onSelectSize={handleSelectSize}
                onAddItem={handleAddItem}
                onAddFullLook={handleAddFullLook}
                onClose={handleCloseDrawer}
                prefersReducedMotion={prefersReducedMotion}
              />
            </motion.aside>
          )}
        </AnimatePresence>
      </div>

      {/* MOBILE ACTIVE VIEW (< lg): Top 44% Soft-Red Cutout Stage + Bottom 56% Matte-Black Drawer */}
      <AnimatePresence>
        {isDrawerOpen && isMobileViewport && (
          <motion.div
            key="mobile-bruno-modal"
            role="dialog"
            aria-modal="true"
            aria-label={`Shop ${activeLook.title}`}
            initial={prefersReducedMotion ? { opacity: 0 } : { y: "100%" }}
            animate={prefersReducedMotion ? { opacity: 1 } : { y: 0 }}
            exit={prefersReducedMotion ? { opacity: 0 } : { y: "100%" }}
            transition={
              prefersReducedMotion
                ? { duration: 0.18 }
                : { type: "spring", bounce: 0, duration: 0.38 }
            }
            className="fixed inset-0 z-50 flex h-[100dvh] flex-col bg-[#0B0B0B] lg:hidden"
          >
            {/* Top 44%: Soft-Red Studio Stage with Active Cutout Model & Live Auto-Zoom */}
            <div
              style={stageStyle}
              onClick={() => {
                if (activeItemId) setActiveItemId(null);
              }}
              className="relative flex h-[44%] w-full shrink-0 items-end justify-center overflow-hidden pt-[env(safe-area-inset-top,0px)] pb-3"
            >
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0"
                style={{
                  background:
                    "radial-gradient(ellipse 64% 58% at 50% 48%, var(--active-glow) 0%, rgba(225, 29, 46, 0.03) 52%, transparent 80%)",
                }}
              />

              <span
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 flex items-center justify-center font-display text-[24vw] leading-none font-black tracking-[-0.02em] text-[#E11D2E]/85 uppercase select-none"
              >
                {activeLook.bgWord}
              </span>

              {/* Top-Right Close Button */}
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  handleCloseDrawer();
                }}
                aria-label="Close look view"
                className="absolute top-[calc(0.75rem+env(safe-area-inset-top,0px))] right-3 z-30 flex h-9 w-9 items-center justify-center rounded-full bg-[#0A0A0A]/80 text-white backdrop-blur-md active:scale-90"
              >
                <X className="h-4 w-4" strokeWidth={2} />
              </button>

              {/* Reset View Pill */}
              {activeItem && (
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setActiveItemId(null);
                  }}
                  className="absolute bottom-3 left-3 z-30 inline-flex items-center gap-1.5 rounded-full bg-white/90 px-3 py-1 font-sans text-[11px] font-medium text-[#0A0A0A] shadow-xs backdrop-blur-md active:scale-95"
                >
                  <RotateCcw className="h-3 w-3" strokeWidth={1.9} />
                  <span>Reset view</span>
                </button>
              )}

              {/* Frameless Cutout Model Container */}
              <div
                onClick={(e) => {
                  e.stopPropagation();
                  handleModelClick(e, () => {
                    if (activeItemId) setActiveItemId(null);
                  });
                }}
                className="relative z-10 flex h-[92%] items-end justify-center bg-transparent"
              >
                <motion.div
                  animate={{ scale: prefersReducedMotion ? 1 : zoomScale }}
                  transition={{ duration: 0.6, ease: ZOOM_EASE }}
                  style={{ transformOrigin: zoomOrigin }}
                  className="relative flex h-full items-end justify-center will-change-transform"
                >
                  <CutoutAvatar
                    look={activeLook}
                    alt={activeLook.title}
                    className="h-full w-auto max-w-none rounded-none border-0 bg-transparent object-contain shadow-none"
                  />

                  <AnimatePresence>
                    {activeItem && (
                      <motion.div
                        key={activeItem.id}
                        initial={{ opacity: 0, scale: 0.5 }}
                        animate={{
                          opacity: 1,
                          scale: prefersReducedMotion
                            ? 1
                            : 1 / activeItem.zoomScale,
                        }}
                        exit={{ opacity: 0, scale: 0.5 }}
                        transition={{ duration: 0.28, ease: ZOOM_EASE }}
                        style={{
                          left: `${activeItem.hotspot_x}%`,
                          top: `${activeItem.hotspot_y}%`,
                        }}
                        className="pointer-events-none absolute z-30 -translate-x-1/2 -translate-y-1/2"
                      >
                        <div className="relative flex items-center justify-center">
                          <span className="absolute h-6 w-6 animate-ping rounded-full bg-[#E11D2E]/45" />
                          <span className="relative flex h-3.5 w-3.5 items-center justify-center rounded-full bg-white shadow-md">
                            <span className="h-2 w-2 rounded-full bg-[#E11D2E]" />
                          </span>
                          <div className="absolute top-5 rounded-full bg-white px-2.5 py-0.5 text-[10px] font-medium whitespace-nowrap text-[#0A0A0A] shadow-lg">
                            {formatPrice(activeItem.price)}
                          </div>
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </motion.div>
              </div>
            </div>

            {/* Bottom 56%: Scrollable Dark Piece List + Sticky Bundle Footer */}
            <div className="h-[56%] min-h-0 w-full">
              <InThisLookDrawer
                look={activeLook}
                items={resolvedItems}
                activeItemId={activeItemId}
                selectedSizes={selectedSizes}
                addedItemIds={addedItemIds}
                sizeErrorItemId={sizeErrorItemId}
                fullLookAdded={fullLookAdded}
                onSelectItem={handleSelectItem}
                onSelectSize={handleSelectSize}
                onAddItem={handleAddItem}
                onAddFullLook={handleAddFullLook}
                onClose={handleCloseDrawer}
                prefersReducedMotion={prefersReducedMotion}
              />
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Minimal Floating Bag Toast */}
      <AnimatePresence>
        {bagToast && (
          <motion.div
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 10 }}
            transition={{ duration: 0.2 }}
            className="pointer-events-none fixed bottom-6 left-1/2 z-[60] -translate-x-1/2 rounded-full border border-white/15 bg-[#0B0B0B] px-4 py-2 font-sans text-xs font-medium text-white shadow-xl"
          >
            {bagToast}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Development-Only Shift+Click Coordinate Helper Toast */}
      {IS_DEV && (
        <AnimatePresence>
          {devToast && (
            <motion.div
              initial={{ opacity: 0, y: -12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.2 }}
              className="pointer-events-none fixed top-20 left-1/2 z-[70] -translate-x-1/2 rounded-full border border-[#E11D2E]/50 bg-[#0B0B0B]/95 px-4 py-2 font-mono text-[11px] font-medium text-white shadow-2xl"
            >
              Copied: {devToast}
            </motion.div>
          )}
        </AnimatePresence>
      )}
    </section>
  );
}
