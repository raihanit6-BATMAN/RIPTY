"use client";

import {
  useEffect,
  useRef,
  useState,
  type MouseEvent as ReactMouseEvent,
} from "react";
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
import {
  ArrowRight,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Heart,
  Layers,
  PackageCheck,
  Ruler,
  ShoppingBag,
  X,
  ZoomIn,
  ZoomOut,
} from "lucide-react";
import { formatPrice, type StoreCategory } from "@/src/config/store";
import type { Product } from "@/src/data/products";
import { ProductCard } from "@/src/components/catalog/ProductCard";
import { useCart } from "@/src/context/CartContext";

type InfoTabKey = "details" | "materials" | "sizeAndFit" | "shippingAndReturns";

const INFO_TABS: readonly { id: InfoTabKey; label: string }[] = [
  { id: "details", label: "Details" },
  { id: "materials", label: "Materials" },
  { id: "sizeAndFit", label: "Size & Fit" },
  { id: "shippingAndReturns", label: "Shipping & Returns" },
];

function SizeGuideTable({ category }: { category: StoreCategory }) {
  if (category === "Sneakers") {
    const rows = [
      { eu: "40", uk: "6.5", us: "7", cm: "25.0 cm" },
      { eu: "41", uk: "7.5", us: "8", cm: "26.0 cm" },
      { eu: "42", uk: "8", us: "8.5", cm: "26.5 cm" },
      { eu: "43", uk: "9", us: "9.5", cm: "27.5 cm" },
      { eu: "44", uk: "9.5", us: "10", cm: "28.0 cm" },
      { eu: "45", uk: "10.5", us: "11", cm: "29.0 cm" },
    ];
    return (
      <table className="w-full border-collapse text-left font-sans text-sm">
        <thead>
          <tr className="border-b border-[#E5E5E5] bg-[#F4F4F4] text-xs font-bold uppercase">
            <th className="px-4 py-3">EU</th>
            <th className="px-4 py-3">US</th>
            <th className="px-4 py-3">UK</th>
            <th className="px-4 py-3">Foot Length</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.eu} className="border-b border-[#E5E5E5]">
              <td className="px-4 py-3 font-semibold">{r.eu}</td>
              <td className="px-4 py-3 text-[#555555]">{r.us}</td>
              <td className="px-4 py-3 text-[#555555]">{r.uk}</td>
              <td className="px-4 py-3 text-[#555555]">{r.cm}</td>
            </tr>
          ))}
        </tbody>
      </table>
    );
  }

  if (category === "Garments") {
    const rows = [
      { size: "S", chest: '42"', length: '27"', shoulder: '20.5"' },
      { size: "M", chest: '44"', length: '28"', shoulder: '21.5"' },
      { size: "L", chest: '46"', length: '29"', shoulder: '22.5"' },
      { size: "XL", chest: '48"', length: '30"', shoulder: '23.5"' },
      { size: "XXL", chest: '50"', length: '31"', shoulder: '24.5"' },
    ];
    return (
      <table className="w-full border-collapse text-left font-sans text-sm">
        <thead>
          <tr className="border-b border-[#E5E5E5] bg-[#F4F4F4] text-xs font-bold uppercase">
            <th className="px-4 py-3">Size</th>
            <th className="px-4 py-3">Chest</th>
            <th className="px-4 py-3">Body Length</th>
            <th className="px-4 py-3">Shoulder</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.size} className="border-b border-[#E5E5E5]">
              <td className="px-4 py-3 font-semibold">{r.size}</td>
              <td className="px-4 py-3 text-[#555555]">{r.chest}</td>
              <td className="px-4 py-3 text-[#555555]">{r.length}</td>
              <td className="px-4 py-3 text-[#555555]">{r.shoulder}</td>
            </tr>
          ))}
        </tbody>
      </table>
    );
  }

  return (
    <table className="w-full border-collapse text-left font-sans text-sm">
      <thead>
        <tr className="border-b border-[#E5E5E5] bg-[#F4F4F4] text-xs font-bold uppercase">
          <th className="px-4 py-3">Size</th>
          <th className="px-4 py-3">Fit Range</th>
          <th className="px-4 py-3">Adjustment</th>
        </tr>
      </thead>
      <tbody>
        <tr className="border-b border-[#E5E5E5]">
          <td className="px-4 py-3 font-semibold">One Size</td>
          <td className="px-4 py-3 text-[#555555]">55 cm – 60.5 cm</td>
          <td className="px-4 py-3 text-[#555555]">Adjustable / Stretch Fit</td>
        </tr>
      </tbody>
    </table>
  );
}

interface LightboxModalProps {
  productName: string;
  galleryImages: string[];
  activeImageIdx: number;
  activeImageSrc: string;
  isMagnified: boolean;
  origin: { x: number; y: number };
  onClose: () => void;
  onToggleMagnify: () => void;
  onMouseMove: (e: ReactMouseEvent<HTMLDivElement>) => void;
  onPrev: () => void;
  onNext: () => void;
}

function LightboxModal({
  productName,
  galleryImages,
  activeImageIdx,
  activeImageSrc,
  isMagnified,
  origin,
  onClose,
  onToggleMagnify,
  onMouseMove,
  onPrev,
  onNext,
}: LightboxModalProps) {
  const shouldReduceMotion = useReducedMotion();
  const dragY = useMotionValue(0);
  const backdropOpacity = useTransform(dragY, [0, 300], [1, 0.25]);
  const panelScale = useTransform(dragY, [0, 300], [1, 0.94]);

  const handleDragEnd = (_: MouseEvent | TouchEvent | PointerEvent, info: PanInfo) => {
    if (info.offset.y > 110 || info.velocity.y > 450) {
      onClose();
    } else {
      animate(dragY, 0, {
        type: "spring",
        stiffness: 420,
        damping: 34,
        velocity: info.velocity.y,
      });
    }
  };

  return (
    <motion.div
      role="dialog"
      aria-modal="true"
      aria-label="Product image zoom viewer"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.2 }}
      className="fixed inset-0 z-50 bg-[#FFFFFF]/95"
      style={{ opacity: backdropOpacity }}
    >
      <motion.div
        drag={!isMagnified && !shouldReduceMotion ? "y" : false}
        dragConstraints={{ top: 0 }}
        dragElastic={{ top: 0, bottom: 0.45 }}
        dragMomentum={false}
        onDragEnd={handleDragEnd}
        initial={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, y: 24, scale: 0.98 }}
        animate={shouldReduceMotion ? { opacity: 1 } : { opacity: 1, y: 0, scale: 1 }}
        exit={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, y: 40, scale: 0.97 }}
        transition={
          shouldReduceMotion
            ? { duration: 0.16 }
            : { type: "spring", bounce: 0, duration: 0.34 }
        }
        style={{
          y: dragY,
          scale: panelScale,
          touchAction: isMagnified ? "auto" : "pan-x",
        }}
        className="flex h-[100dvh] flex-col bg-[#FFFFFF] pt-[env(safe-area-inset-top,0px)] pb-[env(safe-area-inset-bottom,0px)]"
      >
        {/* Mobile Swipe-Down Handle */}
        <div className="flex justify-center pt-2 pb-1 sm:hidden">
          <span className="h-1 w-10 rounded-full bg-[#D4D4D4]" />
        </div>

        {/* Lightbox Top Bar */}
        <div className="flex items-center justify-between border-b border-[#E5E5E5] px-4 py-3 sm:px-6 sm:py-4">
          <span className="truncate pr-3 font-mono text-xs font-medium text-[#555555] tabular-nums">
            {activeImageIdx + 1} / {galleryImages.length} — {productName}
          </span>

          <div className="flex shrink-0 items-center gap-2">
            <button
              type="button"
              onClick={onToggleMagnify}
              aria-label={isMagnified ? "Zoom out" : "Zoom in"}
              className="flex h-10 items-center gap-1.5 border border-[#E5E5E5] bg-[#FFFFFF] px-3.5 font-sans text-xs font-semibold text-[#111111] transition-transform duration-150 hover:border-[#111111] active:scale-[0.97]"
            >
              {isMagnified ? (
                <>
                  <ZoomOut className="h-4 w-4" strokeWidth={1.8} />
                  <span>1x</span>
                </>
              ) : (
                <>
                  <ZoomIn className="h-4 w-4" strokeWidth={1.8} />
                  <span>2x Zoom</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={onClose}
              aria-label="Close zoom viewer"
              className="flex h-10 w-10 items-center justify-center border border-[#E5E5E5] bg-[#FFFFFF] text-[#111111] transition-transform duration-150 hover:border-[#111111] active:scale-[0.95]"
            >
              <X className="h-5 w-5" strokeWidth={1.8} />
            </button>
          </div>
        </div>

        {/* Lightbox Main Stage */}
        <div className="relative flex flex-1 items-center justify-center overflow-hidden bg-[#F4F4F4] p-4 sm:p-8">
          {galleryImages.length > 1 && (
            <button
              type="button"
              onClick={onPrev}
              aria-label="Previous image"
              className="absolute left-3 z-20 flex h-11 w-11 items-center justify-center rounded-full border border-[#E5E5E5] bg-[#FFFFFF] text-[#111111] transition-transform duration-150 hover:border-[#111111] active:scale-[0.93] sm:left-8"
            >
              <ChevronLeft className="h-5 w-5" strokeWidth={1.8} />
            </button>
          )}

          <div
            onMouseMove={onMouseMove}
            onClick={onToggleMagnify}
            className={`relative flex h-full max-h-[78dvh] w-full max-w-4xl items-center justify-center overflow-hidden ${
              isMagnified ? "cursor-zoom-out" : "cursor-zoom-in"
            }`}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={activeImageSrc}
              alt={productName}
              draggable={false}
              style={{
                transformOrigin: `${origin.x}% ${origin.y}%`,
              }}
              className={`max-h-full max-w-full object-contain transition-transform duration-200 ease-out select-none ${
                isMagnified ? "scale-[2]" : "scale-100"
              }`}
            />
          </div>

          {galleryImages.length > 1 && (
            <button
              type="button"
              onClick={onNext}
              aria-label="Next image"
              className="absolute right-3 z-20 flex h-11 w-11 items-center justify-center rounded-full border border-[#E5E5E5] bg-[#FFFFFF] text-[#111111] transition-transform duration-150 hover:border-[#111111] active:scale-[0.93] sm:right-8"
            >
              <ChevronRight className="h-5 w-5" strokeWidth={1.8} />
            </button>
          )}
        </div>
      </motion.div>
    </motion.div>
  );
}

interface SizeGuideSheetProps {
  category: StoreCategory;
  onClose: () => void;
}

function SizeGuideSheet({ category, onClose }: SizeGuideSheetProps) {
  const shouldReduceMotion = useReducedMotion();
  const dragY = useMotionValue(0);
  const backdropOpacity = useTransform(dragY, [0, 280], [1, 0]);

  const handleDragEnd = (_: MouseEvent | TouchEvent | PointerEvent, info: PanInfo) => {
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
      aria-labelledby="size-guide-title"
      className="fixed inset-0 z-50 flex items-end justify-center sm:items-center sm:p-4"
    >
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        transition={{ duration: 0.2 }}
        style={{ opacity: backdropOpacity }}
        onClick={onClose}
        className="fixed inset-0 bg-black/50 backdrop-blur-[2px]"
      />

      <motion.div
        drag={!shouldReduceMotion ? "y" : false}
        dragConstraints={{ top: 0 }}
        dragElastic={{ top: 0.05, bottom: 0.4 }}
        dragMomentum={false}
        onDragEnd={handleDragEnd}
        initial={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, y: 64 }}
        animate={shouldReduceMotion ? { opacity: 1 } : { opacity: 1, y: 0 }}
        exit={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, y: 80 }}
        transition={
          shouldReduceMotion
            ? { duration: 0.16 }
            : { type: "spring", bounce: 0, duration: 0.36 }
        }
        style={{ y: dragY, touchAction: "pan-x" }}
        onClick={(e) => e.stopPropagation()}
        className="relative z-10 max-h-[86dvh] w-full max-w-lg overflow-y-auto rounded-t-2xl border-t border-[#111111] bg-[#FFFFFF] px-5 pt-3 pb-[calc(1.5rem+env(safe-area-inset-bottom,0px))] sm:rounded-none sm:border sm:p-8"
      >
        {/* Mobile Drag Pill */}
        <div className="mb-3 flex justify-center sm:hidden">
          <span className="h-1 w-10 rounded-full bg-[#D4D4D4]" />
        </div>

        <div className="mb-6 flex items-center justify-between border-b border-[#E5E5E5] pb-4">
          <div>
            <p className="font-mono text-[11px] text-[#666666] uppercase">
              DREEVV FIT REFERENCE
            </p>
            <h3
              id="size-guide-title"
              className="mt-1 font-display text-xl font-bold text-[#111111] uppercase"
            >
              {category} Size Guide
            </h3>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close size guide"
            className="flex h-9 w-9 items-center justify-center border border-[#E5E5E5] text-[#111111] transition-transform duration-150 hover:border-[#111111] active:scale-[0.94]"
          >
            <X className="h-4 w-4" strokeWidth={1.8} />
          </button>
        </div>

        <div className="overflow-x-auto">
          <SizeGuideTable category={category} />
        </div>

        <p className="mt-4 font-sans text-xs leading-relaxed text-[#666666]">
          Between sizes? Need a quick exchange? Every Dreevv order includes a
          7-day unworn size swap guarantee.
        </p>
      </motion.div>
    </div>
  );
}

interface ProductDetailProps {
  product: Product;
  similarProducts: Product[];
  relatedProducts: Product[];
}

export function ProductDetail({
  product,
  similarProducts,
  relatedProducts,
}: ProductDetailProps) {
  const shouldReduceMotion = useReducedMotion();
  const { addToCart, isWishlisted, toggleWishlist } = useCart();

  const [selectedColorIdx, setSelectedColorIdx] = useState(0);
  const [activeImageIdx, setActiveImageIdx] = useState(0);
  // Pre-select only for single-size products ("One Size"); multi-size items validate on Add to Cart
  const [selectedSize, setSelectedSize] = useState<string>(
    product.sizes.length === 1 ? (product.sizes[0] ?? "") : ""
  );
  const [sizeError, setSizeError] = useState(false);
  const [sizeShakeKey, setSizeShakeKey] = useState(0);
  const [activeTab, setActiveTab] = useState<InfoTabKey>("details");

  // Hover Zoom State
  const [isHoverZoomed, setIsHoverZoomed] = useState(false);
  const [zoomOrigin, setZoomOrigin] = useState({ x: 50, y: 50 });

  // Lightbox Modal & Size Guide Modal State
  const [isLightboxOpen, setIsLightboxOpen] = useState(false);
  const [isLightboxMagnified, setIsLightboxMagnified] = useState(false);
  const [lightboxOrigin, setLightboxOrigin] = useState({ x: 50, y: 50 });
  const [isSizeGuideOpen, setIsSizeGuideOpen] = useState(false);

  // Added to Cart feedback
  const [isAddedFeedback, setIsAddedFeedback] = useState(false);
  const addedTimerRef = useRef<number | null>(null);
  const didSwipeRef = useRef(false);
  const thumbRailRef = useRef<HTMLDivElement>(null);

  const activeColor = product.colors[selectedColorIdx] ?? product.colors[0];
  const galleryImages = activeColor?.images ?? [];
  const activeImageSrc = galleryImages[activeImageIdx] ?? galleryImages[0] ?? "";
  const wishlisted = isWishlisted(product.id);

  useEffect(() => {
    return () => {
      if (addedTimerRef.current) {
        window.clearTimeout(addedTimerRef.current);
      }
    };
  }, []);

  // Keyboard navigation for Lightbox & Size Guide modals
  useEffect(() => {
    if (!isLightboxOpen && !isSizeGuideOpen) return;

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setIsLightboxOpen(false);
        setIsLightboxMagnified(false);
        setIsSizeGuideOpen(false);
      } else if (isLightboxOpen && e.key === "ArrowRight") {
        setIsLightboxMagnified(false);
        setActiveImageIdx((prev) => (prev + 1) % galleryImages.length);
      } else if (isLightboxOpen && e.key === "ArrowLeft") {
        setIsLightboxMagnified(false);
        setActiveImageIdx(
          (prev) => (prev - 1 + galleryImages.length) % galleryImages.length
        );
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      document.body.style.overflow = prevOverflow;
    };
  }, [isLightboxOpen, isSizeGuideOpen, galleryImages.length]);

  const handleMainImageMouseEnter = () => {
    if (
      typeof window !== "undefined" &&
      window.matchMedia("(hover: hover) and (pointer: fine)").matches
    ) {
      setIsHoverZoomed(true);
    }
  };

  const handleMainImageMouseMove = (e: ReactMouseEvent<HTMLDivElement>) => {
    if (!isHoverZoomed) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * 100;
    const y = ((e.clientY - rect.top) / rect.height) * 100;
    setZoomOrigin({
      x: Math.max(0, Math.min(100, x)),
      y: Math.max(0, Math.min(100, y)),
    });
  };

  const handleLightboxMouseMove = (e: ReactMouseEvent<HTMLDivElement>) => {
    if (!isLightboxMagnified) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * 100;
    const y = ((e.clientY - rect.top) / rect.height) * 100;
    setLightboxOrigin({
      x: Math.max(0, Math.min(100, x)),
      y: Math.max(0, Math.min(100, y)),
    });
  };

  const handleNextThumbnail = () => {
    const nextIdx = (activeImageIdx + 1) % galleryImages.length;
    setActiveImageIdx(nextIdx);
    if (thumbRailRef.current) {
      thumbRailRef.current.scrollBy({ top: 88, behavior: "smooth" });
    }
  };

  const handleGalleryDragEnd = (
    _: MouseEvent | TouchEvent | PointerEvent,
    info: PanInfo
  ) => {
    if (galleryImages.length <= 1) return;
    if (info.offset.x < -45 || info.velocity.x < -300) {
      setActiveImageIdx((prev) => (prev + 1) % galleryImages.length);
    } else if (info.offset.x > 45 || info.velocity.x > 300) {
      setActiveImageIdx(
        (prev) => (prev - 1 + galleryImages.length) % galleryImages.length
      );
    }
    window.setTimeout(() => {
      didSwipeRef.current = false;
    }, 80);
  };

  const handleAddToCart = () => {
    if (!selectedSize) {
      setSizeError(true);
      setSizeShakeKey((prev) => prev + 1);
      return;
    }

    setSizeError(false);
    addToCart({
      name: product.name,
      size: selectedSize,
      price: product.price,
      colorName: activeColor?.name,
      image: activeImageSrc,
    });
    setIsAddedFeedback(true);
    if (addedTimerRef.current) {
      window.clearTimeout(addedTimerRef.current);
    }
    addedTimerRef.current = window.setTimeout(() => {
      setIsAddedFeedback(false);
    }, 1500);
  };

  const renderTabIcon = (tab: InfoTabKey) => {
    switch (tab) {
      case "details":
        return <Check className="mt-0.5 h-4 w-4 shrink-0 text-[#111111]" strokeWidth={2} />;
      case "materials":
        return <Layers className="mt-0.5 h-4 w-4 shrink-0 text-[#111111]" strokeWidth={1.8} />;
      case "sizeAndFit":
        return <Ruler className="mt-0.5 h-4 w-4 shrink-0 text-[#111111]" strokeWidth={1.8} />;
      case "shippingAndReturns":
        return <PackageCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#111111]" strokeWidth={1.8} />;
    }
  };

  const getActiveTabContent = () => {
    switch (activeTab) {
      case "details":
        return {
          lead: product.tabs.details.summary,
          bullets: product.tabs.details.highlights,
        };
      case "materials":
        return {
          lead: "Selected for durability, structure, and tactile comfort across repeated daily wear.",
          bullets: product.tabs.materials,
        };
      case "sizeAndFit":
        return {
          lead: "Calibrated proportions designed for clean modern streetwear styling without guesswork.",
          bullets: product.tabs.sizeAndFit,
        };
      case "shippingAndReturns":
        return {
          lead: "Every item passes our 3-point quality inspection prior to careful dispatch.",
          bullets: product.tabs.shippingAndReturns,
        };
    }
  };

  const tabContent = getActiveTabContent();

  return (
    <div className="w-full overflow-x-clip bg-[#FFFFFF] pb-[env(safe-area-inset-bottom,0px)] text-[#111111]">
      {/* Breadcrumb Bar */}
      <div className="border-b border-[#E5E5E5] bg-[#FFFFFF]">
        <div className="mx-auto flex w-full max-w-[1680px] min-w-0 items-center gap-2 px-4 py-3.5 font-sans text-xs text-[#666666] md:px-8">
          <Link href="/" className="shrink-0 hover:text-[#111111] hover:underline">
            Home
          </Link>
          <span className="shrink-0">/</span>
          <Link
            href={`/shop/${product.category.toLowerCase()}`}
            className="shrink-0 hover:text-[#111111] hover:underline"
          >
            {product.category}
          </Link>
          <span className="shrink-0">/</span>
          <span className="min-w-0 truncate font-medium text-[#111111]">
            {product.name}
          </span>
        </div>
      </div>

      {/* ================= TOP SPLIT LAYOUT ================= */}
      <div className="mx-auto w-full max-w-[1680px] px-4 pt-6 pb-16 md:px-8 md:pt-10 md:pb-20">
        <div className="grid grid-cols-1 gap-10 lg:grid-cols-12 lg:gap-14">
          {/* LEFT GALLERY AREA (7 Columns on Desktop) */}
          <div className="flex flex-col-reverse gap-4 sm:flex-row lg:col-span-7">
            {/* Far-Left Vertical Thumbnail Column (Desktop/Tablet) + Mobile Horizontal Strip */}
            <div className="flex flex-row items-center gap-2.5 sm:w-20 sm:shrink-0 sm:flex-col">
              <div
                ref={thumbRailRef}
                className="flex flex-row gap-2.5 overflow-x-auto [scrollbar-width:none] [-ms-overflow-style:none] sm:max-h-[420px] sm:flex-col sm:overflow-y-auto [&::-webkit-scrollbar]:hidden"
              >
                {galleryImages.map((imgSrc, idx) => {
                  const isActive = idx === activeImageIdx;
                  return (
                    <button
                      key={`${activeColor?.name}-${idx}`}
                      type="button"
                      onClick={() => setActiveImageIdx(idx)}
                      aria-label={`View product angle ${idx + 1}`}
                      aria-current={isActive ? "true" : undefined}
                      className={`relative h-18 w-18 shrink-0 overflow-hidden rounded-md bg-[#F4F4F4] transition-[border-color,opacity,transform] duration-150 active:scale-[0.95] sm:h-20 sm:w-20 ${
                        isActive
                          ? "border-2 border-[#111111]"
                          : "border border-[#E5E5E5] opacity-75 hover:border-[#999999] hover:opacity-100"
                      }`}
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={imgSrc}
                        alt=""
                        className="h-full w-full object-cover object-center"
                      />
                    </button>
                  );
                })}
              </div>

              {/* Circular Down-Arrow Scroll / Next Angle Button */}
              {galleryImages.length > 3 && (
                <button
                  type="button"
                  onClick={handleNextThumbnail}
                  aria-label="Next product image"
                  className="hidden h-8 w-8 shrink-0 items-center justify-center rounded-full border border-[#E5E5E5] bg-[#FFFFFF] text-[#111111] transition-[border-color,transform] duration-150 hover:border-[#111111] active:scale-[0.93] sm:flex"
                >
                  <ChevronDown className="h-4 w-4" strokeWidth={1.8} />
                </button>
              )}
            </div>

            {/* Large Main Photo Container with Mobile Horizontal Swipe + Desktop Hover Zoom + Click Lightbox */}
            <div
              onMouseEnter={handleMainImageMouseEnter}
              onMouseLeave={() => setIsHoverZoomed(false)}
              onMouseMove={handleMainImageMouseMove}
              onClick={() => {
                if (didSwipeRef.current) return;
                setIsLightboxMagnified(false);
                setIsLightboxOpen(true);
              }}
              className="relative aspect-[4/4.5] flex-1 cursor-zoom-in overflow-hidden rounded-xl bg-[#F4F4F4]"
            >
              <motion.div
                drag={!isHoverZoomed && galleryImages.length > 1 ? "x" : false}
                dragConstraints={{ left: 0, right: 0 }}
                dragElastic={0.22}
                dragMomentum={false}
                onDragStart={() => {
                  didSwipeRef.current = true;
                }}
                onDragEnd={handleGalleryDragEnd}
                style={{ touchAction: "pan-y" }}
                className="h-full w-full"
              >
                <AnimatePresence mode="wait" initial={false}>
                  <motion.img
                    key={`${activeColor?.name}-${activeImageIdx}`}
                    src={activeImageSrc}
                    alt={`${product.name} — ${activeColor?.name ?? ""}`}
                    draggable={false}
                    initial={shouldReduceMotion ? { opacity: 0 } : { opacity: 0.72, scale: 0.99 }}
                    animate={shouldReduceMotion ? { opacity: 1 } : { opacity: 1, scale: 1 }}
                    exit={shouldReduceMotion ? { opacity: 0 } : { opacity: 0.72 }}
                    transition={{ duration: 0.18, ease: "easeOut" }}
                    style={{
                      transformOrigin: `${zoomOrigin.x}% ${zoomOrigin.y}%`,
                    }}
                    className={`h-full w-full object-cover object-center transition-transform duration-200 ease-out select-none ${
                      isHoverZoomed ? "md:scale-[1.75]" : "scale-100"
                    }`}
                  />
                </AnimatePresence>
              </motion.div>

              {/* Mobile Pagination Dots Synced with Swipe & Thumbnails */}
              {galleryImages.length > 1 && (
                <div
                  aria-label="Gallery slide indicators"
                  className="pointer-events-none absolute right-0 bottom-3.5 left-0 z-10 flex items-center justify-center gap-1.5 sm:hidden"
                >
                  {galleryImages.map((_, idx) => {
                    const isCurrent = idx === activeImageIdx;
                    return (
                      <span
                        key={idx}
                        className={`h-1.5 rounded-full transition-all duration-200 ${
                          isCurrent
                            ? "w-5 bg-[#111111]"
                            : "w-1.5 bg-[#111111]/30"
                        }`}
                      />
                    );
                  })}
                </div>
              )}

              {/* Floating Circular Magnifying Glass Lightbox Button */}
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setIsLightboxMagnified(false);
                  setIsLightboxOpen(true);
                }}
                aria-label="Open full-screen image zoom"
                className="absolute right-4 bottom-4 z-10 flex h-11 w-11 items-center justify-center rounded-full border border-[#E5E5E5] bg-[#FFFFFF] text-[#111111] transition-[border-color,transform] duration-150 hover:border-[#111111] active:scale-[0.93] focus-visible:outline-2 focus-visible:outline-[#111111]"
              >
                <ZoomIn className="h-5 w-5" strokeWidth={1.75} />
              </button>
            </div>
          </div>

          {/* RIGHT BUY MENU (5 Columns on Desktop) */}
          <div className="flex flex-col items-start lg:col-span-5">
            {/* Subtle Pill Badge */}
            {product.badge && (
              <span className="mb-3 inline-flex items-center rounded-full border border-[#E5E5E5] bg-[#F4F4F4] px-3 py-1 font-sans text-xs font-semibold text-[#111111]">
                {product.badge}
              </span>
            )}

            {/* Bold Product Title */}
            <h1 className="font-display text-3xl leading-[1.08] font-bold tracking-tight text-[#111111] md:text-4xl">
              {product.name}
            </h1>

            {/* 5-Star Rating Row */}
            <div className="mt-3 flex items-center gap-2">
              <span
                aria-label={`Rated ${product.rating} out of 5 stars`}
                className="text-sm tracking-[0.14em] text-[#111111] select-none"
              >
                ★★★★★
              </span>
              <span className="font-sans text-xs font-medium text-[#555555] sm:text-sm">
                <strong className="font-semibold text-[#111111]">
                  {product.rating.toFixed(1)}
                </strong>{" "}
                ({product.reviewCount} reviews)
              </span>
            </div>

            {/* Price Row: Current Price + Strikethrough + Solid Black Discount Badge */}
            <div className="mt-5 flex flex-wrap items-center gap-3">
              <span className="font-sans text-2xl font-bold tracking-tight text-[#111111] tabular-nums md:text-[1.75rem]">
                {formatPrice(product.price)}
              </span>

              {product.originalPrice && (
                <span className="font-sans text-base text-[#888888] line-through tabular-nums">
                  {formatPrice(product.originalPrice)}
                </span>
              )}

              {product.discountLabel && (
                <span className="bg-[#111111] px-2.5 py-1 font-mono text-[11px] leading-none font-bold tracking-wider text-[#FFFFFF] uppercase">
                  {product.discountLabel}
                </span>
              )}
            </div>

            {/* Clean 2-Line Product Description */}
            <p className="mt-4 line-clamp-2 max-w-[54ch] font-sans text-sm leading-relaxed text-[#555555] sm:text-[15px]">
              {product.shortDescription}
            </p>

            <div className="my-6 h-px w-full bg-[#E5E5E5]" />

            {/* Color Selector with Smooth Spring Active Ring */}
            <div className="w-full">
              <p className="font-sans text-sm text-[#555555]">
                Color:{" "}
                <strong className="font-semibold text-[#111111]">
                  {activeColor?.name}
                </strong>
              </p>

              <div className="mt-3 flex flex-wrap items-center gap-2.5">
                {product.colors.map((color, idx) => {
                  const isSelected = idx === selectedColorIdx;
                  return (
                    <motion.button
                      key={color.name}
                      type="button"
                      whileTap={shouldReduceMotion ? undefined : { scale: 0.9 }}
                      onClick={() => {
                        setSelectedColorIdx(idx);
                        setActiveImageIdx(0);
                      }}
                      aria-label={`Select color ${color.name}`}
                      aria-pressed={isSelected}
                      className="relative flex h-10 w-10 items-center justify-center rounded-full focus-visible:outline-2 focus-visible:outline-[#111111]"
                    >
                      {isSelected && (
                        <motion.span
                          layoutId="pdp-active-color-ring"
                          transition={
                            shouldReduceMotion
                              ? { duration: 0.14 }
                              : { type: "spring", stiffness: 500, damping: 32 }
                          }
                          className="pointer-events-none absolute inset-0 rounded-full ring-2 ring-[#111111]"
                        />
                      )}
                      <span
                        style={{ backgroundColor: color.hex }}
                        className="h-7.5 w-7.5 rounded-full border border-black/15"
                      />
                    </motion.button>
                  );
                })}
              </div>
            </div>

            {/* Size Selector + Gentle Shake Validation + Size Guide Modal Trigger */}
            <div className="mt-6 w-full">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <p className="font-sans text-sm text-[#555555]">
                    Size:{" "}
                    <strong className="font-semibold text-[#111111]">
                      {selectedSize || "Select"}
                    </strong>
                  </p>
                  <AnimatePresence>
                    {sizeError && (
                      <motion.span
                        initial={{ opacity: 0, x: -4 }}
                        animate={{ opacity: 1, x: 0 }}
                        exit={{ opacity: 0 }}
                        className="font-mono text-[11px] font-semibold text-[#DC2626] uppercase"
                      >
                        Please select a size
                      </motion.span>
                    )}
                  </AnimatePresence>
                </div>

                <button
                  type="button"
                  onClick={() => setIsSizeGuideOpen(true)}
                  className="inline-flex items-center gap-1.5 font-sans text-xs font-semibold text-[#111111] underline underline-offset-4 transition-opacity hover:opacity-70 active:scale-[0.97]"
                >
                  <Ruler className="h-3.5 w-3.5" strokeWidth={1.8} />
                  <span>Size Guide</span>
                </button>
              </div>

              <motion.div
                key={sizeShakeKey}
                animate={
                  sizeShakeKey > 0 && sizeError && !shouldReduceMotion
                    ? { x: [0, -8, 8, -5, 5, -2, 0] }
                    : { x: 0 }
                }
                transition={{ duration: 0.38, ease: "easeInOut" }}
                className={`mt-3 grid gap-2 ${
                  product.sizes.length === 1
                    ? "grid-cols-2 sm:grid-cols-3"
                    : "grid-cols-3 sm:grid-cols-6"
                }`}
              >
                {product.sizes.map((size) => {
                  const isSelected = size === selectedSize;
                  return (
                    <motion.button
                      key={size}
                      type="button"
                      whileTap={shouldReduceMotion ? undefined : { scale: 0.94 }}
                      transition={{ type: "spring", stiffness: 520, damping: 28 }}
                      onClick={() => {
                        setSelectedSize(size);
                        setSizeError(false);
                      }}
                      aria-pressed={isSelected}
                      className={`h-11 rounded-xs border font-sans text-sm font-semibold transition-colors duration-150 ${
                        isSelected
                          ? "border-[#111111] bg-[#111111] text-[#FFFFFF]"
                          : sizeError
                            ? "border-[#DC2626]/60 bg-[#FFFFFF] text-[#111111] hover:border-[#111111]"
                            : "border-[#E5E5E5] bg-[#FFFFFF] text-[#111111] hover:border-[#111111]"
                      }`}
                    >
                      {size}
                    </motion.button>
                  );
                })}
              </motion.div>
            </div>

            {/* Action Row: Morphing Add to Cart + Tactile Wishlist Button */}
            {/* Strict Exclusion: Zero shipping/returns/payment icons below this row */}
            <div className="mt-8 flex w-full items-stretch gap-3">
              <motion.button
                type="button"
                whileTap={shouldReduceMotion ? undefined : { scale: 0.97 }}
                transition={{ type: "spring", stiffness: 500, damping: 28 }}
                onClick={handleAddToCart}
                className="relative flex flex-1 items-center justify-center overflow-hidden rounded-md bg-[#111111] px-6 py-4 font-sans text-sm font-semibold text-[#FFFFFF] transition-colors duration-150 hover:bg-black/90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#111111]"
              >
                <AnimatePresence mode="wait" initial={false}>
                  {isAddedFeedback ? (
                    <motion.span
                      key="added"
                      initial={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, y: 8 }}
                      animate={shouldReduceMotion ? { opacity: 1 } : { opacity: 1, y: 0 }}
                      exit={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, y: -8 }}
                      transition={{ duration: 0.18, ease: "easeOut" }}
                      className="inline-flex items-center gap-2"
                    >
                      <svg
                        viewBox="0 0 20 20"
                        fill="none"
                        className="h-4 w-4 text-[#FFFFFF]"
                        aria-hidden="true"
                      >
                        <motion.path
                          d="M4 10.5L8.2 14.5L16 6"
                          stroke="currentColor"
                          strokeWidth="2.2"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          initial={{ pathLength: 0 }}
                          animate={{ pathLength: 1 }}
                          transition={{ duration: 0.28, ease: "easeOut" }}
                        />
                      </svg>
                      <span>Added ✓</span>
                    </motion.span>
                  ) : (
                    <motion.span
                      key="idle"
                      initial={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, y: 8 }}
                      animate={shouldReduceMotion ? { opacity: 1 } : { opacity: 1, y: 0 }}
                      exit={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, y: -8 }}
                      transition={{ duration: 0.18, ease: "easeOut" }}
                      className="inline-flex items-center gap-2.5"
                    >
                      <ShoppingBag className="h-4 w-4" strokeWidth={1.85} />
                      <span>Add to Cart</span>
                    </motion.span>
                  )}
                </AnimatePresence>
              </motion.button>

              <motion.button
                type="button"
                whileTap={shouldReduceMotion ? undefined : { scale: 0.92 }}
                transition={{ type: "spring", stiffness: 520, damping: 24 }}
                onClick={() => toggleWishlist(product.id)}
                aria-label={
                  wishlisted ? "Remove from wishlist" : "Save to wishlist"
                }
                aria-pressed={wishlisted}
                className="flex w-14 shrink-0 items-center justify-center rounded-md border border-[#E5E5E5] bg-[#FFFFFF] text-[#111111] transition-colors duration-150 hover:border-[#111111] focus-visible:outline-2 focus-visible:outline-[#111111]"
              >
                <motion.span
                  key={wishlisted ? "saved" : "unsaved"}
                  initial={
                    wishlisted && !shouldReduceMotion ? { scale: 0.72 } : false
                  }
                  animate={
                    wishlisted && !shouldReduceMotion
                      ? { scale: [0.72, 1.32, 0.94, 1] }
                      : { scale: 1 }
                  }
                  transition={{ type: "spring", stiffness: 520, damping: 18 }}
                  className="flex items-center justify-center"
                >
                  <Heart
                    className="h-5 w-5"
                    strokeWidth={1.75}
                    fill={wishlisted ? "#111111" : "none"}
                  />
                </motion.span>
              </motion.button>
            </div>

            {/* Same-Brand / Sub-Category Compact Image-Only Strip */}
            {similarProducts.length > 0 && (
              <div className="mt-5 w-full">
                <p className="mb-2.5 font-sans text-xs font-medium tracking-wider text-neutral-500 uppercase">
                  Similar from {product.subCategory}
                </p>
                <div className="grid grid-cols-3 gap-3">
                  {similarProducts.map((item) => (
                    <Link
                      key={item.id}
                      href={`/product/${item.slug}`}
                      title={item.name}
                      aria-label={item.name}
                      className="group aspect-square overflow-hidden rounded-lg border border-neutral-200 bg-[#F4F4F4] transition-all hover:border-[#111111] active:scale-[0.97]"
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={item.colors[0]?.images[0] ?? ""}
                        alt={item.name}
                        loading="lazy"
                        decoding="async"
                        className="h-full w-full object-cover object-center transition-transform duration-300 group-hover:scale-105"
                      />
                    </Link>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* ================= MIDDLE TABBED INFORMATION SECTION ================= */}
      <section
        aria-label="Product specifications"
        className="border-t border-[#E5E5E5] bg-[#FFFFFF] py-14 md:py-20"
      >
        <div className="mx-auto w-full max-w-[1680px] px-4 md:px-8">
          {/* Clean Horizontal Tab Bar */}
          <div
            role="tablist"
            aria-label="Product details tabs"
            className="flex items-center gap-8 overflow-x-auto border-b border-[#E5E5E5] [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden"
          >
            {INFO_TABS.map((tab) => {
              const isSelected = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={isSelected}
                  onClick={() => setActiveTab(tab.id)}
                  className={`relative shrink-0 pb-4 font-sans text-sm font-semibold transition-colors duration-150 ${
                    isSelected
                      ? "border-b-2 border-[#111111] text-[#111111]"
                      : "border-b-2 border-transparent text-[#666666] hover:text-[#111111]"
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>

          {/* 2-Column Tab Content Grid */}
          <div className="mt-10 grid grid-cols-1 items-center gap-10 lg:grid-cols-12 lg:gap-14">
            {/* Left: Paragraph + Clean Bullet List with Minimal Outline Icons */}
            <div className="lg:col-span-7">
              <p className="max-w-[60ch] font-sans text-base leading-relaxed text-[#333333]">
                {tabContent.lead}
              </p>

              <ul className="mt-6 space-y-3.5">
                {tabContent.bullets.map((bullet, idx) => (
                  <li
                    key={`${activeTab}-${idx}`}
                    className="flex items-start gap-3 font-sans text-sm leading-relaxed text-[#444444]"
                  >
                    {renderTabIcon(activeTab)}
                    <span>{bullet}</span>
                  </li>
                ))}
              </ul>
            </div>

            {/* Right: Crisp Rounded Close-Up Detail Photo */}
            <div className="lg:col-span-5">
              <div className="aspect-[4/3] w-full overflow-hidden rounded-xl bg-[#F4F4F4]">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={product.tabs.detailImage}
                  alt={`${product.name} material and stitching detail`}
                  loading="lazy"
                  decoding="async"
                  className="h-full w-full object-cover object-center"
                />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ================= BOTTOM RECOMMENDATIONS (YOU MAY ALSO LIKE) ================= */}
      <section
        aria-labelledby="related-products-heading"
        className="border-t border-[#E5E5E5] bg-[#FFFFFF] py-16 md:py-24"
      >
        <div className="mx-auto w-full max-w-[1680px] px-4 md:px-8">
          <div className="mb-8 flex items-end justify-between gap-4">
            <h2
              id="related-products-heading"
              className="font-display text-2xl leading-none font-bold tracking-tight text-[#111111] uppercase md:text-3xl"
            >
              You May Also Like
            </h2>

            <Link
              href="/shop"
              className="inline-flex items-center gap-1.5 font-sans text-sm font-semibold text-[#111111] hover:underline hover:underline-offset-4 active:scale-[0.97]"
            >
              <span>View All</span>
              <ArrowRight className="h-4 w-4" strokeWidth={1.8} />
            </Link>
          </div>

          <div className="grid grid-cols-2 gap-x-2.5 gap-y-6 md:gap-x-3 md:gap-y-8 lg:grid-cols-4">
            {relatedProducts.map((item) => (
              <ProductCard key={item.id} product={item} />
            ))}
          </div>
        </div>
      </section>

      {/* ================= FULL-SCREEN ZOOM LIGHTBOX MODAL (SWIPE DOWN TO CLOSE) ================= */}
      <AnimatePresence>
        {isLightboxOpen && (
          <LightboxModal
            productName={product.name}
            galleryImages={galleryImages}
            activeImageIdx={activeImageIdx}
            activeImageSrc={activeImageSrc}
            isMagnified={isLightboxMagnified}
            origin={lightboxOrigin}
            onClose={() => {
              setIsLightboxOpen(false);
              setIsLightboxMagnified(false);
            }}
            onToggleMagnify={() => setIsLightboxMagnified((prev) => !prev)}
            onMouseMove={handleLightboxMouseMove}
            onPrev={() => {
              setIsLightboxMagnified(false);
              setActiveImageIdx(
                (prev) => (prev - 1 + galleryImages.length) % galleryImages.length
              );
            }}
            onNext={() => {
              setIsLightboxMagnified(false);
              setActiveImageIdx((prev) => (prev + 1) % galleryImages.length);
            }}
          />
        )}
      </AnimatePresence>

      {/* ================= RESPONSIVE SIZE GUIDE MODAL / MOBILE BOTTOM SHEET ================= */}
      <AnimatePresence>
        {isSizeGuideOpen && (
          <SizeGuideSheet
            category={product.category}
            onClose={() => setIsSizeGuideOpen(false)}
          />
        )}
      </AnimatePresence>
    </div>
  );
}
