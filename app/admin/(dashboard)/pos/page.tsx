"use client";

import { useCallback, useEffect, useMemo, useState, type FormEvent } from "react";
import Link from "next/link";
import {
  Barcode,
  Camera,
  Check,
  ChevronDown,
  ChevronUp,
  Copy,
  Minus,
  Percent,
  Plus,
  Search,
  Smartphone,
  Trash2,
  User,
  Volume2,
  VolumeX,
  X,
} from "lucide-react";
import { formatPrice } from "@/src/config/store";
import { CameraBarcodeScannerModal } from "@/src/components/admin/CameraBarcodeScannerModal";
import { GlobalScannerListener } from "@/src/components/admin/GlobalScannerListener";
import {
  ThermalReceiptModal,
  type ReceiptOrderData,
} from "@/src/components/admin/ThermalReceiptModal";

interface PosVariant {
  id: string;
  productId: string;
  productName: string;
  categoryName?: string;
  variantLabel: string;
  sku: string;
  barcode: string;
  stock: number;
  unitPrice: number;
  regularPrice?: number;
  salePrice?: number | null;
  image?: string | null;
}

interface PosCartLine extends PosVariant {
  quantity: number;
  itemDiscount: number;
}

const CART_STORAGE_KEY = "dreevv_pos_cart_v1";

function playTone(type: "ok" | "err", muted: boolean) {
  if (muted || typeof window === "undefined") return;
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext })
        .webkitAudioContext;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type === "ok" ? "sine" : "sawtooth";
    osc.frequency.value = type === "ok" ? 1046 : 220;
    gain.gain.value = 0.08;
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + (type === "ok" ? 0.09 : 0.22));
  } catch {
    // Ignore audio errors
  }
}

export default function AdminPosPage() {
  // Catalog & merchant numbers
  const [catalogVariants, setCatalogVariants] = useState<PosVariant[]>([]);
  const [categories, setCategories] = useState<{ id: string; name: string }[]>(
    []
  );
  const [activeCategory, setActiveCategory] = useState("All");
  const [bkashNumber, setBkashNumber] = useState("");
  const [nagadNumber, setNagadNumber] = useState("");

  // Search & scanner controls
  const [searchQ, setSearchQ] = useState("");
  const [muted, setMuted] = useState(false);
  const [cameraOpen, setCameraOpen] = useState(false);
  const [mobileTab, setMobileTab] = useState<"catalog" | "bill">("catalog");

  // Remote phone pairing
  const [pairCode, setPairCode] = useState<string | null>(null);
  const [pairModalOpen, setPairModalOpen] = useState(false);
  const [copiedPairUrl, setCopiedPairUrl] = useState(false);

  // Non-blocking slide-in scanned product inspector
  const [inspected, setInspected] = useState<{
    variant: PosVariant;
    siblings: PosVariant[];
    related: PosVariant[];
  } | null>(null);

  // Persistent POS cart + green flash highlight
  const [cart, setCart] = useState<PosCartLine[]>([]);
  const [cartHydrated, setCartHydrated] = useState(false);
  const [flashedVariantId, setFlashedVariantId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{
    type: "ok" | "err";
    text: string;
  } | null>(null);

  // Compact Discount / Optional Customer drawer toggle
  const [extrasOpen, setExtrasOpen] = useState(false);
  const [paymentExpanded, setPaymentExpanded] = useState(false);

  // Checkout state (customer fields strictly optional)
  const [customerName, setCustomerName] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");
  const [discountType, setDiscountType] = useState<"FLAT" | "PERCENT">("FLAT");
  const [discountValue, setDiscountValue] = useState("0");
  const [vatPercent, setVatPercent] = useState("0");
  const [paymentMethod, setPaymentMethod] = useState<
    "CASH" | "BKASH" | "NAGAD" | "CARD" | "SPLIT"
  >("CASH");
  const [paymentRef, setPaymentRef] = useState("");
  const [cashTendered, setCashTendered] = useState("");
  const [splitCash, setSplitCash] = useState("0");
  const [splitBkash, setSplitBkash] = useState("0");
  const [splitNagad, setSplitNagad] = useState("0");
  const [splitCard, setSplitCard] = useState("0");
  const [checkingOut, setCheckingOut] = useState(false);
  const [receipt, setReceipt] = useState<{
    order: ReceiptOrderData;
    footer: string;
  } | null>(null);

  // Hydrate persistent cart from localStorage
  useEffect(() => {
    const id = window.setTimeout(() => {
      try {
        const raw = window.localStorage.getItem(CART_STORAGE_KEY);
        if (raw) {
          const parsed = JSON.parse(raw);
          if (Array.isArray(parsed)) setCart(parsed);
        }
      } catch {
        // Ignore storage errors
      } finally {
        setCartHydrated(true);
      }
    }, 0);
    return () => window.clearTimeout(id);
  }, []);

  useEffect(() => {
    if (!cartHydrated) return;
    try {
      window.localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(cart));
    } catch {
      // Ignore storage errors
    }
  }, [cart, cartHydrated]);

  // Preload clickable POS catalog + store merchant numbers
  const loadCatalog = useCallback(async () => {
    const res = await fetch("/api/admin/pos/scan?catalog=1");
    if (!res.ok) return;
    const data = await res.json();
    setCatalogVariants(data.variants ?? []);
    setCategories(data.categories ?? []);
    setBkashNumber(data.bkashNumber ?? "");
    setNagadNumber(data.nagadNumber ?? "");
  }, []);

  useEffect(() => {
    const id = window.setTimeout(() => {
      void loadCatalog();
    }, 0);
    return () => window.clearTimeout(id);
  }, [loadCatalog]);

  const flashItem = (id: string) => {
    setFlashedVariantId(id);
    window.setTimeout(() => {
      setFlashedVariantId((curr) => (curr === id ? null : curr));
    }, 1500);
  };

  const addVariantToCart = useCallback(
    (v: PosVariant) => {
      if (v.stock <= 0) {
        playTone("err", muted);
        setFeedback({
          type: "err",
          text: `${v.productName} (${v.variantLabel}) is out of stock.`,
        });
        return;
      }

      setCart((prev) => {
        const existing = prev.find((i) => i.id === v.id);
        if (existing) {
          if (existing.quantity >= v.stock) {
            playTone("err", muted);
            setFeedback({
              type: "err",
              text: `Max available stock (${v.stock}) reached for ${v.productName}.`,
            });
            return prev;
          }
          playTone("ok", muted);
          flashItem(v.id);
          setFeedback({
            type: "ok",
            text: `+1 ${v.productName} (${v.variantLabel})`,
          });
          return prev.map((i) =>
            i.id === v.id ? { ...i, quantity: i.quantity + 1 } : i
          );
        }
        playTone("ok", muted);
        flashItem(v.id);
        setFeedback({
          type: "ok",
          text: `Added ${v.productName} (${v.variantLabel})`,
        });
        return [...prev, { ...v, quantity: 1, itemDiscount: 0 }];
      });
    },
    [muted]
  );

  // Full scan lookup: adds to cart + opens non-blocking side popup with siblings & related upsells
  const inspectAndAddByCode = useCallback(
    async (code: string, addToBill = true) => {
      const clean = code.trim();
      if (!clean) return;
      const res = await fetch(
        `/api/admin/pos/scan?code=${encodeURIComponent(clean)}`
      );
      const data = await res.json();
      if (!res.ok || !data.variant) {
        playTone("err", muted);
        setFeedback({
          type: "err",
          text: data.error || `Barcode "${clean}" not found`,
        });
        return;
      }

      setInspected({
        variant: data.variant,
        siblings: data.siblings ?? [],
        related: data.related ?? [],
      });

      if (addToBill) {
        addVariantToCart(data.variant);
      }
    },
    [addVariantToCart, muted]
  );

  // Poll Phone-to-PC remote scans every 1200ms while paired & tab visible
  useEffect(() => {
    if (!pairCode) return;
    const timer = window.setInterval(async () => {
      if (document.hidden) return;
      try {
        const res = await fetch(
          `/api/admin/pos/remote?code=${encodeURIComponent(pairCode)}`
        );
        if (!res.ok) return;
        const data = await res.json();
        const scans: { id: string; barcode: string }[] = data.scans ?? [];
        for (const s of scans) {
          await inspectAndAddByCode(s.barcode, true);
        }
      } catch {
        // Ignore transient poll errors
      }
    }, 1200);
    return () => window.clearInterval(timer);
  }, [pairCode, inspectAndAddByCode]);

  const handleSearchEnter = async (e: FormEvent) => {
    e.preventDefault();
    const clean = searchQ.trim();
    if (!clean) return;
    const exact = catalogVariants.find(
      (v) =>
        v.barcode.toLowerCase() === clean.toLowerCase() ||
        v.sku.toLowerCase() === clean.toLowerCase()
    );
    if (exact) {
      setSearchQ("");
      await inspectAndAddByCode(exact.barcode, true);
    } else {
      await inspectAndAddByCode(clean, true);
      setSearchQ("");
    }
  };

  // Category counts for pill badges
  const categoryCounts = useMemo(() => {
    const map = new Map<string, number>();
    for (const v of catalogVariants) {
      const cat = v.categoryName || "Other";
      map.set(cat, (map.get(cat) ?? 0) + 1);
    }
    return map;
  }, [catalogVariants]);

  const filteredCatalog = useMemo(() => {
    const q = searchQ.trim().toLowerCase();
    return catalogVariants.filter((v) => {
      if (activeCategory !== "All" && v.categoryName !== activeCategory) {
        return false;
      }
      if (q) {
        const hay =
          `${v.productName} ${v.variantLabel} ${v.sku} ${v.barcode}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [catalogVariants, activeCategory, searchQ]);

  // Totals
  const totalItemCount = cart.reduce((s, i) => s + i.quantity, 0);
  const subtotal = cart.reduce(
    (s, i) => s + Math.max(0, i.unitPrice - i.itemDiscount) * i.quantity,
    0
  );
  const discNum = Number(discountValue) || 0;
  const discountAmount =
    discountType === "FLAT"
      ? Math.min(subtotal, discNum)
      : Math.round((subtotal * Math.min(100, discNum)) / 100);
  const afterDiscount = Math.max(0, subtotal - discountAmount);
  const vatAmount = Math.round(
    (afterDiscount * (Number(vatPercent) || 0)) / 100
  );
  const grandTotal = afterDiscount + vatAmount;

  const splitSum =
    (Number(splitCash) || 0) +
    (Number(splitBkash) || 0) +
    (Number(splitNagad) || 0) +
    (Number(splitCard) || 0);

  const effectivePaid =
    paymentMethod === "SPLIT"
      ? splitSum
      : paymentMethod === "CASH"
        ? Number(cashTendered) || 0
        : grandTotal;

  const changeReturn = Math.max(0, effectivePaid - grandTotal);

  const handleCheckout = async () => {
    if (cart.length === 0) {
      setFeedback({
        type: "err",
        text: "Scan or tap at least 1 product to bill.",
      });
      return;
    }

    setCheckingOut(true);
    setFeedback(null);

    try {
      const res = await fetch("/api/admin/pos/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          items: cart.map((c) => ({
            variantId: c.id,
            quantity: c.quantity,
            itemDiscount: c.itemDiscount,
          })),
          customerName: customerName.trim() || undefined,
          customerPhone: customerPhone.trim() || undefined,
          discountType: discNum > 0 ? discountType : null,
          discountValue: discNum,
          vatPercent: Number(vatPercent) || 0,
          paymentMethod,
          paymentRef: paymentRef.trim() || undefined,
          paidAmount: effectivePaid,
          paymentSplit:
            paymentMethod === "SPLIT"
              ? {
                  CASH: Number(splitCash) || 0,
                  BKASH: Number(splitBkash) || 0,
                  NAGAD: Number(splitNagad) || 0,
                  CARD: Number(splitCard) || 0,
                }
              : undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        playTone("err", muted);
        setFeedback({ type: "err", text: data.error || "Checkout failed" });
        setCheckingOut(false);
        return;
      }

      playTone("ok", muted);
      setReceipt({ order: data.order, footer: data.receiptFooter });
      setCart([]);
      setInspected(null);
      setCustomerName("");
      setCustomerPhone("");
      setDiscountValue("0");
      setVatPercent("0");
      setPaymentRef("");
      setCashTendered("");
      setSplitCash("0");
      setSplitBkash("0");
      setSplitNagad("0");
      setSplitCard("0");
      setExtrasOpen(false);
      void loadCatalog();
    } catch {
      setFeedback({ type: "err", text: "Network error during checkout" });
    } finally {
      setCheckingOut(false);
    }
  };

  const openPairModal = () => {
    if (!pairCode) {
      setPairCode(String(Math.floor(1000 + Math.random() * 9000)));
    }
    setPairModalOpen(true);
  };

  const pairUrl =
    typeof window !== "undefined" && pairCode
      ? `${window.location.origin}/admin/pos/remote?code=${pairCode}`
      : "";

  const inspectedCartLine = inspected
    ? cart.find((c) => c.id === inspected.variant.id) ?? null
    : null;

  const extrasSummaryParts: string[] = [];
  if (discountAmount > 0) {
    extrasSummaryParts.push(`Disc -${formatPrice(discountAmount)}`);
  }
  if ((Number(vatPercent) || 0) > 0) {
    extrasSummaryParts.push(`VAT ${vatPercent}%`);
  }
  if (customerName.trim() || customerPhone.trim()) {
    extrasSummaryParts.push(customerName.trim() || customerPhone.trim());
  }

  return (
    <div className="flex flex-col pb-20 lg:h-[calc(100vh-116px)] lg:min-h-[580px] lg:pb-0">
      {/* Always-On Hands-Free Global USB/Bluetooth HID Barcode Listener */}
      <GlobalScannerListener
        onScan={(code) => {
          void inspectAndAddByCode(code, true);
        }}
      />

      {/* Mobile Tab Switcher (< lg) */}
      <div className="mb-3 grid grid-cols-2 gap-1.5 rounded-full border border-[#ECEEF2] bg-[#F6F7F9] p-1 lg:hidden">
        <button
          type="button"
          onClick={() => setMobileTab("catalog")}
          className={`h-9 rounded-full font-sans text-xs font-semibold transition-colors ${
            mobileTab === "catalog"
              ? "bg-[#111111] text-white"
              : "text-[#6B7280]"
          }`}
        >
          Catalog &amp; Scan
        </button>
        <button
          type="button"
          onClick={() => setMobileTab("bill")}
          className={`h-9 rounded-full font-sans text-xs font-semibold transition-colors ${
            mobileTab === "bill"
              ? "bg-[#E11D2E] text-white"
              : "text-[#6B7280]"
          }`}
        >
          Detail Transaction ({totalItemCount})
        </button>
      </div>

      {/* 2-COLUMN VIEWPORT-LOCKED RETAIL POS SPLIT (~63% Left / ~37% Right) */}
      <div className="grid min-h-0 flex-1 grid-cols-1 gap-5 lg:grid-cols-12">
        {/* LEFT COLUMN (~63%): Category Pills + Search/Scan Toolbar + Slide-In Inspector + Scrollable 3-Col Product Cards */}
        <div
          className={`flex min-h-0 flex-col gap-3.5 lg:col-span-7 xl:col-span-8 ${
            mobileTab === "bill" ? "hidden lg:flex" : "flex"
          }`}
        >
          {/* Top Search & Hardware Controls Bar */}
          <div className="flex shrink-0 flex-wrap items-center gap-2">
            <form
              onSubmit={handleSearchEnter}
              className="relative flex min-w-[200px] flex-1 items-center"
            >
              <Search className="pointer-events-none absolute left-3.5 h-4 w-4 text-[#6B7280]" />
              <input
                type="search"
                value={searchQ}
                onChange={(e) => setSearchQ(e.target.value)}
                placeholder="Search products, SKU, or scan barcode..."
                className="h-10 w-full rounded-full border border-[#ECEEF2] bg-[#F6F7F9] pr-16 pl-10 font-sans text-xs text-[#111111] placeholder:text-[#6B7280] focus:border-[#111111] focus:bg-white focus:outline-none"
              />
              {searchQ.trim() && (
                <button
                  type="submit"
                  className="absolute right-1.5 h-7 rounded-full bg-[#E11D2E] px-3 font-sans text-[11px] font-semibold text-white hover:bg-[#C81626]"
                >
                  Add
                </button>
              )}
            </form>

            <button
              type="button"
              onClick={() => setCameraOpen(true)}
              className="inline-flex h-10 items-center gap-1.5 rounded-full border border-[#ECEEF2] bg-white px-3.5 font-sans text-xs font-semibold text-[#111111] transition-colors hover:border-[#111111]"
            >
              <Camera className="h-3.5 w-3.5 text-[#E11D2E]" />
              <span>Camera</span>
            </button>

            <button
              type="button"
              onClick={openPairModal}
              className={`inline-flex h-10 items-center gap-1.5 rounded-full border px-3.5 font-sans text-xs font-semibold transition-colors ${
                pairCode
                  ? "border-[#E11D2E]/30 bg-[#FFF1F2] text-[#E11D2E]"
                  : "border-[#ECEEF2] bg-white text-[#111111] hover:border-[#E11D2E] hover:text-[#E11D2E]"
              }`}
            >
              <Smartphone className="h-3.5 w-3.5" />
              <span>{pairCode ? `Phone · ${pairCode}` : "Pair Phone"}</span>
            </button>

            <button
              type="button"
              onClick={() => setMuted((m) => !m)}
              aria-label={muted ? "Unmute beep" : "Mute beep"}
              title={muted ? "Sound Muted" : "Beep Sound On"}
              className="flex h-10 w-10 items-center justify-center rounded-full border border-[#ECEEF2] bg-white text-[#6B7280] transition-colors hover:border-[#111111] hover:text-[#111111]"
            >
              {muted ? (
                <VolumeX className="h-4 w-4" />
              ) : (
                <Volume2 className="h-4 w-4" />
              )}
            </button>
          </div>

          {/* Horizontal Pill Category Tabs with Inline Count Badges */}
          <div className="flex shrink-0 items-center gap-2 overflow-x-auto pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
            <button
              type="button"
              onClick={() => setActiveCategory("All")}
              className={`inline-flex shrink-0 items-center gap-2 rounded-full border px-3.5 py-1.5 font-sans text-xs font-semibold transition-all ${
                activeCategory === "All"
                  ? "border-[#111111] bg-white text-[#111111] shadow-xs"
                  : "border-transparent bg-[#F6F7F9] text-[#6B7280] hover:bg-[#ECEEF2] hover:text-[#111111]"
              }`}
            >
              <span>All Products</span>
              <span
                className={`rounded-full px-2 py-0.5 font-mono text-[10px] font-bold tabular-nums ${
                  activeCategory === "All"
                    ? "bg-[#E11D2E] text-white"
                    : "bg-white text-[#6B7280]"
                }`}
              >
                {catalogVariants.length}
              </span>
            </button>

            {categories.map((c) => {
              const count = categoryCounts.get(c.name) ?? 0;
              const isActive = activeCategory === c.name;
              return (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => setActiveCategory(c.name)}
                  className={`inline-flex shrink-0 items-center gap-2 rounded-full border px-3.5 py-1.5 font-sans text-xs font-semibold transition-all ${
                    isActive
                      ? "border-[#111111] bg-white text-[#111111] shadow-xs"
                      : "border-transparent bg-[#F6F7F9] text-[#6B7280] hover:bg-[#ECEEF2] hover:text-[#111111]"
                  }`}
                >
                  <span>{c.name}</span>
                  <span
                    className={`rounded-full px-2 py-0.5 font-mono text-[10px] font-bold tabular-nums ${
                      isActive
                        ? "bg-[#E11D2E] text-white"
                        : "bg-white text-[#6B7280]"
                    }`}
                  >
                    {count}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Inline Scan / Cart Feedback */}
          {feedback && (
            <div
              className={`flex shrink-0 items-center justify-between rounded-2xl border px-3.5 py-2 font-sans text-xs font-medium ${
                feedback.type === "err"
                  ? "border-[#E11D2E]/30 bg-[#FFF1F2] text-[#C81626]"
                  : "border-emerald-200 bg-emerald-50 text-emerald-800"
              }`}
            >
              <span>{feedback.text}</span>
              <button
                type="button"
                onClick={() => setFeedback(null)}
                className="ml-2 opacity-60 hover:opacity-100"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          )}

          {/* NON-BLOCKING SLIDE-IN SCANNED PRODUCT POPUP (Never blocks back-to-back scans) */}
          {inspected && (
            <div className="shrink-0 space-y-3 rounded-3xl border border-[#ECEEF2] bg-white p-4 shadow-[0_14px_34px_-14px_rgba(17,17,17,0.16)] ring-1 ring-[#E11D2E]/15">
              <div className="flex items-start justify-between gap-3">
                <div className="flex min-w-0 items-center gap-3.5">
                  <div className="h-18 w-18 shrink-0 overflow-hidden rounded-2xl border border-[#ECEEF2] bg-[#F6F7F9]">
                    {inspected.variant.image ? (
                      /* eslint-disable-next-line @next/next/no-img-element */
                      <img
                        src={inspected.variant.image}
                        alt={inspected.variant.productName}
                        className="h-full w-full object-cover object-center"
                      />
                    ) : (
                      <div className="flex h-full w-full items-center justify-center font-mono text-[9px] text-[#6B7280]">
                        NO PHOTO
                      </div>
                    )}
                  </div>
                  <div className="min-w-0">
                    <span className="inline-block rounded-full bg-[#FFF1F2] px-2.5 py-0.5 font-mono text-[9px] font-bold tracking-[0.12em] text-[#E11D2E] uppercase">
                      Anti-Fraud Visual Check
                    </span>
                    <h2 className="mt-1 truncate font-sans text-base font-bold text-[#111111]">
                      {inspected.variant.productName}
                    </h2>
                    <div className="mt-1 flex flex-wrap items-center gap-2 text-xs">
                      <span className="rounded-full bg-[#111111] px-2.5 py-0.5 font-mono text-[10px] font-semibold text-white">
                        {inspected.variant.variantLabel}
                      </span>
                      <span className="font-mono font-bold text-[#111111] tabular-nums">
                        {formatPrice(inspected.variant.unitPrice)}
                      </span>
                      <span
                        className={`rounded-full px-2 py-0.5 font-mono text-[10px] font-semibold ${
                          inspected.variant.stock <= 3
                            ? "bg-[#FFF1F2] text-[#E11D2E]"
                            : "bg-emerald-50 text-emerald-700"
                        }`}
                      >
                        {inspected.variant.stock} Stock
                      </span>
                    </div>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => setInspected(null)}
                  aria-label="Dismiss inspection panel"
                  className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#F6F7F9] text-[#6B7280] transition-colors hover:bg-[#111111] hover:text-white"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              {/* Quick Controls (+1/-1, Per-Item Discount, Print Sticker) */}
              <div className="flex flex-wrap items-center justify-between gap-2 border-y border-[#ECEEF2] py-2.5">
                <div className="inline-flex items-center gap-2 rounded-full bg-[#F6F7F9] p-1">
                  <button
                    type="button"
                    onClick={() =>
                      setCart((prev) =>
                        prev
                          .map((c) =>
                            c.id === inspected.variant.id
                              ? { ...c, quantity: c.quantity - 1 }
                              : c
                          )
                          .filter((c) => c.quantity > 0)
                      )
                    }
                    className="flex h-7 w-7 items-center justify-center rounded-full bg-white text-[#111111] shadow-2xs hover:bg-[#111111] hover:text-white"
                  >
                    <Minus className="h-3.5 w-3.5" />
                  </button>
                  <span className="min-w-7 text-center font-mono text-xs font-bold tabular-nums">
                    {String(inspectedCartLine?.quantity ?? 0).padStart(2, "0")}
                  </span>
                  <button
                    type="button"
                    onClick={() => addVariantToCart(inspected.variant)}
                    className="flex h-7 w-7 items-center justify-center rounded-full bg-[#E11D2E] text-white hover:bg-[#C81626]"
                  >
                    <Plus className="h-3.5 w-3.5" />
                  </button>
                </div>

                {inspectedCartLine && (
                  <label className="flex items-center gap-1.5 font-sans text-xs font-medium text-[#6B7280]">
                    <span>Item Disc ৳</span>
                    <input
                      type="number"
                      min={0}
                      max={inspectedCartLine.unitPrice}
                      value={inspectedCartLine.itemDiscount}
                      onChange={(e) => {
                        const val = Math.max(0, Number(e.target.value) || 0);
                        setCart((prev) =>
                          prev.map((c) =>
                            c.id === inspected.variant.id
                              ? { ...c, itemDiscount: val }
                              : c
                          )
                        );
                      }}
                      className="h-8 w-20 rounded-full border border-[#ECEEF2] bg-[#F6F7F9] px-3 font-mono text-xs font-bold text-[#111111] focus:border-[#111111] focus:bg-white focus:outline-none"
                    />
                  </label>
                )}

                <Link
                  href={`/admin/barcodes?productId=${inspected.variant.productId}`}
                  className="inline-flex h-8 items-center gap-1.5 rounded-full border border-[#ECEEF2] bg-[#F6F7F9] px-3 font-sans text-xs font-semibold text-[#111111] transition-colors hover:border-[#111111] hover:bg-white"
                >
                  <Barcode className="h-3.5 w-3.5 text-[#E11D2E]" />
                  <span>Print Sticker</span>
                </Link>
              </div>

              {/* Sibling Variants (Other Sizes & Colors — 1-Click Add/Swap) */}
              {inspected.siblings.length > 1 && (
                <div>
                  <p className="mb-1.5 font-sans text-[11px] font-semibold text-[#6B7280]">
                    Other Sizes &amp; Colors
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {inspected.siblings.map((sib) => {
                      const isCur = sib.id === inspected.variant.id;
                      return (
                        <button
                          key={sib.id}
                          type="button"
                          disabled={sib.stock <= 0}
                          onClick={() => {
                            setInspected((prev) =>
                              prev ? { ...prev, variant: sib } : prev
                            );
                            addVariantToCart(sib);
                          }}
                          className={`rounded-full border px-3 py-1 font-mono text-[11px] font-semibold transition-colors disabled:opacity-40 ${
                            isCur
                              ? "border-[#E11D2E] bg-[#E11D2E] text-white"
                              : "border-[#ECEEF2] bg-[#F6F7F9] text-[#111111] hover:border-[#111111] hover:bg-white"
                          }`}
                        >
                          {sib.variantLabel} ({sib.stock})
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Related Products Upsell Strip */}
              {inspected.related.length > 0 && (
                <div>
                  <p className="mb-1.5 font-sans text-[11px] font-semibold text-[#6B7280]">
                    Related Upsell Items
                  </p>
                  <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                    {inspected.related.map((rel) => (
                      <button
                        key={rel.id}
                        type="button"
                        onClick={() => addVariantToCart(rel)}
                        className="flex items-center gap-2 rounded-2xl border border-[#ECEEF2] bg-[#F6F7F9] p-1.5 text-left transition-colors hover:border-[#E11D2E] hover:bg-white"
                      >
                        <div className="h-9 w-9 shrink-0 overflow-hidden rounded-xl bg-white">
                          {rel.image && (
                            /* eslint-disable-next-line @next/next/no-img-element */
                            <img
                              src={rel.image}
                              alt=""
                              className="h-full w-full object-cover"
                            />
                          )}
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="truncate font-sans text-[11px] font-semibold text-[#111111]">
                            {rel.productName}
                          </p>
                          <p className="font-mono text-[10px] font-bold text-[#E11D2E]">
                            + {formatPrice(rel.unitPrice)}
                          </p>
                        </div>
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* SCROLLABLE 3-COLUMN PRODUCT CARD GRID */}
          <div className="min-h-0 flex-1 overflow-y-auto pr-1">
            {filteredCatalog.length === 0 ? (
              <div className="flex h-52 flex-col items-center justify-center rounded-3xl border border-dashed border-[#ECEEF2] bg-[#F6F7F9]/60 text-center">
                <p className="font-sans text-sm font-semibold text-[#111111]">
                  No matching items found
                </p>
                <p className="mt-1 font-sans text-xs text-[#6B7280]">
                  Try another category tab or scan a product barcode.
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-3.5 pb-2 xl:grid-cols-3">
                {filteredCatalog.slice(0, 48).map((v) => {
                  const isLow = v.stock > 0 && v.stock <= 3;
                  const isOut = v.stock <= 0;
                  return (
                    <div
                      key={v.id}
                      onClick={() => {
                        if (!isOut) {
                          void inspectAndAddByCode(v.barcode, true);
                        }
                      }}
                      className={`group flex flex-col rounded-2xl border border-[#ECEEF2] bg-white p-3 transition-all ${
                        isOut
                          ? "cursor-not-allowed opacity-50"
                          : "cursor-pointer hover:-translate-y-0.5 hover:border-[#111111]/20 hover:shadow-[0_12px_28px_-14px_rgba(17,17,17,0.18)]"
                      }`}
                    >
                      <div className="relative aspect-[4/3] w-full overflow-hidden rounded-xl bg-[#F6F7F9]">
                        {v.image ? (
                          /* eslint-disable-next-line @next/next/no-img-element */
                          <img
                            src={v.image}
                            alt={v.productName}
                            loading="lazy"
                            className="h-full w-full object-cover object-center transition-transform duration-300 group-hover:scale-[1.04]"
                          />
                        ) : (
                          <div className="flex h-full w-full items-center justify-center font-mono text-[10px] text-[#6B7280]">
                            NO PHOTO
                          </div>
                        )}
                        <span
                          className={`absolute top-2 left-2 rounded-full px-2.5 py-0.5 font-sans text-[10px] font-semibold shadow-xs ${
                            isOut
                              ? "bg-neutral-500 text-white"
                              : isLow
                                ? "bg-[#E11D2E] text-white"
                                : "bg-[#111111] text-white"
                          }`}
                        >
                          {isOut ? "Sold Out" : `${v.stock} Stock`}
                        </span>
                      </div>

                      <div className="mt-3 flex flex-1 flex-col">
                        <p className="line-clamp-1 font-sans text-[13px] font-bold text-[#111111]">
                          {v.productName}
                        </p>
                        <p className="mt-0.5 truncate font-sans text-[11px] text-[#6B7280]">
                          {v.variantLabel}
                        </p>

                        <div className="mt-3 flex items-center justify-between gap-2 pt-1">
                          <span className="font-mono text-sm font-bold text-[#111111] tabular-nums">
                            {formatPrice(v.unitPrice)}
                          </span>
                          <button
                            type="button"
                            disabled={isOut}
                            onClick={(e) => {
                              e.stopPropagation();
                              void inspectAndAddByCode(v.barcode, true);
                            }}
                            className="inline-flex h-8 items-center gap-1 rounded-full bg-[#F6F7F9] px-3 font-sans text-[11px] font-semibold text-[#111111] transition-colors group-hover:bg-[#E11D2E] group-hover:text-white disabled:pointer-events-none"
                          >
                            <Plus className="h-3.5 w-3.5" />
                            <span>Add</span>
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        {/* RIGHT COLUMN (~37%): FULL-HEIGHT "DETAIL TRANSACTION" PANEL — ZERO BOTTOM GAP */}
        <aside
          className={`flex min-h-0 flex-col rounded-3xl border border-[#ECEEF2] bg-[#F6F7F9] p-4 lg:col-span-5 lg:h-full xl:col-span-4 ${
            mobileTab === "catalog" ? "hidden lg:flex" : "flex"
          }`}
        >
          {/* Panel Header (shrink-0) */}
          <div className="flex shrink-0 items-center justify-between pb-3">
            <div className="flex items-center gap-2">
              <h2 className="font-sans text-[15px] font-bold text-[#111111]">
                Detail Transaction
              </h2>
              <span className="rounded-full bg-[#111111] px-2 py-0.5 font-mono text-[10px] font-bold text-white tabular-nums">
                {totalItemCount}
              </span>
            </div>

            {cart.length > 0 && (
              <button
                type="button"
                onClick={() => {
                  setCart([]);
                  setInspected(null);
                }}
                className="inline-flex items-center gap-1.5 rounded-full border border-[#ECEEF2] bg-white px-3 py-1.5 font-sans text-[11px] font-semibold text-[#6B7280] transition-colors hover:border-[#E11D2E] hover:text-[#E11D2E]"
              >
                <Trash2 className="h-3.5 w-3.5" />
                <span>Reset Order</span>
              </button>
            )}
          </div>

          {/* Scrollable Cart List (flex-1 min-h-0 overflow-y-auto — fills all available height) */}
          <div className="min-h-0 flex-1 space-y-2.5 overflow-y-auto pr-0.5">
            {cart.length === 0 ? (
              <div className="flex h-full min-h-[180px] flex-col items-center justify-center rounded-2xl border border-dashed border-[#ECEEF2] bg-white/70 p-6 text-center">
                <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#FFF1F2] text-[#E11D2E]">
                  <Barcode className="h-5 w-5" />
                </div>
                <p className="mt-3 font-sans text-xs font-semibold text-[#111111]">
                  Ready to Bill
                </p>
                <p className="mt-1 max-w-[220px] font-sans text-[11px] text-[#6B7280]">
                  Scan any DREEVV barcode hands-free or tap a product card on
                  the left.
                </p>
              </div>
            ) : (
              cart.map((item) => {
                const netUnit = Math.max(0, item.unitPrice - item.itemDiscount);
                const lineTotal = netUnit * item.quantity;
                const isFlashed = flashedVariantId === item.id;

                return (
                  <div
                    key={item.id}
                    onClick={() => {
                      void inspectAndAddByCode(item.barcode, false);
                    }}
                    className={`flex cursor-pointer gap-3 rounded-2xl border p-3 transition-colors duration-300 ${
                      isFlashed
                        ? "border-emerald-300 bg-emerald-50"
                        : "border-[#ECEEF2] bg-white hover:border-[#111111]/20"
                    }`}
                  >
                    <div className="h-14 w-14 shrink-0 overflow-hidden rounded-xl bg-[#F6F7F9]">
                      {item.image ? (
                        /* eslint-disable-next-line @next/next/no-img-element */
                        <img
                          src={item.image}
                          alt={item.productName}
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <div className="flex h-full w-full items-center justify-center font-mono text-[8px] text-[#6B7280]">
                          IMG
                        </div>
                      )}
                    </div>

                    <div className="flex min-w-0 flex-1 flex-col justify-between">
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <p className="truncate font-sans text-xs font-bold text-[#111111]">
                            {item.productName}
                          </p>
                          <div className="mt-1 flex flex-wrap items-center gap-1">
                            <span className="rounded-full bg-[#F6F7F9] px-2 py-0.5 font-mono text-[10px] font-medium text-[#6B7280]">
                              {item.variantLabel}
                            </span>
                            {item.itemDiscount > 0 && (
                              <span className="rounded-full bg-[#FFF1F2] px-2 py-0.5 font-mono text-[10px] font-semibold text-[#E11D2E]">
                                -{formatPrice(item.itemDiscount)}
                              </span>
                            )}
                          </div>
                        </div>

                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setCart((prev) =>
                              prev.filter((c) => c.id !== item.id)
                            );
                          }}
                          aria-label={`Remove ${item.productName}`}
                          className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#FFF1F2] text-[#E11D2E] transition-colors hover:bg-[#E11D2E] hover:text-white"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>

                      <div
                        className="mt-2.5 flex items-center justify-between"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <div className="inline-flex items-center gap-1.5 rounded-full bg-[#F6F7F9] p-0.5">
                          <button
                            type="button"
                            onClick={() =>
                              setCart((prev) =>
                                prev
                                  .map((c) =>
                                    c.id === item.id
                                      ? { ...c, quantity: c.quantity - 1 }
                                      : c
                                  )
                                  .filter((c) => c.quantity > 0)
                              )
                            }
                            className="flex h-6 w-6 items-center justify-center rounded-full bg-white text-[#111111] shadow-2xs hover:bg-[#111111] hover:text-white"
                          >
                            <Minus className="h-3 w-3" />
                          </button>
                          <span className="min-w-6 text-center font-mono text-[11px] font-bold text-[#111111] tabular-nums">
                            {String(item.quantity).padStart(2, "0")}
                          </span>
                          <button
                            type="button"
                            onClick={() => addVariantToCart(item)}
                            className="flex h-6 w-6 items-center justify-center rounded-full bg-[#E11D2E] text-white hover:bg-[#C81626]"
                          >
                            <Plus className="h-3 w-3" />
                          </button>
                        </div>

                        <div className="text-right">
                          <span className="font-mono text-xs font-bold text-[#111111] tabular-nums">
                            {formatPrice(lineTotal)}
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>

          {/* PINNED BOTTOM CHECKOUT STACK (mt-auto shrink-0 — ZERO WASTED BOTTOM GAP) */}
          <div className="mt-auto shrink-0 space-y-2.5 pt-3">
            {/* Compact Discount / Optional Customer Toggle Row */}
            <div className="rounded-2xl border border-[#ECEEF2] bg-white p-2.5">
              <div className="flex items-center justify-between gap-2">
                <div className="flex min-w-0 items-center gap-2">
                  <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#FFF1F2] text-[#E11D2E]">
                    <Percent className="h-3.5 w-3.5" />
                  </div>
                  <p className="truncate font-sans text-[11px] font-medium text-[#6B7280]">
                    {extrasSummaryParts.length > 0
                      ? extrasSummaryParts.join(" · ")
                      : "Walk-in · Optional discount / customer"}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => setExtrasOpen((o) => !o)}
                  className="inline-flex shrink-0 items-center gap-1 rounded-full bg-[#E11D2E] px-3 py-1 font-sans text-[11px] font-semibold text-white transition-colors hover:bg-[#C81626]"
                >
                  <span>Discount / Customer</span>
                  {extrasOpen ? (
                    <ChevronDown className="h-3 w-3" />
                  ) : (
                    <ChevronUp className="h-3 w-3" />
                  )}
                </button>
              </div>

              {extrasOpen && (
                <div className="mt-2.5 space-y-2 border-t border-[#ECEEF2] pt-2.5">
                  <div className="grid grid-cols-2 gap-2">
                    <div className="relative">
                      <User className="pointer-events-none absolute top-1/2 left-2.5 h-3.5 w-3.5 -translate-y-1/2 text-[#6B7280]" />
                      <input
                        type="text"
                        value={customerName}
                        onChange={(e) => setCustomerName(e.target.value)}
                        placeholder="Name (Optional)"
                        className="h-8 w-full rounded-xl border border-[#ECEEF2] bg-[#F6F7F9] pr-2.5 pl-8 font-sans text-xs text-[#111111] focus:border-[#111111] focus:bg-white focus:outline-none"
                      />
                    </div>
                    <input
                      type="tel"
                      value={customerPhone}
                      onChange={(e) => setCustomerPhone(e.target.value)}
                      placeholder="Phone (Optional)"
                      className="h-8 w-full rounded-xl border border-[#ECEEF2] bg-[#F6F7F9] px-2.5 font-mono text-xs text-[#111111] focus:border-[#111111] focus:bg-white focus:outline-none"
                    />
                  </div>
                  <div className="grid grid-cols-3 gap-2">
                    <select
                      value={discountType}
                      onChange={(e) =>
                        setDiscountType(e.target.value as "FLAT" | "PERCENT")
                      }
                      className="h-8 rounded-xl border border-[#ECEEF2] bg-[#F6F7F9] px-2 font-sans text-xs font-medium text-[#111111]"
                    >
                      <option value="FLAT">Disc (৳)</option>
                      <option value="PERCENT">Disc (%)</option>
                    </select>
                    <input
                      type="number"
                      min={0}
                      value={discountValue}
                      onChange={(e) => setDiscountValue(e.target.value)}
                      placeholder="0"
                      className="h-8 rounded-xl border border-[#ECEEF2] bg-[#F6F7F9] px-2.5 font-mono text-xs text-[#111111]"
                    />
                    <input
                      type="number"
                      min={0}
                      max={50}
                      value={vatPercent}
                      onChange={(e) => setVatPercent(e.target.value)}
                      placeholder="VAT %"
                      className="h-8 rounded-xl border border-[#ECEEF2] bg-[#F6F7F9] px-2.5 font-mono text-xs text-[#111111]"
                    />
                  </div>
                </div>
              )}
            </div>

            {/* Totals White Card */}
            <div className="space-y-1.5 rounded-2xl border border-[#ECEEF2] bg-white p-3.5 font-sans text-xs">
              <div className="flex justify-between text-[#6B7280]">
                <span>Sub-Total</span>
                <span className="font-mono font-semibold text-[#111111] tabular-nums">
                  {formatPrice(subtotal)}
                </span>
              </div>
              {vatAmount > 0 && (
                <div className="flex justify-between text-[#6B7280]">
                  <span>VAT ({vatPercent}%)</span>
                  <span className="font-mono font-semibold text-[#111111] tabular-nums">
                    {formatPrice(vatAmount)}
                  </span>
                </div>
              )}
              {discountAmount > 0 && (
                <div className="flex justify-between text-[#E11D2E]">
                  <span>Discount</span>
                  <span className="font-mono font-semibold tabular-nums">
                    -{formatPrice(discountAmount)}
                  </span>
                </div>
              )}
              <div className="flex items-center justify-between border-t border-dashed border-[#ECEEF2] pt-2 text-sm font-bold text-[#111111]">
                <span>Total Payment</span>
                <span className="font-mono text-base font-extrabold tabular-nums">
                  {formatPrice(grandTotal)}
                </span>
              </div>
              {paymentMethod === "CASH" && (Number(cashTendered) || 0) > 0 && (
                <div className="flex justify-between pt-0.5 font-mono text-xs font-bold text-emerald-700">
                  <span>Change Return</span>
                  <span>{formatPrice(changeReturn)}</span>
                </div>
              )}
            </div>

            {/* Payment Method Card */}
            <div className="space-y-2 rounded-2xl border border-[#ECEEF2] bg-white p-3">
              <div className="flex items-center justify-between">
                <div className="grid flex-1 grid-cols-5 gap-1">
                  {(["CASH", "BKASH", "NAGAD", "CARD", "SPLIT"] as const).map(
                    (m) => (
                      <button
                        key={m}
                        type="button"
                        onClick={() => {
                          setPaymentMethod(m);
                          setPaymentExpanded(true);
                        }}
                        className={`h-7 rounded-full font-sans text-[10px] font-bold transition-colors ${
                          paymentMethod === m
                            ? "bg-[#111111] text-white"
                            : "bg-[#F6F7F9] text-[#6B7280] hover:text-[#111111]"
                        }`}
                      >
                        {m === "BKASH"
                          ? "bKash"
                          : m === "NAGAD"
                            ? "Nagad"
                            : m === "CASH"
                              ? "Cash"
                              : m === "CARD"
                                ? "Card"
                                : "Split"}
                      </button>
                    )
                  )}
                </div>
              </div>

              {paymentMethod === "CASH" && (
                <div className="space-y-1.5">
                  <div className="flex items-center gap-1.5">
                    <input
                      type="number"
                      min={0}
                      value={cashTendered}
                      onChange={(e) => setCashTendered(e.target.value)}
                      placeholder={`Cash Tendered (Exact: ${grandTotal})`}
                      className="h-8 flex-1 rounded-xl border border-[#ECEEF2] bg-[#F6F7F9] px-3 font-mono text-xs font-bold text-[#111111] focus:border-[#111111] focus:bg-white focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => setPaymentExpanded((p) => !p)}
                      className="h-8 rounded-xl bg-[#F6F7F9] px-2 font-mono text-[10px] font-semibold text-[#6B7280] hover:text-[#111111]"
                    >
                      {paymentExpanded ? "Hide" : "Quick"}
                    </button>
                  </div>
                  {(paymentExpanded || (Number(cashTendered) || 0) > 0) && (
                    <div className="grid grid-cols-4 gap-1">
                      <button
                        type="button"
                        onClick={() => setCashTendered(String(grandTotal))}
                        className="h-7 rounded-full border border-[#ECEEF2] bg-[#F6F7F9] font-mono text-[10px] font-bold text-[#111111] hover:border-[#111111]"
                      >
                        Exact
                      </button>
                      {[500, 1000, 5000].map((amt) => (
                        <button
                          key={amt}
                          type="button"
                          onClick={() =>
                            setCashTendered(
                              String((Number(cashTendered) || 0) + amt)
                            )
                          }
                          className="h-7 rounded-full border border-[#ECEEF2] bg-[#F6F7F9] font-mono text-[10px] font-bold text-[#111111] hover:border-[#111111]"
                        >
                          +৳{amt}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {(paymentMethod === "BKASH" || paymentMethod === "NAGAD") && (
                <div className="space-y-1.5 rounded-xl bg-[#F6F7F9] p-2">
                  <p className="font-mono text-[10px] font-semibold text-[#6B7280]">
                    {paymentMethod} Merchant:{" "}
                    <span className="font-bold text-[#111111]">
                      {(paymentMethod === "BKASH"
                        ? bkashNumber
                        : nagadNumber) || "Configure in Settings"}
                    </span>
                  </p>
                  <input
                    type="text"
                    value={paymentRef}
                    onChange={(e) => setPaymentRef(e.target.value)}
                    placeholder="Optional TrxID / Last 4 Digits"
                    className="h-8 w-full rounded-xl border border-[#ECEEF2] bg-white px-2.5 font-mono text-xs text-[#111111]"
                  />
                </div>
              )}

              {paymentMethod === "CARD" && (
                <input
                  type="text"
                  value={paymentRef}
                  onChange={(e) => setPaymentRef(e.target.value)}
                  placeholder="Optional Card Last 4 / Slip No"
                  className="h-8 w-full rounded-xl border border-[#ECEEF2] bg-[#F6F7F9] px-3 font-mono text-xs text-[#111111] focus:border-[#111111] focus:bg-white focus:outline-none"
                />
              )}

              {paymentMethod === "SPLIT" && (
                <div className="grid grid-cols-2 gap-1.5">
                  <input
                    type="number"
                    min={0}
                    value={splitCash}
                    onChange={(e) => setSplitCash(e.target.value)}
                    placeholder="Cash ৳"
                    className="h-8 rounded-xl border border-[#ECEEF2] bg-[#F6F7F9] px-2.5 font-mono text-xs"
                  />
                  <input
                    type="number"
                    min={0}
                    value={splitBkash}
                    onChange={(e) => setSplitBkash(e.target.value)}
                    placeholder="bKash ৳"
                    className="h-8 rounded-xl border border-[#ECEEF2] bg-[#F6F7F9] px-2.5 font-mono text-xs"
                  />
                  <input
                    type="number"
                    min={0}
                    value={splitNagad}
                    onChange={(e) => setSplitNagad(e.target.value)}
                    placeholder="Nagad ৳"
                    className="h-8 rounded-xl border border-[#ECEEF2] bg-[#F6F7F9] px-2.5 font-mono text-xs"
                  />
                  <input
                    type="number"
                    min={0}
                    value={splitCard}
                    onChange={(e) => setSplitCard(e.target.value)}
                    placeholder="Card ৳"
                    className="h-8 rounded-xl border border-[#ECEEF2] bg-[#F6F7F9] px-2.5 font-mono text-xs"
                  />
                </div>
              )}
            </div>

            {/* Full-Width DREEVV Crimson Complete Sale CTA */}
            <button
              type="button"
              disabled={checkingOut}
              onClick={handleCheckout}
              className="h-12 w-full rounded-full bg-[#E11D2E] font-sans text-sm font-bold text-white shadow-[0_10px_24px_-8px_rgba(225,29,46,0.7)] transition-all hover:bg-[#C81626] active:scale-[0.99] disabled:opacity-50"
            >
              {checkingOut
                ? "Processing Sale..."
                : `Complete Sale · ${formatPrice(grandTotal)}`}
            </button>
          </div>
        </aside>
      </div>

      {/* Mobile Persistent Bottom Bar (< lg) */}
      <div className="fixed inset-x-0 bottom-0 z-40 flex items-center justify-between border-t border-[#ECEEF2] bg-white/95 px-4 py-3 shadow-lg backdrop-blur-md lg:hidden">
        <div className="font-sans text-xs">
          <span className="text-[#6B7280]">{totalItemCount} items · </span>
          <strong className="font-mono text-sm font-bold text-[#111111]">
            {formatPrice(grandTotal)}
          </strong>
        </div>
        <button
          type="button"
          onClick={() => setMobileTab("bill")}
          className="rounded-full bg-[#E11D2E] px-5 py-2 font-sans text-xs font-bold text-white"
        >
          Checkout →
        </button>
      </div>

      {/* Pair Phone Scanner Modal */}
      {pairModalOpen && pairCode && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-[60] flex items-center justify-center bg-black/70 p-4 backdrop-blur-xs"
          onClick={() => setPairModalOpen(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md rounded-3xl border border-[#ECEEF2] bg-white p-6 text-center shadow-2xl"
          >
            <span className="inline-block rounded-full bg-[#FFF1F2] px-3 py-1 font-mono text-[10px] font-bold tracking-[0.14em] text-[#E11D2E] uppercase">
              Wireless Phone-to-PC Sync
            </span>
            <h2 className="mt-2 font-sans text-xl font-bold text-[#111111]">
              Phone Pairing Code
            </h2>
            <p className="mt-3 rounded-2xl bg-[#F6F7F9] py-4 font-mono text-4xl font-black tracking-[0.28em] text-[#111111]">
              {pairCode}
            </p>
            <p className="mt-3 font-sans text-xs text-[#6B7280]">
              Open this link on your phone while logged into DREEVV Admin. Every
              barcode scanned on your phone adds straight to this counter bill.
            </p>
            <div className="mt-4 flex items-center gap-2 rounded-2xl border border-[#ECEEF2] bg-[#F6F7F9] p-2">
              <span className="min-w-0 flex-1 truncate font-mono text-[11px] text-[#111111]">
                {pairUrl}
              </span>
              <button
                type="button"
                onClick={() => {
                  void navigator.clipboard?.writeText(pairUrl);
                  setCopiedPairUrl(true);
                  window.setTimeout(() => setCopiedPairUrl(false), 1500);
                }}
                className="inline-flex h-8 shrink-0 items-center gap-1 rounded-full bg-[#111111] px-3 font-sans text-[11px] font-semibold text-white hover:bg-[#E11D2E]"
              >
                {copiedPairUrl ? (
                  <>
                    <Check className="h-3 w-3" />
                    <span>Copied</span>
                  </>
                ) : (
                  <>
                    <Copy className="h-3 w-3" />
                    <span>Copy Link</span>
                  </>
                )}
              </button>
            </div>
            <div className="mt-5 flex justify-center gap-2">
              <button
                type="button"
                onClick={() => {
                  setPairCode(null);
                  setPairModalOpen(false);
                }}
                className="rounded-full border border-[#ECEEF2] px-5 py-2 font-sans text-xs font-semibold text-[#6B7280] hover:border-[#E11D2E] hover:text-[#E11D2E]"
              >
                Unpair
              </button>
              <button
                type="button"
                onClick={() => setPairModalOpen(false)}
                className="rounded-full bg-[#E11D2E] px-6 py-2 font-sans text-xs font-semibold text-white hover:bg-[#C81626]"
              >
                Keep Listening
              </button>
            </div>
          </div>
        </div>
      )}

      {cameraOpen && (
        <CameraBarcodeScannerModal
          onDetected={(code) => {
            void inspectAndAddByCode(code, true);
          }}
          onClose={() => setCameraOpen(false)}
        />
      )}

      {receipt && (
        <ThermalReceiptModal
          order={receipt.order}
          receiptFooter={receipt.footer}
          onClose={() => setReceipt(null)}
        />
      )}
    </div>
  );
}
