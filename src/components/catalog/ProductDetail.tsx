"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import {
  ArrowRight,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Heart,
  Ruler,
  ShoppingBag,
  X,
  ZoomIn,
} from "lucide-react";
import { formatPrice, type StoreCategory } from "@/src/config/store";
import type { Product } from "@/src/data/products";
import { useCart } from "@/src/context/CartContext";
import {
  getDiscountPercent,
  getSizeStock,
  hasVisibleColorSwatches,
  isNewArrivalProduct,
} from "@/src/lib/catalog";
import { EditorialProductCard } from "@/src/components/catalog/EditorialProductCard";

const EASE_OUT: [number, number, number, number] = [0.22, 1, 0.36, 1];

const COLOR_SWATCH_MAP: Record<string, string> = {
  black: "#111111",
  "core black": "#1A1A1A",
  white: "#FFFFFF",
  "cloud white": "#F5F5F5",
  "off white": "#F5F2EB",
  grey: "#9CA3AF",
  gray: "#9CA3AF",
  charcoal: "#374151",
  cream: "#F5F0E6",
  beige: "#D6C7B2",
  brown: "#6B4423",
  tan: "#C29B6C",
  olive: "#556B2F",
  navy: "#1E293B",
  blue: "#2563EB",
  "sky blue": "#38BDF8",
  red: "#E11D2E",
  crimson: "#E11D2E",
  burgundy: "#7F1D1D",
  maroon: "#7F1D1D",
  green: "#15803D",
  pink: "#F472B6",
  yellow: "#EAB308",
  gold: "#CA8A04",
  orange: "#F97316",
  purple: "#7C3AED",
};

function getSwatchDotBackground(colorName: string, hex?: string): string {
  const lower = colorName.trim().toLowerCase();
  if (lower.includes("multi") || lower.includes("zebra")) {
    return "repeating-linear-gradient(135deg, #111111 0px, #111111 4px, #FFFFFF 4px, #FFFFFF 8px)";
  }
  const mapped = COLOR_SWATCH_MAP[lower];
  const cleaned = hex?.trim();
  if (
    cleaned &&
    cleaned.toLowerCase() !== "#181818" &&
    !(cleaned.toLowerCase() === "#111111" && mapped && mapped !== "#111111")
  ) {
    return cleaned;
  }
  return mapped ?? cleaned ?? "#181818";
}

interface SizeGuideModalProps {
  category: StoreCategory;
  onClose: () => void;
}

function SizeGuideModal({ category, onClose }: SizeGuideModalProps) {
  const prefersReducedMotion = useReducedMotion();
  const [unit, setUnit] = useState<"in" | "cm">("in");

  useEffect(() => {
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKey);
    };
  }, [onClose]);

  const isFootwear = category === "Sneakers";

  const sneakerRows = [
    { eu: "40", us: "7", uk: "6.5", cm: 25.0 },
    { eu: "41", us: "8", uk: "7.5", cm: 26.0 },
    { eu: "42", us: "8.5", uk: "8", cm: 26.5 },
    { eu: "43", us: "9.5", uk: "9", cm: 27.5 },
    { eu: "44", us: "10", uk: "9.5", cm: 28.0 },
    { eu: "45", us: "11", uk: "10.5", cm: 29.0 },
  ];

  const apparelRows = [
    { size: "S", chestIn: 42, lengthIn: 27, shoulderIn: 20.5 },
    { size: "M", chestIn: 44, lengthIn: 28, shoulderIn: 21.5 },
    { size: "L", chestIn: 46, lengthIn: 29, shoulderIn: 22.5 },
    { size: "XL", chestIn: 48, lengthIn: 30, shoulderIn: 23.5 },
    { size: "XXL", chestIn: 50, lengthIn: 31, shoulderIn: 24.5 },
  ];

  const fmtMeasure = (inches: number) =>
    unit === "in" ? `${inches}"` : `${(inches * 2.54).toFixed(1)} cm`;

  const fmtFoot = (cm: number) =>
    unit === "cm" ? `${cm.toFixed(1)} cm` : `${(cm / 2.54).toFixed(1)}"`;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Size Guide"
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
    >
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        transition={{ duration: 0.2 }}
        onClick={onClose}
        aria-hidden="true"
        className="fixed inset-0 bg-black/55 backdrop-blur-xs"
      />

      <motion.div
        initial={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: 12 }}
        transition={{ duration: 0.24, ease: EASE_OUT }}
        className="relative z-10 w-full max-w-lg overflow-hidden bg-[#FFFFFF] text-[#0A0A0A] shadow-2xl"
      >
        <div className="flex items-center justify-between border-b border-neutral-200 px-5 py-4">
          <div className="flex items-center gap-2">
            <Ruler className="h-4 w-4 text-[#E11D2E]" strokeWidth={2} />
            <h2 className="font-sans text-lg leading-none font-semibold tracking-[-0.01em] text-[#111111]">
              Size Guide
            </h2>
          </div>

          <div className="flex items-center gap-2">
            {/* Inches / CM Toggle */}
            <div className="inline-flex border border-neutral-300 bg-neutral-50 p-0.5">
              <button
                type="button"
                onClick={() => setUnit("in")}
                className={`px-2.5 py-1 font-sans text-[11px] font-semibold uppercase transition-colors ${
                  unit === "in"
                    ? "bg-[#111111] text-white"
                    : "text-neutral-600 hover:text-[#111111]"
                }`}
              >
                IN
              </button>
              <button
                type="button"
                onClick={() => setUnit("cm")}
                className={`px-2.5 py-1 font-sans text-[11px] font-semibold uppercase transition-colors ${
                  unit === "cm"
                    ? "bg-[#111111] text-white"
                    : "text-neutral-600 hover:text-[#111111]"
                }`}
              >
                CM
              </button>
            </div>

            <button
              type="button"
              onClick={onClose}
              aria-label="Close size guide"
              className="flex h-8 w-8 items-center justify-center rounded-full text-neutral-600 transition-colors hover:bg-neutral-100 hover:text-[#0A0A0A]"
            >
              <X className="h-4 w-4" strokeWidth={2} />
            </button>
          </div>
        </div>

        <div className="max-h-[70dvh] overflow-x-auto overflow-y-auto p-5">
          {isFootwear ? (
            <table className="w-full border-collapse text-left font-sans text-xs">
              <thead>
                <tr className="border-b border-neutral-200 bg-neutral-50 text-[10.5px] font-semibold tracking-[0.08em] text-neutral-500 uppercase">
                  <th className="px-3 py-2.5">EU</th>
                  <th className="px-3 py-2.5">US</th>
                  <th className="px-3 py-2.5">UK</th>
                  <th className="px-3 py-2.5">Foot Length</th>
                </tr>
              </thead>
              <tbody>
                {sneakerRows.map((row) => (
                  <tr
                    key={row.eu}
                    className="border-b border-neutral-100 tabular-nums"
                  >
                    <td className="px-3 py-2.5 font-semibold text-[#111111] uppercase">
                      {row.eu}
                    </td>
                    <td className="px-3 py-2.5 text-neutral-600">{row.us}</td>
                    <td className="px-3 py-2.5 text-neutral-600">{row.uk}</td>
                    <td className="px-3 py-2.5 text-neutral-600">
                      {fmtFoot(row.cm)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
            <table className="w-full border-collapse text-left font-sans text-xs">
              <thead>
                <tr className="border-b border-neutral-200 bg-neutral-50 text-[10.5px] font-semibold tracking-[0.08em] text-neutral-500 uppercase">
                  <th className="px-3 py-2.5">Size</th>
                  <th className="px-3 py-2.5">Chest</th>
                  <th className="px-3 py-2.5">Length</th>
                  <th className="px-3 py-2.5">Shoulder</th>
                </tr>
              </thead>
              <tbody>
                {apparelRows.map((row) => (
                  <tr
                    key={row.size}
                    className="border-b border-neutral-100 tabular-nums"
                  >
                    <td className="px-3 py-2.5 font-semibold text-[#111111] uppercase">
                      {row.size}
                    </td>
                    <td className="px-3 py-2.5 text-neutral-600">
                      {fmtMeasure(row.chestIn)}
                    </td>
                    <td className="px-3 py-2.5 text-neutral-600">
                      {fmtMeasure(row.lengthIn)}
                    </td>
                    <td className="px-3 py-2.5 text-neutral-600">
                      {fmtMeasure(row.shoulderIn)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}

          <p className="mt-4 font-sans text-xs leading-relaxed text-neutral-500">
            {isFootwear
              ? "Standard EU calibration. Between sizes? We recommend sizing up for relaxed daily comfort."
              : "Relaxed studio boxy drape. Measurements are taken flat and may vary by ±0.5 inch."}
          </p>
        </div>
      </motion.div>
    </div>
  );
}

interface LightboxModalProps {
  images: string[];
  activeIdx: number;
  productName: string;
  onSelect: (idx: number) => void;
  onClose: () => void;
}

function ImageLightboxModal({
  images,
  activeIdx,
  productName,
  onSelect,
  onClose,
}: LightboxModalProps) {
  useEffect(() => {
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
      if (e.key === "ArrowRight") onSelect((activeIdx + 1) % images.length);
      if (e.key === "ArrowLeft")
        onSelect((activeIdx - 1 + images.length) % images.length);
    };
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKey);
    };
  }, [activeIdx, images.length, onClose, onSelect]);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`${productName} image zoom`}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/90 p-4 backdrop-blur-sm"
      onClick={onClose}
    >
      <button
        type="button"
        onClick={onClose}
        aria-label="Close zoom preview"
        className="absolute top-5 right-5 z-20 flex h-10 w-10 items-center justify-center rounded-full bg-white/10 text-white transition-colors hover:bg-white hover:text-[#0A0A0A]"
      >
        <X className="h-5 w-5" strokeWidth={2} />
      </button>

      {images.length > 1 && (
        <>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onSelect((activeIdx - 1 + images.length) % images.length);
            }}
            aria-label="Previous image"
            className="absolute left-4 z-20 flex h-10 w-10 items-center justify-center rounded-full bg-white/10 text-white transition-colors hover:bg-white hover:text-[#0A0A0A]"
          >
            <ChevronLeft className="h-5 w-5" strokeWidth={2} />
          </button>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onSelect((activeIdx + 1) % images.length);
            }}
            aria-label="Next image"
            className="absolute right-4 z-20 flex h-10 w-10 items-center justify-center rounded-full bg-white/10 text-white transition-colors hover:bg-white hover:text-[#0A0A0A]"
          >
            <ChevronRight className="h-5 w-5" strokeWidth={2} />
          </button>
        </>
      )}

      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={images[activeIdx]}
        alt={`${productName} — angle ${activeIdx + 1}`}
        onClick={(e) => e.stopPropagation()}
        className="max-h-[88dvh] max-w-[92vw] object-contain"
      />

      <span className="absolute bottom-5 font-sans text-xs font-medium tracking-[0.14em] text-white/80 tabular-nums">
        {String(activeIdx + 1).padStart(2, "0")} /{" "}
        {String(images.length).padStart(2, "0")}
      </span>
    </div>
  );
}

interface ProductDetailProps {
  product: Product;
  similarProducts?: Product[];
  relatedProducts: Product[];
  initialColorName?: string;
}

export function ProductDetail({
  product,
  relatedProducts,
  initialColorName,
}: ProductDetailProps) {
  const prefersReducedMotion = useReducedMotion();
  const { addToCart, openCart, isWishlisted, toggleWishlist } = useCart();

  const productWithStock = product as Product & {
    colorSizeVariants?: Record<
      string,
      { size: string; stock: number; variantId?: string; price?: number }[]
    >;
  };

  const getStockMapForColor = (colorName?: string): Record<string, number> => {
    const map: Record<string, number> = {};
    const perColorMap = productWithStock.colorSizeVariants;
    if (perColorMap && colorName) {
      const colorEntries = perColorMap[colorName] ?? [];
      const bySize = new Map(
        colorEntries.map((entry) => [entry.size, entry.stock])
      );
      for (const sz of product.sizes) {
        map[sz] = bySize.get(sz) ?? 0;
      }
      return map;
    }
    for (const sz of product.sizes) {
      map[sz] = getSizeStock(product, sz);
    }
    return map;
  };

  const resolvedInitialColorIdx = (() => {
    if (!initialColorName) return 0;
    const target = initialColorName.trim().toLowerCase();
    const found = product.colors.findIndex(
      (c) => c.name.trim().toLowerCase() === target
    );
    return found >= 0 ? found : 0;
  })();

  const [selectedColorIdx, setSelectedColorIdx] = useState(
    resolvedInitialColorIdx
  );
  const [activeImageIdx, setActiveImageIdx] = useState(0);
  const [mobileSlideIdx, setMobileSlideIdx] = useState(0);
  const [selectedSize, setSelectedSize] = useState<string | null>(() => {
    const initialColorNameVal = product.colors[resolvedInitialColorIdx]?.name;
    const initialMap = getStockMapForColor(initialColorNameVal);
    const firstInStock = product.sizes.find((sz) => (initialMap[sz] ?? 0) > 0);
    return firstInStock ?? null;
  });
  const [sizeError, setSizeError] = useState(false);
  const [addedFeedback, setAddedFeedback] = useState(false);
  const [buyFeedback, setBuyFeedback] = useState(false);
  const [sizeShakeKey, setSizeShakeKey] = useState(0);
  const [isSizeGuideOpen, setIsSizeGuideOpen] = useState(false);
  const [isLightboxOpen, setIsLightboxOpen] = useState(false);
  const [openAccordion, setOpenAccordion] = useState<
    "description" | "materials" | "delivery" | null
  >("description");
  const [showMobileStickyBar, setShowMobileStickyBar] = useState(false);

  const primaryCtaRef = useRef<HTMLDivElement>(null);
  const sizeSectionRef = useRef<HTMLDivElement>(null);
  const mobileCarouselRef = useRef<HTMLDivElement>(null);

  const activeColor = product.colors[selectedColorIdx] ?? product.colors[0];
  const images = useMemo(
    () => (activeColor?.images ?? []).filter(Boolean),
    [activeColor]
  );

  const sizeStockMap = useMemo(() => {
    const map: Record<string, number> = {};
    const perColorMap = productWithStock.colorSizeVariants;
    if (perColorMap && activeColor?.name) {
      const colorEntries = perColorMap[activeColor.name] ?? [];
      const bySize = new Map(
        colorEntries.map((entry) => [entry.size, entry.stock])
      );
      for (const sz of product.sizes) {
        map[sz] = bySize.get(sz) ?? 0;
      }
      return map;
    }
    for (const sz of product.sizes) {
      map[sz] = getSizeStock(product, sz);
    }
    return map;
  }, [product, productWithStock.colorSizeVariants, activeColor]);

  const activeVariantInfo = useMemo(() => {
    if (!selectedSize || !activeColor?.name) return null;
    const entries = productWithStock.colorSizeVariants?.[activeColor.name];
    return entries?.find((e) => e.size === selectedSize) ?? null;
  }, [productWithStock.colorSizeVariants, activeColor, selectedSize]);

  const activePrice = activeVariantInfo?.price ?? product.price;

  const totalStock = useMemo(
    () => Object.values(sizeStockMap).reduce((sum, n) => sum + n, 0),
    [sizeStockMap]
  );
  const isSoldOut = totalStock <= 0;
  const selectedSizeStock = selectedSize ? (sizeStockMap[selectedSize] ?? 0) : 0;

  const handleSelectColor = (idx: number) => {
    const nextColor = product.colors[idx];
    setSelectedColorIdx(idx);
    setActiveImageIdx(0);
    setMobileSlideIdx(0);
    setSizeError(false);
    if (mobileCarouselRef.current) {
      mobileCarouselRef.current.scrollTo({ left: 0 });
    }
    if (nextColor) {
      const nextStockMap = getStockMapForColor(nextColor.name);
      if (selectedSize && (nextStockMap[selectedSize] ?? 0) > 0) {
        return;
      }
      const firstInStock = product.sizes.find(
        (sz) => (nextStockMap[sz] ?? 0) > 0
      );
      setSelectedSize(firstInStock ?? null);
    }
  };

  const discountPct = getDiscountPercent(product);
  const isNew = isNewArrivalProduct(product);
  const wishlisted = isWishlisted(product.id);

  // Observe primary CTA to toggle slim glassy mobile sticky bottom bar
  useEffect(() => {
    const el = primaryCtaRef.current;
    if (!el || typeof IntersectionObserver === "undefined") return;

    const observer = new IntersectionObserver(
      ([entry]) => {
        setShowMobileStickyBar(!entry.isIntersecting);
      },
      { threshold: 0.1 }
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const handleMobileCarouselScroll = () => {
    const container = mobileCarouselRef.current;
    if (!container || container.clientWidth === 0) return;
    const idx = Math.round(container.scrollLeft / container.clientWidth);
    setMobileSlideIdx(Math.max(0, Math.min(images.length - 1, idx)));
  };

  const handleAddToBag = () => {
    if (isSoldOut) return;
    if (!selectedSize) {
      setSizeError(true);
      setSizeShakeKey((k) => k + 1);
      sizeSectionRef.current?.scrollIntoView({
        behavior: "smooth",
        block: "center",
      });
      return;
    }

    addToCart({
      productId: product.id,
      variantId: activeVariantInfo?.variantId,
      name: product.name,
      size: selectedSize,
      price: activePrice,
      colorName: activeColor?.name,
      image: images[0],
    });

    setSizeError(false);
    setAddedFeedback(true);
    window.setTimeout(() => setAddedFeedback(false), 1600);
  };

  const handleBuyNow = () => {
    if (isSoldOut || buyFeedback) return;
    if (!selectedSize) {
      setSizeError(true);
      setSizeShakeKey((k) => k + 1);
      sizeSectionRef.current?.scrollIntoView({
        behavior: "smooth",
        block: "center",
      });
      return;
    }

    setSizeError(false);
    setBuyFeedback(true);
    addToCart({
      productId: product.id,
      variantId: activeVariantInfo?.variantId,
      name: product.name,
      size: selectedSize,
      price: activePrice,
      colorName: activeColor?.name,
      image: images[0],
    });

    window.setTimeout(() => {
      openCart();
      window.setTimeout(() => setBuyFeedback(false), 300);
    }, 260);
  };

  const statusPill = isSoldOut
    ? { label: "SOLD OUT", className: "bg-[#0A0A0A]/85 text-white" }
    : discountPct
      ? { label: `SALE -${discountPct}%`, className: "bg-[#E11D2E] text-white" }
      : isNew
        ? { label: "NEW", className: "bg-[#0A0A0A] text-white" }
        : null;

  const genderLabel =
    product.gender === "men"
      ? "MEN"
      : product.gender === "women"
        ? "WOMEN"
        : "UNISEX";

  const accordionItems: readonly {
    id: "description" | "materials" | "delivery";
    title: string;
    content: React.ReactNode;
  }[] = [
    {
      id: "description",
      title: "Description & Fit",
      content: (
        <div className="space-y-2.5 font-sans text-sm leading-relaxed text-neutral-600">
          <p>{product.tabs.details.summary || product.shortDescription}</p>
          {product.tabs.details.highlights.length > 0 && (
            <ul className="list-disc space-y-1 pl-4 text-xs text-neutral-600">
              {product.tabs.details.highlights.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          )}
          {product.tabs.sizeAndFit.length > 0 && (
            <p className="pt-1 text-xs font-medium text-[#0A0A0A]">
              Fit Note: {product.tabs.sizeAndFit[0]}
            </p>
          )}
        </div>
      ),
    },
    {
      id: "materials",
      title: "Materials & Care",
      content: (
        <ul className="list-disc space-y-1.5 pl-4 font-sans text-xs leading-relaxed text-neutral-600">
          {product.tabs.materials.map((item) => (
            <li key={item}>{item}</li>
          ))}
        </ul>
      ),
    },
    {
      id: "delivery",
      title: "Delivery & Exchange",
      content: (
        <ul className="list-disc space-y-1.5 pl-4 font-sans text-xs leading-relaxed text-neutral-600">
          <li>Inside Khulna: Same-day / 24-hour express courier delivery.</li>
          <li>Outside Khulna (Nationwide Bangladesh): 48–72 hours via tracked courier.</li>
          <li>
            7-day easy size exchange at our Khulna showroom (Shib Bari Mor) or via courier.
          </li>
        </ul>
      ),
    },
  ];

  return (
    <div className="w-full overflow-x-clip bg-[#F4F4F5] pb-24 text-[#0A0A0A]">
      <div className="mx-auto w-full max-w-[1680px] px-0 pt-2 sm:px-6 md:px-10 lg:pt-6">
        {/* Main Editorial Split Layout */}
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-start lg:gap-12">
          {/* LEFT COLUMN: Sticky Viewport-Fitted Editorial Gallery */}
          <div className="lg:sticky lg:top-20 lg:col-span-7">
            {/* Mobile Full-Bleed Swipe Carousel (< lg) */}
            <div className="relative lg:hidden">
              {statusPill && (
                <span
                  className={`pointer-events-none absolute top-4 left-4 z-20 px-2.5 py-1 font-sans text-[10px] font-semibold tracking-[0.08em] uppercase ${statusPill.className}`}
                >
                  {statusPill.label}
                </span>
              )}

              <div
                ref={mobileCarouselRef}
                onScroll={handleMobileCarouselScroll}
                className="no-scrollbar flex snap-x snap-mandatory overflow-x-auto"
              >
                {images.map((src, idx) => (
                  <div
                    key={`${src}-${idx}`}
                    className="relative aspect-[4/4.5] w-full shrink-0 snap-center bg-[#ECEFF1] p-0"
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={src}
                      alt={`${product.name} — view ${idx + 1}`}
                      loading={idx === 0 ? "eager" : "lazy"}
                      decoding="async"
                      className={`h-full w-full object-cover object-center ${
                        isSoldOut ? "opacity-70 grayscale" : ""
                      }`}
                    />
                  </div>
                ))}
              </div>

              {images.length > 1 && (
                <span className="pointer-events-none absolute right-3 bottom-3 z-20 bg-black/70 px-2.5 py-1 font-sans text-[10px] font-medium tracking-[0.12em] text-white tabular-nums backdrop-blur-xs">
                  {String(mobileSlideIdx + 1).padStart(2, "0")} /{" "}
                  {String(images.length).padStart(2, "0")}
                </span>
              )}
            </div>

            {/* Desktop Primary Canvas + Thumbnail Rail (lg+) */}
            <div className="hidden gap-3 lg:flex">
              {images.length > 1 && (
                <div className="flex w-20 shrink-0 flex-col gap-2.5">
                  {images.map((src, idx) => {
                    const isActive = idx === activeImageIdx;
                    return (
                      <button
                        key={`${src}-${idx}`}
                        type="button"
                        onClick={() => setActiveImageIdx(idx)}
                        aria-label={`View angle ${idx + 1}`}
                        className={`relative aspect-[3/4] w-full overflow-hidden border bg-[#F5F5F5] transition-colors ${
                          isActive
                            ? "border-[#0A0A0A] opacity-100"
                            : "border-transparent opacity-60 hover:opacity-100"
                        }`}
                      >
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={src}
                          alt=""
                          loading="lazy"
                          decoding="async"
                          className="h-full w-full object-contain object-center p-1"
                        />
                      </button>
                    );
                  })}
                </div>
              )}

              <div className="group relative h-[min(76dvh,640px)] flex-1 overflow-hidden bg-[#ECEFF1]">
                {statusPill && (
                  <span
                    className={`pointer-events-none absolute top-4 left-4 z-20 px-2.5 py-1 font-sans text-[10px] font-semibold tracking-[0.08em] uppercase ${statusPill.className}`}
                  >
                    {statusPill.label}
                  </span>
                )}

                <button
                  type="button"
                  onClick={() => setIsLightboxOpen(true)}
                  aria-label="Zoom product image"
                  className="relative block h-full w-full cursor-zoom-in p-3"
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={images[activeImageIdx] ?? images[0]}
                    alt={`${product.name} — ${activeColor?.name ?? ""}`}
                    className={`h-full w-full object-contain object-center transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-[1.02] ${
                      isSoldOut ? "opacity-70 grayscale" : ""
                    }`}
                  />
                  <span className="pointer-events-none absolute right-4 bottom-4 flex h-9 w-9 items-center justify-center rounded-full bg-white/90 text-[#0A0A0A] opacity-0 shadow-sm transition-opacity duration-200 group-hover:opacity-100">
                    <ZoomIn className="h-4 w-4" strokeWidth={1.8} />
                  </span>
                </button>
              </div>
            </div>
          </div>

          {/* RIGHT COLUMN: Sticky Purchase & Info Panel */}
          <div className="px-4 sm:px-0 lg:sticky lg:top-20 lg:col-span-5">
            {/* Minimal Breadcrumb (Clean Sans, No Eyebrow Dots) */}
            <nav
              aria-label="Breadcrumb"
              className="mb-3 flex flex-wrap items-center gap-1.5 font-sans text-[11px] font-medium tracking-[0.08em] text-[#737373] uppercase"
            >
              <Link
                href="/shop"
                className="transition-colors hover:text-[#111111]"
              >
                SHOP
              </Link>
              <span>/</span>
              <Link
                href={`/shop?gender=${product.gender}`}
                className="transition-colors hover:text-[#111111]"
              >
                {genderLabel}
              </Link>
              <span>/</span>
              <Link
                href={`/shop/${product.category.toLowerCase()}`}
                className="text-[#111111] transition-colors hover:text-[#E11D2E]"
              >
                {product.category.toUpperCase()}
              </Link>
            </nav>

            {/* MOBILE COMPACT 2-COLUMN HEADER (< lg): Title + Price on Left, Color + Size on Right (Zero Dead Space) */}
            <div className="lg:hidden">
              <div className="flex items-start justify-between gap-4 border-b border-black/10 pb-4">
                {/* Left: Brand, Title & Price */}
                <div className="min-w-0 flex-1">
                  <p className="font-sans text-[10.5px] font-medium tracking-[0.09em] text-[#737373] uppercase">
                    DREEVV · {product.subCategory}
                  </p>
                  <h1 className="mt-1 font-sans text-xl leading-[1.15] font-semibold tracking-[-0.02em] text-[#111111] [text-wrap:balance]">
                    {product.name}
                  </h1>
                  <div className="mt-2 flex flex-wrap items-baseline gap-2 tabular-nums">
                    <span className="font-sans text-xl font-semibold tracking-[-0.01em] text-[#111111]">
                      {formatPrice(activePrice)}
                    </span>
                    {product.originalPrice &&
                      product.originalPrice > activePrice && (
                        <>
                          <span className="font-sans text-xs font-normal text-neutral-400 line-through">
                            {formatPrice(product.originalPrice)}
                          </span>
                          {discountPct && (
                            <span className="bg-[#E11D2E] px-1.5 py-0.5 font-sans text-[10px] font-semibold tracking-[0.05em] text-white uppercase">
                              -{discountPct}%
                            </span>
                          )}
                        </>
                      )}
                  </div>
                </div>

                {/* Right: Color Swatches + Inline Compact Sizes (when <= 4 sizes) + Size Guide */}
                <div className="flex shrink-0 flex-col items-end gap-2.5 pt-0.5">
                  {hasVisibleColorSwatches(product.colors) && (
                    <div className="flex flex-wrap justify-end gap-2">
                      {product.colors.map((color, idx) => {
                        const isSelected = idx === selectedColorIdx;
                        const swatchBg = getSwatchDotBackground(
                          color.name,
                          color.hex
                        );
                        return (
                          <button
                            key={`mob-color-${color.name}`}
                            type="button"
                            onClick={() => handleSelectColor(idx)}
                            aria-label={`Select color ${color.name}`}
                            aria-pressed={isSelected}
                            title={color.name}
                            className={`relative h-6 w-6 cursor-pointer rounded-full border border-black/25 transition-transform active:scale-90 ${
                              isSelected
                                ? "ring-2 ring-[#111111] ring-offset-1"
                                : "hover:border-black/60"
                            }`}
                            style={{ background: swatchBg }}
                          />
                        );
                      })}
                    </div>
                  )}

                  {product.sizes.length <= 4 && (
                    <motion.div
                      key={`mob-inline-size-${sizeShakeKey}`}
                      animate={
                        sizeError && !prefersReducedMotion
                          ? { x: [0, -5, 5, -3, 3, 0] }
                          : { x: 0 }
                      }
                      transition={{ duration: 0.3, ease: EASE_OUT }}
                      className={`flex flex-wrap justify-end gap-1.5 ${
                        sizeError ? "ring-2 ring-[#E11D2E] ring-offset-2" : ""
                      }`}
                    >
                      {product.sizes.map((size) => {
                        const stock = sizeStockMap[size] ?? 0;
                        const outOfStock = stock <= 0;
                        const isSelected = selectedSize === size;
                        return (
                          <button
                            key={`mob-sz-${size}`}
                            type="button"
                            disabled={outOfStock}
                            onClick={() => {
                              setSelectedSize(size);
                              setSizeError(false);
                            }}
                            className={`h-9 min-w-[38px] cursor-pointer border px-2.5 font-sans text-[12px] font-semibold tracking-wide uppercase transition-colors ${
                              outOfStock
                                ? "cursor-not-allowed border-neutral-200 bg-neutral-50 text-neutral-300 line-through"
                                : isSelected
                                  ? "border-[#111111] bg-[#111111] text-white"
                                  : "border-black/20 bg-white text-[#111111]"
                            }`}
                          >
                            {size}
                          </button>
                        );
                      })}
                    </motion.div>
                  )}

                  <div className="flex items-center gap-2.5">
                    {selectedSize &&
                      selectedSizeStock > 0 &&
                      selectedSizeStock <= 3 && (
                        <span className="font-sans text-[10.5px] font-semibold text-[#E11D2E]">
                          Only {selectedSizeStock} left
                        </span>
                      )}
                    <button
                      type="button"
                      onClick={() => setIsSizeGuideOpen(true)}
                      className="inline-flex cursor-pointer items-center gap-1 font-sans text-[11.5px] font-medium text-neutral-600 underline underline-offset-4"
                    >
                      <Ruler className="h-3 w-3" strokeWidth={1.8} />
                      <span>Size Guide</span>
                    </button>
                  </div>
                </div>
              </div>

              {/* Mobile Full-Width Size Row ONLY when product has 5+ sizes (e.g., sneakers) */}
              {product.sizes.length > 4 && (
                <div className="mt-3.5">
                  <div className="mb-2 flex items-center justify-between">
                    <span className="font-sans text-[11px] font-semibold tracking-[0.08em] text-[#111111] uppercase">
                      SELECT SIZE
                    </span>
                  </div>
                  <motion.div
                    key={`mob-grid-size-${sizeShakeKey}`}
                    animate={
                      sizeError && !prefersReducedMotion
                        ? { x: [0, -6, 6, -4, 4, 0] }
                        : { x: 0 }
                    }
                    transition={{ duration: 0.34, ease: EASE_OUT }}
                    className={`grid grid-cols-5 gap-1.5 ${
                      sizeError ? "ring-2 ring-[#E11D2E] ring-offset-2" : ""
                    }`}
                  >
                    {product.sizes.map((size) => {
                      const stock = sizeStockMap[size] ?? 0;
                      const outOfStock = stock <= 0;
                      const isSelected = selectedSize === size;
                      return (
                        <button
                          key={`mob-grid-sz-${size}`}
                          type="button"
                          disabled={outOfStock}
                          onClick={() => {
                            setSelectedSize(size);
                            setSizeError(false);
                          }}
                          className={`relative h-10 cursor-pointer border font-sans text-[12px] font-medium tracking-wide uppercase transition-colors ${
                            outOfStock
                              ? "cursor-not-allowed border-neutral-200 bg-neutral-50 text-neutral-300 line-through"
                              : isSelected
                                ? "border-[#111111] bg-[#111111] text-white"
                                : "border-black/20 bg-white text-[#111111]"
                          }`}
                        >
                          {size}
                        </button>
                      );
                    })}
                  </motion.div>
                </div>
              )}

              {sizeError && (
                <p
                  role="alert"
                  className="mt-2 font-sans text-[11.5px] font-semibold tracking-[0.04em] text-[#E11D2E]"
                >
                  Select a size first
                </p>
              )}
            </div>

            {/* DESKTOP HEADER + COLOR + SIZE (lg+, 100% preserved) */}
            <div className="hidden lg:block">
              {/* Brand / Drop Micro-Label */}
              <p className="font-sans text-[11px] font-medium tracking-[0.09em] text-[#737373] uppercase">
                DREEVV · {product.subCategory}
              </p>

              {/* Clean Editorial Sans Product Title */}
              <h1 className="mt-1.5 font-sans text-2xl leading-[1.15] font-semibold tracking-[-0.02em] text-[#111111] [text-wrap:balance] sm:text-3xl">
                {product.name}
              </h1>

              {/* Price in ৳ */}
              <div className="mt-4 flex flex-wrap items-baseline gap-2.5 border-b border-neutral-200 pb-5 tabular-nums">
                <span className="font-sans text-2xl font-semibold tracking-[-0.01em] text-[#111111]">
                  {formatPrice(activePrice)}
                </span>
                {product.originalPrice && product.originalPrice > activePrice && (
                  <>
                    <span className="font-sans text-sm font-normal text-neutral-400 line-through">
                      {formatPrice(product.originalPrice)}
                    </span>
                    {discountPct && (
                      <span className="bg-[#E11D2E] px-2 py-0.5 font-sans text-[10.5px] font-semibold tracking-[0.06em] text-white uppercase">
                        -{discountPct}%
                      </span>
                    )}
                  </>
                )}
              </div>

              {/* Pure Circular Color Dot Swatches (Hidden for single-color / Standard / Multi products) */}
              {hasVisibleColorSwatches(product.colors) && (
                <div className="mt-5 flex flex-wrap items-center gap-3">
                  {product.colors.map((color, idx) => {
                    const isSelected = idx === selectedColorIdx;
                    const swatchBg = getSwatchDotBackground(
                      color.name,
                      color.hex
                    );
                    return (
                      <button
                        key={color.name}
                        type="button"
                        onClick={() => handleSelectColor(idx)}
                        aria-label={`Select color ${color.name}`}
                        aria-pressed={isSelected}
                        title={color.name}
                        className={`relative h-7 w-7 cursor-pointer rounded-full border border-black/25 transition-all active:scale-90 ${
                          isSelected
                            ? "ring-2 ring-[#111111] ring-offset-2"
                            : "hover:scale-110 hover:border-black/60"
                        }`}
                        style={{ background: swatchBg }}
                      />
                    );
                  })}
                </div>
              )}

              {/* Size Selector & Variant Stock Logic */}
              <div ref={sizeSectionRef} className="mt-6">
                <div className="mb-2.5 flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="font-sans text-[11.5px] font-semibold tracking-[0.08em] text-[#111111] uppercase">
                      SIZE
                    </span>
                    {selectedSize &&
                      selectedSizeStock > 0 &&
                      selectedSizeStock <= 3 && (
                        <span className="font-sans text-[11px] font-semibold tracking-[0.04em] text-[#E11D2E]">
                          Only {selectedSizeStock} left
                        </span>
                      )}
                  </div>

                  <button
                    type="button"
                    onClick={() => setIsSizeGuideOpen(true)}
                    className="inline-flex cursor-pointer items-center gap-1 font-sans text-[12px] font-medium text-neutral-600 underline underline-offset-4 transition-colors hover:text-[#111111]"
                  >
                    <Ruler className="h-3.5 w-3.5" strokeWidth={1.8} />
                    <span>Size Guide</span>
                  </button>
                </div>

                <motion.div
                  key={`size-grid-${sizeShakeKey}`}
                  animate={
                    sizeError && !prefersReducedMotion
                      ? { x: [0, -6, 6, -4, 4, 0] }
                      : { x: 0 }
                  }
                  transition={{ duration: 0.34, ease: EASE_OUT }}
                  className={`grid grid-cols-5 gap-2 transition-shadow sm:grid-cols-6 ${
                    sizeError ? "ring-2 ring-[#E11D2E] ring-offset-2" : ""
                  }`}
                >
                  {product.sizes.map((size) => {
                    const stock = sizeStockMap[size] ?? 0;
                    const outOfStock = stock <= 0;
                    const isSelected = selectedSize === size;

                    return (
                      <button
                        key={size}
                        type="button"
                        disabled={outOfStock}
                        onClick={() => {
                          setSelectedSize(size);
                          setSizeError(false);
                        }}
                        className={`relative h-11 cursor-pointer border font-sans text-[13px] font-medium tracking-wide uppercase transition-colors ${
                          outOfStock
                            ? "cursor-not-allowed border-neutral-200 bg-neutral-50 text-neutral-300 line-through"
                            : isSelected
                              ? "border-[#111111] bg-[#111111] text-white"
                              : "border-neutral-300 bg-white text-[#111111] hover:border-[#111111]"
                        }`}
                      >
                        {size}
                      </button>
                    );
                  })}
                </motion.div>

                {sizeError && (
                  <p
                    role="alert"
                    className="mt-2 font-sans text-[11.5px] font-semibold tracking-[0.04em] text-[#E11D2E]"
                  >
                    Select a size first
                  </p>
                )}
              </div>
            </div>

            {/* Primary Actions: Animated ADD TO BAG + Wishlist + BUY NOW */}
            <div ref={primaryCtaRef} className="mt-6 space-y-2.5">
              <div className="flex items-center gap-2.5">
                <motion.button
                  type="button"
                  disabled={isSoldOut}
                  onClick={handleAddToBag}
                  whileTap={
                    isSoldOut || prefersReducedMotion
                      ? undefined
                      : { scale: 0.965 }
                  }
                  transition={{ type: "spring", stiffness: 520, damping: 24 }}
                  className={`group relative flex h-13 flex-1 cursor-pointer items-center justify-center overflow-hidden font-sans text-[13px] font-semibold tracking-[0.08em] uppercase transition-colors duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#111111] ${
                    isSoldOut
                      ? "cursor-not-allowed bg-neutral-200 text-neutral-500"
                      : "bg-[#111111] text-white hover:bg-[#1E1E1E]"
                  }`}
                >
                  {/* Animated confirmation fill sweep on click */}
                  {!isSoldOut && (
                    <motion.span
                      aria-hidden="true"
                      initial={false}
                      animate={{
                        scaleX: addedFeedback ? 1 : 0,
                        opacity: addedFeedback ? 1 : 0,
                      }}
                      transition={{ duration: 0.32, ease: EASE_OUT }}
                      style={{ originX: 0 }}
                      className="pointer-events-none absolute inset-0 bg-[#15803D]"
                    />
                  )}

                  <span className="relative z-10 flex items-center justify-center gap-2">
                    <AnimatePresence mode="wait" initial={false}>
                      {isSoldOut ? (
                        <motion.span key="sold-out">SOLD OUT</motion.span>
                      ) : addedFeedback ? (
                        <motion.span
                          key="added"
                          initial={
                            prefersReducedMotion
                              ? { opacity: 0 }
                              : { opacity: 0, y: 10, scale: 0.92 }
                          }
                          animate={{ opacity: 1, y: 0, scale: 1 }}
                          exit={
                            prefersReducedMotion
                              ? { opacity: 0 }
                              : { opacity: 0, y: -10 }
                          }
                          transition={{ duration: 0.2, ease: EASE_OUT }}
                          className="inline-flex items-center gap-2"
                        >
                          <Check className="h-4 w-4" strokeWidth={2.6} />
                          <span>ADDED TO BAG</span>
                        </motion.span>
                      ) : (
                        <motion.span
                          key="add"
                          initial={
                            prefersReducedMotion
                              ? { opacity: 0 }
                              : { opacity: 0, y: 8 }
                          }
                          animate={{ opacity: 1, y: 0 }}
                          exit={
                            prefersReducedMotion
                              ? { opacity: 0 }
                              : { opacity: 0, y: -8 }
                          }
                          transition={{ duration: 0.18, ease: EASE_OUT }}
                          className="inline-flex items-center gap-2"
                        >
                          <ShoppingBag
                            className="h-4 w-4 transition-transform duration-200 group-hover:-translate-y-0.5"
                            strokeWidth={1.9}
                          />
                          <span>ADD TO BAG</span>
                        </motion.span>
                      )}
                    </AnimatePresence>
                  </span>
                </motion.button>

                <motion.button
                  type="button"
                  onClick={() => toggleWishlist(product.id)}
                  whileTap={prefersReducedMotion ? undefined : { scale: 0.88 }}
                  transition={{ type: "spring", stiffness: 520, damping: 22 }}
                  aria-label={
                    wishlisted ? "Remove from wishlist" : "Add to wishlist"
                  }
                  aria-pressed={wishlisted}
                  className={`flex h-13 w-13 shrink-0 cursor-pointer items-center justify-center border transition-colors duration-150 ${
                    wishlisted
                      ? "border-[#E11D2E] bg-[#FFF5F6] text-[#E11D2E]"
                      : "border-neutral-300 bg-white text-[#0A0A0A] hover:border-[#0A0A0A]"
                  }`}
                >
                  <motion.span
                    key={wishlisted ? "wished" : "unwished"}
                    initial={
                      wishlisted && !prefersReducedMotion
                        ? { scale: 0.72 }
                        : false
                    }
                    animate={
                      wishlisted && !prefersReducedMotion
                        ? { scale: [0.72, 1.28, 0.94, 1] }
                        : { scale: 1 }
                    }
                    transition={{ type: "spring", stiffness: 500, damping: 16 }}
                    className="flex items-center justify-center"
                  >
                    <Heart
                      className="h-5 w-5"
                      strokeWidth={1.8}
                      fill={wishlisted ? "#E11D2E" : "none"}
                    />
                  </motion.span>
                </motion.button>
              </div>

              {/* Tactile Animated BUY NOW Button */}
              {!isSoldOut && (
                <motion.button
                  type="button"
                  onClick={handleBuyNow}
                  whileTap={prefersReducedMotion ? undefined : { scale: 0.97 }}
                  transition={{ type: "spring", stiffness: 520, damping: 24 }}
                  className="group relative flex h-12 w-full cursor-pointer items-center justify-center overflow-hidden border border-[#111111] bg-white font-sans text-[12.5px] font-semibold tracking-[0.08em] text-[#111111] uppercase transition-colors duration-200 hover:border-[#E11D2E] hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#111111]"
                >
                  {/* Liquid crimson sweep on hover or click */}
                  <span
                    aria-hidden="true"
                    className={`pointer-events-none absolute inset-0 origin-left bg-[#E11D2E] transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                      buyFeedback
                        ? "scale-x-100"
                        : "scale-x-0 group-hover:scale-x-100"
                    }`}
                  />

                  <span
                    className={`relative z-10 inline-flex items-center gap-2 transition-colors duration-200 ${
                      buyFeedback ? "text-white" : ""
                    }`}
                  >
                    <AnimatePresence mode="wait" initial={false}>
                      {buyFeedback ? (
                        <motion.span
                          key="buying"
                          initial={
                            prefersReducedMotion
                              ? { opacity: 0 }
                              : { opacity: 0, y: 8 }
                          }
                          animate={{ opacity: 1, y: 0 }}
                          exit={{ opacity: 0, y: -8 }}
                          transition={{ duration: 0.16, ease: EASE_OUT }}
                          className="inline-flex items-center gap-2"
                        >
                          <Check className="h-4 w-4" strokeWidth={2.4} />
                          <span>OPENING CHECKOUT...</span>
                        </motion.span>
                      ) : (
                        <motion.span
                          key="buy-now"
                          initial={{ opacity: 0, y: 8 }}
                          animate={{ opacity: 1, y: 0 }}
                          exit={{ opacity: 0, y: -8 }}
                          transition={{ duration: 0.16, ease: EASE_OUT }}
                          className="inline-flex items-center gap-2"
                        >
                          <span>BUY NOW</span>
                          <ArrowRight
                            className="h-3.5 w-3.5 transition-transform duration-200 group-hover:translate-x-1"
                            strokeWidth={2}
                          />
                        </motion.span>
                      )}
                    </AnimatePresence>
                  </span>
                </motion.button>
              )}
            </div>

            {/* Minimalist Collapsible Accordions */}
            <div className="mt-8 divide-y divide-neutral-200 border-y border-neutral-200">
              {accordionItems.map((item) => {
                const isOpen = openAccordion === item.id;
                return (
                  <div key={item.id}>
                    <button
                      type="button"
                      onClick={() =>
                        setOpenAccordion((prev) =>
                          prev === item.id ? null : item.id
                        )
                      }
                      aria-expanded={isOpen}
                      className="flex w-full items-center justify-between py-4 text-left"
                    >
                      <span className="font-sans text-xs font-semibold tracking-[0.06em] text-[#111111] uppercase">
                        {item.title}
                      </span>
                      <ChevronDown
                        className={`h-4 w-4 text-neutral-500 transition-transform duration-200 ${
                          isOpen ? "rotate-180 text-[#0A0A0A]" : ""
                        }`}
                        strokeWidth={2}
                      />
                    </button>

                    <AnimatePresence initial={false}>
                      {isOpen && (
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
                          transition={{ duration: 0.22, ease: EASE_OUT }}
                          className="overflow-hidden"
                        >
                          <div className="pb-4">{item.content}</div>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* "YOU MAY ALSO LIKE" Related Strip */}
        {relatedProducts.length > 0 && (
          <section
            aria-labelledby="related-heading"
            className="mt-16 border-t border-neutral-200 px-4 pt-12 sm:px-0 md:mt-24 md:pt-16"
          >
            <div className="mb-8 flex items-end justify-between">
              <h2
                id="related-heading"
                className="font-display text-3xl leading-none font-black tracking-[-0.015em] text-[#0A0A0A] uppercase sm:text-4xl"
              >
                YOU MAY ALSO LIKE
              </h2>
              <Link
                href="/shop"
                className="font-sans text-xs font-semibold tracking-[0.08em] text-[#E11D2E] uppercase underline underline-offset-4 hover:opacity-80"
              >
                View All
              </Link>
            </div>

            <div className="grid grid-cols-2 gap-x-3 gap-y-6 md:gap-x-4 lg:grid-cols-4 lg:gap-x-5">
              {relatedProducts.map((item, idx) => (
                <EditorialProductCard
                  key={item.id}
                  product={item}
                  index={idx}
                />
              ))}
            </div>
          </section>
        )}
      </div>

      {/* Mobile Sticky Bottom Bar (< md) */}
      <AnimatePresence>
        {showMobileStickyBar && (
          <motion.div
            initial={prefersReducedMotion ? { opacity: 0 } : { y: "100%" }}
            animate={prefersReducedMotion ? { opacity: 1 } : { y: 0 }}
            exit={prefersReducedMotion ? { opacity: 0 } : { y: "100%" }}
            transition={{ duration: 0.24, ease: EASE_OUT }}
            className="fixed inset-x-0 bottom-0 z-40 flex items-center justify-between gap-3 border-t border-neutral-200 bg-white/90 px-4 pt-3 pb-[calc(0.75rem+env(safe-area-inset-bottom,0px))] shadow-[0_-8px_24px_rgba(0,0,0,0.08)] backdrop-blur-xl md:hidden"
          >
            <div className="min-w-0">
              <p className="truncate font-sans text-xs font-medium text-[#111111]">
                {product.name}
              </p>
              <p className="font-sans text-sm font-semibold text-[#111111] tabular-nums">
                {formatPrice(product.price)}
              </p>
            </div>

            <div className="flex shrink-0 items-center gap-2">
              {!isSoldOut && (
                <motion.button
                  type="button"
                  onClick={handleBuyNow}
                  whileTap={prefersReducedMotion ? undefined : { scale: 0.94 }}
                  transition={{ type: "spring", stiffness: 520, damping: 24 }}
                  className="h-11 shrink-0 border border-[#111111] bg-white px-3.5 font-sans text-xs font-semibold tracking-[0.08em] text-[#111111] uppercase transition-colors active:bg-[#E11D2E] active:border-[#E11D2E] active:text-white"
                >
                  {buyFeedback ? "OPENING..." : "BUY"}
                </motion.button>
              )}

              <motion.button
                type="button"
                disabled={isSoldOut}
                onClick={handleAddToBag}
                whileTap={
                  isSoldOut || prefersReducedMotion
                    ? undefined
                    : { scale: 0.94 }
                }
                transition={{ type: "spring", stiffness: 520, damping: 24 }}
                className={`relative h-11 shrink-0 overflow-hidden px-4 font-sans text-xs font-semibold tracking-[0.08em] uppercase transition-colors duration-200 ${
                  isSoldOut
                    ? "cursor-not-allowed bg-neutral-200 text-neutral-500"
                    : addedFeedback
                      ? "bg-[#15803D] text-white"
                      : "bg-[#111111] text-white"
                }`}
              >
                {isSoldOut
                  ? "SOLD OUT"
                  : addedFeedback
                    ? "ADDED ✓"
                    : selectedSize
                      ? `ADD · ${selectedSize}`
                      : "ADD TO BAG"}
              </motion.button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Interactive Size Guide Modal */}
      <AnimatePresence>
        {isSizeGuideOpen && (
          <SizeGuideModal
            category={product.category}
            onClose={() => setIsSizeGuideOpen(false)}
          />
        )}
      </AnimatePresence>

      {/* Desktop Lightbox Zoom Modal */}
      <AnimatePresence>
        {isLightboxOpen && (
          <ImageLightboxModal
            images={images}
            activeIdx={activeImageIdx}
            productName={product.name}
            onSelect={setActiveImageIdx}
            onClose={() => setIsLightboxOpen(false)}
          />
        )}
      </AnimatePresence>
    </div>
  );
}
