"use client";

import { useCallback, useEffect, useMemo, useState, type FormEvent } from "react";
import Link from "next/link";
import {
  Barcode,
  Camera,
  Check,
  Copy,
  Minus,
  Plus,
  Search,
  Smartphone,
  Trash2,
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

  // Checkout state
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
    void loadCatalog();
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
    // Try exact barcode/SKU lookup first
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
          customerName,
          customerPhone,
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
      setPaymentRef("");
      setCashTendered("");
      setSplitCash("0");
      setSplitBkash("0");
      setSplitNagad("0");
      setSplitCard("0");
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

  return (
    <div className="mx-auto max-w-[1600px] space-y-4 pb-20 lg:pb-6">
      {/* Always-On Hands-Free Global USB/Bluetooth HID Barcode Listener */}
      <GlobalScannerListener
        onScan={(code) => {
          void inspectAndAddByCode(code, true);
        }}
      />

      {/* Top Counter Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2.5">
            <h1 className="font-display text-3xl leading-none font-black uppercase">
              POS COUNTER
            </h1>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-2.5 py-0.5 font-mono text-[10px] font-bold text-emerald-700 uppercase">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
              Scanner Ready
            </span>
            {pairCode && (
              <span className="inline-flex items-center gap-1 rounded-full bg-[#FFF0F2] px-2.5 py-0.5 font-mono text-[10px] font-bold text-[#E11D2E] uppercase">
                Phone Paired: {pairCode}
              </span>
            )}
          </div>
          <p className="mt-1 font-sans text-xs text-neutral-500">
            Scan any barcode hands-free, use phone camera sync, or tap products
            to bill.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setCameraOpen(true)}
            className="inline-flex h-9 items-center gap-1.5 rounded-md border border-[#0A0A0A] bg-white px-3 font-mono text-[11px] font-bold uppercase hover:bg-[#0A0A0A] hover:text-white"
          >
            <Camera className="h-3.5 w-3.5" />
            <span>Camera Scan</span>
          </button>
          <button
            type="button"
            onClick={openPairModal}
            className="inline-flex h-9 items-center gap-1.5 rounded-md border border-neutral-300 bg-white px-3 font-mono text-[11px] font-bold uppercase hover:border-[#E11D2E] hover:text-[#E11D2E]"
          >
            <Smartphone className="h-3.5 w-3.5" />
            <span>{pairCode ? `Phone (${pairCode})` : "Pair Phone Scanner"}</span>
          </button>
          <button
            type="button"
            onClick={() => setMuted((m) => !m)}
            aria-label={muted ? "Unmute beep" : "Mute beep"}
            className="flex h-9 w-9 items-center justify-center rounded-md border border-neutral-300 bg-white text-neutral-700 hover:border-[#0A0A0A]"
          >
            {muted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
          </button>
        </div>
      </div>

      {/* Mobile Tab Switcher (< lg) */}
      <div className="grid grid-cols-2 gap-1 rounded-lg border border-neutral-200 bg-white p-1 lg:hidden">
        <button
          type="button"
          onClick={() => setMobileTab("catalog")}
          className={`h-9 rounded-md font-mono text-xs font-bold uppercase ${
            mobileTab === "catalog"
              ? "bg-[#0A0A0A] text-white"
              : "text-neutral-600"
          }`}
        >
          Catalog &amp; Scan
        </button>
        <button
          type="button"
          onClick={() => setMobileTab("bill")}
          className={`h-9 rounded-md font-mono text-xs font-bold uppercase ${
            mobileTab === "bill"
              ? "bg-[#E11D2E] text-white"
              : "text-neutral-600"
          }`}
        >
          Live Bill ({totalItemCount})
        </button>
      </div>

      {feedback && (
        <div
          className={`rounded-md border px-3.5 py-2 font-mono text-xs font-semibold ${
            feedback.type === "err"
              ? "border-[#E11D2E]/40 bg-[#FFF5F6] text-[#C8102E]"
              : "border-emerald-300 bg-emerald-50 text-emerald-800"
          }`}
        >
          {feedback.text}
        </div>
      )}

      {/* 2-COLUMN RETAIL COUNTER SPLIT (62% Left / 38% Right) */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12 lg:items-start">
        {/* LEFT AREA (~62% / 7 cols): Search + Non-Blocking Slide-In Scanned Popup + Clickable Product Grid */}
        <div
          className={`space-y-4 lg:col-span-7 ${
            mobileTab === "bill" ? "hidden lg:block" : "block"
          }`}
        >
          {/* Search + Category Pills */}
          <div className="space-y-3 rounded-lg border border-neutral-200 bg-white p-3.5 shadow-2xs">
            <form onSubmit={handleSearchEnter} className="relative flex gap-2">
              <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-neutral-400" />
              <input
                type="search"
                value={searchQ}
                onChange={(e) => setSearchQ(e.target.value)}
                placeholder="Search product, SKU, or type barcode + Enter..."
                className="h-10 flex-1 rounded-md border border-neutral-300 pr-3 pl-9 text-xs focus:border-[#0A0A0A] focus:outline-none"
              />
              <button
                type="submit"
                className="h-10 rounded-md bg-[#0A0A0A] px-4 font-mono text-xs font-bold text-white uppercase hover:bg-[#E11D2E]"
              >
                Add
              </button>
            </form>

            <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
              <button
                type="button"
                onClick={() => setActiveCategory("All")}
                className={`shrink-0 rounded-full px-3 py-1 font-mono text-[10px] font-bold uppercase ${
                  activeCategory === "All"
                    ? "bg-[#0A0A0A] text-white"
                    : "bg-neutral-100 text-neutral-600 hover:bg-neutral-200"
                }`}
              >
                All
              </button>
              {categories.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => setActiveCategory(c.name)}
                  className={`shrink-0 rounded-full px-3 py-1 font-mono text-[10px] font-bold uppercase ${
                    activeCategory === c.name
                      ? "bg-[#0A0A0A] text-white"
                      : "bg-neutral-100 text-neutral-600 hover:bg-neutral-200"
                  }`}
                >
                  {c.name}
                </button>
              ))}
            </div>
          </div>

          {/* NON-BLOCKING SLIDE-IN SCANNED PRODUCT POPUP (Never blocks continuous scans!) */}
          {inspected && (
            <div className="space-y-4 rounded-lg border-2 border-[#0A0A0A] bg-white p-4 shadow-md">
              <div className="flex items-start justify-between gap-3">
                <div className="flex min-w-0 items-center gap-3.5">
                  <div className="h-20 w-20 shrink-0 overflow-hidden rounded-md border border-neutral-200 bg-neutral-100">
                    {inspected.variant.image ? (
                      /* eslint-disable-next-line @next/next/no-img-element */
                      <img
                        src={inspected.variant.image}
                        alt={inspected.variant.productName}
                        className="h-full w-full object-cover object-center"
                      />
                    ) : (
                      <div className="flex h-full w-full items-center justify-center font-mono text-[9px] text-neutral-400">
                        NO PHOTO
                      </div>
                    )}
                  </div>
                  <div className="min-w-0">
                    <p className="font-mono text-[9px] font-bold tracking-[0.16em] text-[#E11D2E] uppercase">
                      ANTI-FRAUD VISUAL CHECK · ACTIVE ITEM
                    </p>
                    <h2 className="truncate font-display text-2xl leading-tight font-black text-[#0A0A0A] uppercase">
                      {inspected.variant.productName}
                    </h2>
                    <div className="mt-1 flex flex-wrap items-center gap-2 font-mono text-[11px]">
                      <span className="rounded-xs bg-[#0A0A0A] px-2 py-0.5 font-bold text-white">
                        {inspected.variant.variantLabel}
                      </span>
                      <span className="font-bold text-[#0A0A0A]">
                        {formatPrice(inspected.variant.unitPrice)}
                      </span>
                      <span
                        className={
                          inspected.variant.stock <= 3
                            ? "font-bold text-[#E11D2E]"
                            : "text-emerald-700"
                        }
                      >
                        Stock: {inspected.variant.stock}
                      </span>
                    </div>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => setInspected(null)}
                  aria-label="Dismiss inspection panel"
                  className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-neutral-400 hover:bg-neutral-100 hover:text-[#0A0A0A]"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              {/* Quick Controls (+1/-1, Per-Item Discount, Print Sticker) */}
              <div className="flex flex-wrap items-center justify-between gap-2 border-y border-neutral-100 py-2.5">
                <div className="flex items-center gap-2">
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
                    className="flex h-8 w-8 items-center justify-center rounded-md border border-neutral-300 hover:border-[#0A0A0A]"
                  >
                    <Minus className="h-3.5 w-3.5" />
                  </button>
                  <span className="min-w-8 text-center font-mono text-xs font-bold">
                    {inspectedCartLine?.quantity ?? 0}
                  </span>
                  <button
                    type="button"
                    onClick={() => addVariantToCart(inspected.variant)}
                    className="flex h-8 w-8 items-center justify-center rounded-md border border-neutral-300 hover:border-[#0A0A0A]"
                  >
                    <Plus className="h-3.5 w-3.5" />
                  </button>
                </div>

                {inspectedCartLine && (
                  <label className="flex items-center gap-1.5 font-mono text-[10px] text-neutral-600 uppercase">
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
                      className="h-8 w-20 rounded-md border border-neutral-300 px-2 font-mono text-xs font-bold text-[#0A0A0A]"
                    />
                  </label>
                )}

                <Link
                  href={`/admin/barcodes?productId=${inspected.variant.productId}`}
                  className="inline-flex h-8 items-center gap-1 rounded-md border border-neutral-300 px-2.5 font-mono text-[10px] font-bold uppercase hover:border-[#0A0A0A]"
                >
                  <Barcode className="h-3.5 w-3.5" />
                  <span>Print Sticker</span>
                </Link>
              </div>

              {/* Sibling Variants (Other Sizes & Colors — 1-Click Add/Swap) */}
              {inspected.siblings.length > 1 && (
                <div>
                  <p className="mb-1.5 font-mono text-[10px] font-bold tracking-[0.12em] text-neutral-500 uppercase">
                    Other Sizes &amp; Colors (1-Click Add)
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
                          className={`rounded-md border px-2.5 py-1 font-mono text-[10px] font-bold transition-colors disabled:opacity-40 ${
                            isCur
                              ? "border-[#E11D2E] bg-[#E11D2E] text-white"
                              : "border-neutral-300 bg-neutral-50 text-[#0A0A0A] hover:border-[#0A0A0A]"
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
                  <p className="mb-2 font-mono text-[10px] font-bold tracking-[0.12em] text-neutral-500 uppercase">
                    Related Upsell Items (+ Add)
                  </p>
                  <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                    {inspected.related.map((rel) => (
                      <button
                        key={rel.id}
                        type="button"
                        onClick={() => addVariantToCart(rel)}
                        className="flex items-center gap-2 rounded-md border border-neutral-200 bg-neutral-50 p-1.5 text-left transition-colors hover:border-[#0A0A0A]"
                      >
                        <div className="h-9 w-9 shrink-0 overflow-hidden rounded-xs bg-white">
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
                          <p className="truncate font-sans text-[11px] font-semibold">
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

          {/* Fast Clickable Catalog Grid */}
          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 xl:grid-cols-4">
            {filteredCatalog.slice(0, 32).map((v) => (
              <button
                key={v.id}
                type="button"
                disabled={v.stock <= 0}
                onClick={() => {
                  void inspectAndAddByCode(v.barcode, true);
                }}
                className="group flex flex-col overflow-hidden rounded-lg border border-neutral-200 bg-white text-left transition-all hover:border-[#0A0A0A] active:scale-[0.98] disabled:opacity-45"
              >
                <div className="relative aspect-square w-full overflow-hidden bg-neutral-100">
                  {v.image ? (
                    /* eslint-disable-next-line @next/next/no-img-element */
                    <img
                      src={v.image}
                      alt={v.productName}
                      loading="lazy"
                      className="h-full w-full object-cover object-center transition-transform duration-300 group-hover:scale-[1.04]"
                    />
                  ) : (
                    <div className="flex h-full w-full items-center justify-center font-mono text-[10px] text-neutral-400">
                      NO PHOTO
                    </div>
                  )}
                  <span
                    className={`absolute top-1.5 right-1.5 rounded-full px-1.5 py-0.5 font-mono text-[9px] font-bold ${
                      v.stock <= 0
                        ? "bg-neutral-800 text-white"
                        : v.stock <= 3
                          ? "bg-[#E11D2E] text-white"
                          : "bg-white/90 text-[#0A0A0A]"
                    }`}
                  >
                    {v.stock}
                  </span>
                </div>
                <div className="p-2.5">
                  <p className="line-clamp-1 font-sans text-xs font-semibold text-[#0A0A0A]">
                    {v.productName}
                  </p>
                  <p className="truncate font-mono text-[10px] text-neutral-500">
                    {v.variantLabel}
                  </p>
                  <p className="mt-1 font-mono text-xs font-bold text-[#0A0A0A] tabular-nums">
                    {formatPrice(v.unitPrice)}
                  </p>
                </div>
              </button>
            ))}
          </div>
        </div>

        {/* RIGHT AREA (~38% / 5 cols): Always-Visible Live Bill & Checkout */}
        <div
          className={`space-y-4 rounded-lg border border-neutral-200 bg-white p-4 shadow-2xs lg:sticky lg:top-4 lg:col-span-5 ${
            mobileTab === "catalog" ? "hidden lg:block" : "block"
          }`}
        >
          <div className="flex items-center justify-between border-b border-neutral-200 pb-2.5">
            <h2 className="font-mono text-xs font-bold tracking-[0.14em] uppercase">
              LIVE BILL ({totalItemCount} {totalItemCount === 1 ? "ITEM" : "ITEMS"})
            </h2>
            {cart.length > 0 && (
              <button
                type="button"
                onClick={() => setCart([])}
                className="font-mono text-[10px] font-bold text-neutral-400 uppercase hover:text-[#E11D2E]"
              >
                Clear Bill
              </button>
            )}
          </div>

          {/* Cart Items */}
          {cart.length === 0 ? (
            <p className="py-10 text-center font-sans text-xs text-neutral-400">
              Scan a barcode or tap any product on the left to start billing.
            </p>
          ) : (
            <div className="max-h-64 divide-y divide-neutral-100 overflow-y-auto pr-1">
              {cart.map((item) => {
                const netUnit = Math.max(0, item.unitPrice - item.itemDiscount);
                const isFlashed = flashedVariantId === item.id;
                return (
                  <div
                    key={item.id}
                    onClick={() => {
                      void inspectAndAddByCode(item.barcode, false);
                    }}
                    className={`flex cursor-pointer items-center justify-between gap-2.5 rounded-md px-1.5 py-2.5 text-xs transition-colors duration-300 ${
                      isFlashed ? "bg-emerald-50" : "hover:bg-neutral-50"
                    }`}
                  >
                    <div className="flex min-w-0 flex-1 items-center gap-2.5">
                      <div className="h-10 w-10 shrink-0 overflow-hidden rounded-md border border-neutral-200 bg-neutral-100">
                        {item.image && (
                          /* eslint-disable-next-line @next/next/no-img-element */
                          <img
                            src={item.image}
                            alt=""
                            className="h-full w-full object-cover"
                          />
                        )}
                      </div>
                      <div className="min-w-0">
                        <p className="truncate font-semibold text-[#0A0A0A]">
                          {item.productName}
                        </p>
                        <p className="font-mono text-[10px] text-neutral-500">
                          {item.variantLabel} · {formatPrice(netUnit)}
                          {item.itemDiscount > 0 && (
                            <span className="ml-1 text-[#E11D2E]">
                              (-{formatPrice(item.itemDiscount)})
                            </span>
                          )}
                        </p>
                      </div>
                    </div>

                    <div
                      className="flex items-center gap-1"
                      onClick={(e) => e.stopPropagation()}
                    >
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
                        className="flex h-6 w-6 items-center justify-center rounded-xs border border-neutral-300"
                      >
                        <Minus className="h-3 w-3" />
                      </button>
                      <span className="w-6 text-center font-mono font-bold">
                        {item.quantity}
                      </span>
                      <button
                        type="button"
                        onClick={() => addVariantToCart(item)}
                        className="flex h-6 w-6 items-center justify-center rounded-xs border border-neutral-300"
                      >
                        <Plus className="h-3 w-3" />
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setCart((prev) =>
                            prev.filter((c) => c.id !== item.id)
                          )
                        }
                        className="ml-1 text-neutral-400 hover:text-[#E11D2E]"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {/* Customer + Bill Discount + VAT */}
          <div className="space-y-2 border-t border-neutral-200 pt-3">
            <div className="grid grid-cols-2 gap-2">
              <input
                type="text"
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
                placeholder="Customer Name (Opt)"
                className="h-8 rounded-md border border-neutral-300 px-2.5 text-xs"
              />
              <input
                type="tel"
                value={customerPhone}
                onChange={(e) => setCustomerPhone(e.target.value)}
                placeholder="Phone (Opt)"
                className="h-8 rounded-md border border-neutral-300 px-2.5 font-mono text-xs"
              />
            </div>

            <div className="grid grid-cols-3 gap-2">
              <select
                value={discountType}
                onChange={(e) =>
                  setDiscountType(e.target.value as "FLAT" | "PERCENT")
                }
                className="h-8 rounded-md border border-neutral-300 bg-white px-2 font-mono text-[11px]"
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
                className="h-8 rounded-md border border-neutral-300 px-2 font-mono text-xs"
              />
              <input
                type="number"
                min={0}
                max={50}
                value={vatPercent}
                onChange={(e) => setVatPercent(e.target.value)}
                placeholder="VAT %"
                className="h-8 rounded-md border border-neutral-300 px-2 font-mono text-xs"
              />
            </div>
          </div>

          {/* Payment Methods */}
          <div className="space-y-2.5 border-t border-neutral-200 pt-3">
            <div className="grid grid-cols-5 gap-1">
              {(["CASH", "BKASH", "NAGAD", "CARD", "SPLIT"] as const).map(
                (m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => setPaymentMethod(m)}
                    className={`h-8 rounded-md border font-mono text-[10px] font-bold uppercase ${
                      paymentMethod === m
                        ? "border-[#0A0A0A] bg-[#0A0A0A] text-white"
                        : "border-neutral-300 bg-white text-[#0A0A0A]"
                    }`}
                  >
                    {m}
                  </button>
                )
              )}
            </div>

            {paymentMethod === "CASH" && (
              <div className="space-y-2">
                <input
                  type="number"
                  min={0}
                  value={cashTendered}
                  onChange={(e) => setCashTendered(e.target.value)}
                  placeholder={`Cash Tendered (Exact: ${grandTotal})`}
                  className="h-9 w-full rounded-md border border-neutral-300 px-3 font-mono text-sm font-bold"
                />
                <div className="grid grid-cols-4 gap-1">
                  <button
                    type="button"
                    onClick={() => setCashTendered(String(grandTotal))}
                    className="h-7 rounded-xs border border-neutral-300 bg-neutral-50 font-mono text-[10px] font-bold hover:border-[#0A0A0A]"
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
                      className="h-7 rounded-xs border border-neutral-300 bg-neutral-50 font-mono text-[10px] font-bold hover:border-[#0A0A0A]"
                    >
                      +৳{amt}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {(paymentMethod === "BKASH" || paymentMethod === "NAGAD") && (
              <div className="space-y-1.5 rounded-md bg-neutral-50 p-2.5">
                <p className="font-mono text-[10px] font-bold text-neutral-600 uppercase">
                  {paymentMethod} Number:{" "}
                  <span className="text-[#0A0A0A]">
                    {(paymentMethod === "BKASH" ? bkashNumber : nagadNumber) ||
                      "Set in Admin → Settings"}
                  </span>
                </p>
                <input
                  type="text"
                  value={paymentRef}
                  onChange={(e) => setPaymentRef(e.target.value)}
                  placeholder="Optional TrxID / Last 4 Digits"
                  className="h-8 w-full rounded-md border border-neutral-300 bg-white px-2.5 font-mono text-xs"
                />
              </div>
            )}

            {paymentMethod === "CARD" && (
              <input
                type="text"
                value={paymentRef}
                onChange={(e) => setPaymentRef(e.target.value)}
                placeholder="Optional Card Last 4 / Bank Slip No"
                className="h-8 w-full rounded-md border border-neutral-300 px-2.5 font-mono text-xs"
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
                  className="h-8 rounded-md border border-neutral-300 px-2 font-mono text-xs"
                />
                <input
                  type="number"
                  min={0}
                  value={splitBkash}
                  onChange={(e) => setSplitBkash(e.target.value)}
                  placeholder="bKash ৳"
                  className="h-8 rounded-md border border-neutral-300 px-2 font-mono text-xs"
                />
                <input
                  type="number"
                  min={0}
                  value={splitNagad}
                  onChange={(e) => setSplitNagad(e.target.value)}
                  placeholder="Nagad ৳"
                  className="h-8 rounded-md border border-neutral-300 px-2 font-mono text-xs"
                />
                <input
                  type="number"
                  min={0}
                  value={splitCard}
                  onChange={(e) => setSplitCard(e.target.value)}
                  placeholder="Card ৳"
                  className="h-8 rounded-md border border-neutral-300 px-2 font-mono text-xs"
                />
              </div>
            )}
          </div>

          {/* Totals & Complete Sale */}
          <div className="space-y-1 border-t border-neutral-200 pt-3 font-mono text-xs">
            <div className="flex justify-between">
              <span className="text-neutral-500">Subtotal</span>
              <span>{formatPrice(subtotal)}</span>
            </div>
            {discountAmount > 0 && (
              <div className="flex justify-between text-[#E11D2E]">
                <span>Bill Discount</span>
                <span>-{formatPrice(discountAmount)}</span>
              </div>
            )}
            {vatAmount > 0 && (
              <div className="flex justify-between">
                <span className="text-neutral-500">VAT</span>
                <span>{formatPrice(vatAmount)}</span>
              </div>
            )}
            <div className="flex justify-between pt-1 text-base font-black text-[#0A0A0A]">
              <span>GRAND TOTAL</span>
              <span>{formatPrice(grandTotal)}</span>
            </div>
            {paymentMethod === "CASH" && (Number(cashTendered) || 0) > 0 && (
              <div className="flex justify-between font-bold text-emerald-700">
                <span>Change Return</span>
                <span>{formatPrice(changeReturn)}</span>
              </div>
            )}
          </div>

          <button
            type="button"
            disabled={checkingOut}
            onClick={handleCheckout}
            className="h-12 w-full rounded-md bg-[#E11D2E] font-mono text-xs font-bold tracking-[0.16em] text-white uppercase transition-colors hover:bg-[#0A0A0A] disabled:opacity-50"
          >
            {checkingOut
              ? "Processing..."
              : `COMPLETE SALE · ${formatPrice(grandTotal)}`}
          </button>
        </div>
      </div>

      {/* Mobile Persistent Bottom Bar (< lg) */}
      <div className="fixed inset-x-0 bottom-0 z-40 flex items-center justify-between border-t border-neutral-200 bg-white/95 px-4 py-3 shadow-lg backdrop-blur-md lg:hidden">
        <div className="font-mono text-xs">
          <span className="text-neutral-500">{totalItemCount} items · </span>
          <strong className="text-sm text-[#0A0A0A]">
            {formatPrice(grandTotal)}
          </strong>
        </div>
        <button
          type="button"
          onClick={() => setMobileTab("bill")}
          className="rounded-md bg-[#E11D2E] px-4 py-2 font-mono text-xs font-bold text-white uppercase"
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
            className="w-full max-w-md rounded-lg bg-white p-6 text-center shadow-2xl"
          >
            <p className="font-mono text-[10px] font-bold tracking-[0.18em] text-[#E11D2E] uppercase">
              WIRELESS PHONE-TO-PC SYNC
            </p>
            <h2 className="mt-1 font-display text-3xl font-black uppercase">
              PAIRING CODE
            </h2>
            <p className="mt-3 rounded-lg bg-neutral-100 py-4 font-mono text-4xl font-black tracking-[0.28em] text-[#0A0A0A]">
              {pairCode}
            </p>
            <p className="mt-3 font-sans text-xs text-neutral-600">
              Open this link on your phone while logged into DREEVV Admin. Every
              barcode you scan on your phone will instantly add to this laptop
              bill!
            </p>
            <div className="mt-4 flex items-center gap-2 rounded-md border border-neutral-200 bg-neutral-50 p-2">
              <span className="min-w-0 flex-1 truncate font-mono text-[11px] text-neutral-700">
                {pairUrl}
              </span>
              <button
                type="button"
                onClick={() => {
                  void navigator.clipboard?.writeText(pairUrl);
                  setCopiedPairUrl(true);
                  window.setTimeout(() => setCopiedPairUrl(false), 1500);
                }}
                className="inline-flex h-8 shrink-0 items-center gap-1 rounded-md bg-[#0A0A0A] px-2.5 font-mono text-[10px] font-bold text-white uppercase"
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
                className="rounded-md border border-neutral-300 px-4 py-2 font-mono text-xs font-bold text-neutral-600 uppercase"
              >
                Unpair
              </button>
              <button
                type="button"
                onClick={() => setPairModalOpen(false)}
                className="rounded-md bg-[#0A0A0A] px-5 py-2 font-mono text-xs font-bold text-white uppercase"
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
