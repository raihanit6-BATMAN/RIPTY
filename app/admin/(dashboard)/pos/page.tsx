"use client";

import { useCallback, useEffect, useRef, useState, type FormEvent } from "react";
import {
  Camera,
  Minus,
  Plus,
  Trash2,
  Volume2,
  VolumeX,
} from "lucide-react";
import { formatPrice } from "@/src/config/store";
import { CameraBarcodeScannerModal } from "@/src/components/admin/CameraBarcodeScannerModal";
import {
  ThermalReceiptModal,
  type ReceiptOrderData,
} from "@/src/components/admin/ThermalReceiptModal";

interface ScannedVariant {
  id: string;
  productId: string;
  productName: string;
  variantLabel: string;
  sku: string;
  barcode: string;
  stock: number;
  unitPrice: number;
  image?: string | null;
}

interface PosCartLine extends ScannedVariant {
  quantity: number;
}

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
  const scanInputRef = useRef<HTMLInputElement>(null);

  const [scanCode, setScanCode] = useState("");
  const [searchQ, setSearchQ] = useState("");
  const [searchResults, setSearchResults] = useState<ScannedVariant[]>([]);
  const [cart, setCart] = useState<PosCartLine[]>([]);
  const [muted, setMuted] = useState(false);
  const [cameraOpen, setCameraOpen] = useState(false);
  const [lastScanned, setLastScanned] = useState<ScannedVariant | null>(null);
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

  useEffect(() => {
    scanInputRef.current?.focus();
  }, []);

  // Live manual search
  useEffect(() => {
    const q = searchQ.trim();
    if (!q) {
      setSearchResults([]);
      return;
    }
    const timer = window.setTimeout(async () => {
      const res = await fetch(
        `/api/admin/pos/scan?q=${encodeURIComponent(q)}`
      );
      if (res.ok) {
        const data = await res.json();
        setSearchResults(data.variants ?? []);
      }
    }, 180);
    return () => window.clearTimeout(timer);
  }, [searchQ]);

  const addVariantToCart = useCallback(
    (v: ScannedVariant) => {
      setLastScanned(v);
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
          setFeedback({
            type: "ok",
            text: `Added +1 ${v.productName} (${v.variantLabel})`,
          });
          return prev.map((i) =>
            i.id === v.id ? { ...i, quantity: i.quantity + 1 } : i
          );
        }
        playTone("ok", muted);
        setFeedback({
          type: "ok",
          text: `Added ${v.productName} (${v.variantLabel})`,
        });
        return [...prev, { ...v, quantity: 1 }];
      });
    },
    [muted]
  );

  const lookupBarcode = useCallback(
    async (code: string) => {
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
      addVariantToCart(data.variant);
    },
    [addVariantToCart, muted]
  );

  const handleScanSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const code = scanCode;
    setScanCode("");
    await lookupBarcode(code);
    scanInputRef.current?.focus();
  };

  // Totals
  const subtotal = cart.reduce((s, i) => s + i.unitPrice * i.quantity, 0);
  const discNum = Number(discountValue) || 0;
  const discountAmount =
    discountType === "FLAT"
      ? Math.min(subtotal, discNum)
      : Math.round((subtotal * Math.min(100, discNum)) / 100);
  const afterDiscount = Math.max(0, subtotal - discountAmount);
  const vatAmount = Math.round((afterDiscount * (Number(vatPercent) || 0)) / 100);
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
    if (cart.length === 0) return;
    setCheckingOut(true);
    setFeedback(null);

    try {
      const res = await fetch("/api/admin/pos/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          items: cart.map((c) => ({ variantId: c.id, quantity: c.quantity })),
          customerName,
          customerPhone,
          discountType: discNum > 0 ? discountType : null,
          discountValue: discNum,
          vatPercent: Number(vatPercent) || 0,
          paymentMethod,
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
      setCustomerName("");
      setCustomerPhone("");
      setDiscountValue("0");
      setCashTendered("");
      setSplitCash("0");
      setSplitBkash("0");
      setSplitNagad("0");
      setSplitCard("0");
    } catch {
      setFeedback({ type: "err", text: "Network error during checkout" });
    } finally {
      setCheckingOut(false);
    }
  };

  return (
    <div className="mx-auto max-w-7xl space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="font-mono text-[10px] font-bold tracking-[0.18em] text-[#E11D2E] uppercase">
            SHOWROOM COUNTER
          </p>
          <h1 className="mt-1 font-display text-4xl leading-none font-black uppercase">
            POS TERMINAL
          </h1>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setCameraOpen(true)}
            className="inline-flex h-9 items-center gap-1.5 border border-[#0A0A0A] bg-white px-3 font-mono text-[11px] font-bold uppercase hover:bg-[#0A0A0A] hover:text-white"
          >
            <Camera className="h-3.5 w-3.5" strokeWidth={2} />
            <span>Camera Scan</span>
          </button>
          <button
            type="button"
            onClick={() => setMuted((m) => !m)}
            aria-label={muted ? "Unmute beep" : "Mute beep"}
            className="flex h-9 w-9 items-center justify-center border border-neutral-300 bg-white text-neutral-700 hover:border-[#0A0A0A]"
          >
            {muted ? (
              <VolumeX className="h-4 w-4" strokeWidth={2} />
            ) : (
              <Volume2 className="h-4 w-4" strokeWidth={2} />
            )}
          </button>
        </div>
      </div>

      {/* Scanner & Search Row */}
      <div className="grid grid-cols-1 gap-3 border border-neutral-200 bg-white p-4 md:grid-cols-2">
        <form onSubmit={handleScanSubmit} className="flex gap-2">
          <input
            ref={scanInputRef}
            type="text"
            value={scanCode}
            onChange={(e) => setScanCode(e.target.value)}
            placeholder="Scan Code-128 barcode or type SKU + Enter..."
            className="h-10 flex-1 border-2 border-[#0A0A0A] px-3 font-mono text-xs focus:border-[#E11D2E] focus:outline-none"
          />
          <button
            type="submit"
            className="h-10 bg-[#0A0A0A] px-4 font-mono text-xs font-bold text-white uppercase hover:bg-[#E11D2E]"
          >
            Scan
          </button>
        </form>

        <div className="relative">
          <input
            type="search"
            value={searchQ}
            onChange={(e) => setSearchQ(e.target.value)}
            placeholder="Manual search by product name or SKU..."
            className="h-10 w-full border border-neutral-300 px-3 text-xs focus:border-[#0A0A0A] focus:outline-none"
          />
          {searchResults.length > 0 && (
            <div className="absolute inset-x-0 top-full z-30 mt-1 max-h-60 overflow-y-auto border border-neutral-300 bg-white shadow-xl">
              {searchResults.map((v) => (
                <button
                  key={v.id}
                  type="button"
                  onClick={() => {
                    addVariantToCart(v);
                    setSearchQ("");
                    setSearchResults([]);
                  }}
                  className="flex w-full items-center justify-between gap-2.5 border-b border-neutral-100 px-3 py-2 text-left text-xs hover:bg-neutral-50"
                >
                  <div className="flex min-w-0 items-center gap-2.5">
                    <div className="h-10 w-10 shrink-0 overflow-hidden rounded-md border border-neutral-200 bg-neutral-100">
                      {v.image ? (
                        /* eslint-disable-next-line @next/next/no-img-element */
                        <img
                          src={v.image}
                          alt={v.productName}
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <div className="flex h-full w-full items-center justify-center font-mono text-[8px] text-neutral-400">
                          IMG
                        </div>
                      )}
                    </div>
                    <div className="min-w-0">
                      <p className="truncate font-semibold text-[#0A0A0A]">
                        {v.productName}{" "}
                        <span className="font-normal text-neutral-500">
                          ({v.variantLabel})
                        </span>
                      </p>
                      <p className="font-mono text-[10px] text-neutral-500">
                        {v.sku} · Stock: {v.stock}
                      </p>
                    </div>
                  </div>
                  <span className="shrink-0 font-mono font-bold">
                    {formatPrice(v.unitPrice)}
                  </span>
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      {feedback && (
        <div
          className={`border px-3.5 py-2 font-mono text-xs font-semibold ${
            feedback.type === "err"
              ? "border-[#E11D2E]/40 bg-[#FFF5F6] text-[#C8102E]"
              : "border-emerald-300 bg-emerald-50 text-emerald-800"
          }`}
        >
          {feedback.text}
        </div>
      )}

      {/* Anti-Fraud Visual Verification Card (Last Scanned Item) */}
      {lastScanned && (
        <div className="flex flex-wrap items-center justify-between gap-4 rounded-lg border-2 border-[#0A0A0A] bg-white p-3.5 shadow-xs">
          <div className="flex min-w-0 items-center gap-3.5">
            <div className="h-16 w-16 shrink-0 overflow-hidden rounded-md border border-neutral-200 bg-neutral-100">
              {lastScanned.image ? (
                /* eslint-disable-next-line @next/next/no-img-element */
                <img
                  src={lastScanned.image}
                  alt={lastScanned.productName}
                  className="h-full w-full object-cover object-center"
                />
              ) : (
                <div className="flex h-full w-full items-center justify-center font-mono text-[10px] text-neutral-400">
                  NO PHOTO
                </div>
              )}
            </div>
            <div className="min-w-0">
              <p className="font-mono text-[9px] font-bold tracking-[0.16em] text-[#E11D2E] uppercase">
                LAST SCANNED · VISUAL VERIFICATION
              </p>
              <p className="truncate font-display text-xl leading-tight font-black text-[#0A0A0A] uppercase">
                {lastScanned.productName}
              </p>
              <div className="mt-1 flex flex-wrap items-center gap-2 font-mono text-[11px]">
                <span className="rounded-xs bg-[#0A0A0A] px-2 py-0.5 font-bold text-white">
                  {lastScanned.variantLabel}
                </span>
                <span className="text-neutral-500">{lastScanned.barcode}</span>
              </div>
            </div>
          </div>

          <div className="text-right font-mono">
            <p className="text-lg font-black text-[#0A0A0A] tabular-nums">
              {formatPrice(lastScanned.unitPrice)}
            </p>
            <p
              className={`text-[11px] font-bold ${
                lastScanned.stock <= 3 ? "text-[#E11D2E]" : "text-emerald-700"
              }`}
            >
              Live Stock: {lastScanned.stock}
            </p>
          </div>
        </div>
      )}

      {/* Main Split: Cart (7 cols) | Checkout Panel (5 cols) */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <div className="border border-neutral-200 bg-white p-4 lg:col-span-7">
          <h2 className="mb-3 font-mono text-xs font-bold tracking-[0.14em] text-neutral-500 uppercase">
            POS Cart ({cart.reduce((s, i) => s + i.quantity, 0)} items)
          </h2>

          {cart.length === 0 ? (
            <p className="py-16 text-center font-sans text-sm text-neutral-400">
              Scan a barcode or search a product to start a sale.
            </p>
          ) : (
            <div className="divide-y divide-neutral-100">
              {cart.map((item) => (
                <div
                  key={item.id}
                  className="flex items-center justify-between gap-3 py-3 text-xs"
                >
                  <div className="flex min-w-0 flex-1 items-center gap-2.5">
                    <div className="h-10 w-10 shrink-0 overflow-hidden rounded-md border border-neutral-200 bg-neutral-100">
                      {item.image ? (
                        /* eslint-disable-next-line @next/next/no-img-element */
                        <img
                          src={item.image}
                          alt={item.productName}
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <div className="flex h-full w-full items-center justify-center font-mono text-[8px] text-neutral-400">
                          IMG
                        </div>
                      )}
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-semibold text-[#0A0A0A]">
                        {item.productName}
                      </p>
                      <p className="font-mono text-[10px] text-neutral-500">
                        {item.variantLabel} · {item.barcode} ·{" "}
                        {formatPrice(item.unitPrice)}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5">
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
                      className="flex h-7 w-7 items-center justify-center border border-neutral-300"
                    >
                      <Minus className="h-3 w-3" />
                    </button>
                    <span className="w-7 text-center font-mono font-bold tabular-nums">
                      {item.quantity}
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        item.quantity < item.stock
                          ? setCart((prev) =>
                              prev.map((c) =>
                                c.id === item.id
                                  ? { ...c, quantity: c.quantity + 1 }
                                  : c
                              )
                            )
                          : setFeedback({
                              type: "err",
                              text: `Only ${item.stock} in stock`,
                            })
                      }
                      className="flex h-7 w-7 items-center justify-center border border-neutral-300"
                    >
                      <Plus className="h-3 w-3" />
                    </button>
                  </div>

                  <span className="w-20 text-right font-mono font-bold tabular-nums">
                    {formatPrice(item.unitPrice * item.quantity)}
                  </span>

                  <button
                    type="button"
                    onClick={() =>
                      setCart((prev) => prev.filter((c) => c.id !== item.id))
                    }
                    className="text-neutral-400 hover:text-[#E11D2E]"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Checkout Panel */}
        <div className="space-y-4 border border-neutral-200 bg-white p-4 lg:col-span-5">
          <div className="grid grid-cols-2 gap-2.5">
            <input
              type="text"
              value={customerName}
              onChange={(e) => setCustomerName(e.target.value)}
              placeholder="Customer Name (Opt)"
              className="h-9 border border-neutral-300 px-2.5 text-xs"
            />
            <input
              type="tel"
              value={customerPhone}
              onChange={(e) => setCustomerPhone(e.target.value)}
              placeholder="Phone (Opt)"
              className="h-9 border border-neutral-300 px-2.5 font-mono text-xs"
            />
          </div>

          <div className="grid grid-cols-3 gap-2">
            <select
              value={discountType}
              onChange={(e) =>
                setDiscountType(e.target.value as "FLAT" | "PERCENT")
              }
              className="h-9 border border-neutral-300 bg-white px-2 font-mono text-xs"
            >
              <option value="FLAT">Disc (৳)</option>
              <option value="PERCENT">Disc (%)</option>
            </select>
            <input
              type="number"
              min={0}
              value={discountValue}
              onChange={(e) => setDiscountValue(e.target.value)}
              placeholder="Discount"
              className="h-9 border border-neutral-300 px-2 font-mono text-xs"
            />
            <input
              type="number"
              min={0}
              max={50}
              value={vatPercent}
              onChange={(e) => setVatPercent(e.target.value)}
              placeholder="VAT %"
              className="h-9 border border-neutral-300 px-2 font-mono text-xs"
            />
          </div>

          {/* Payment Method */}
          <div>
            <p className="mb-1.5 font-mono text-[10px] font-bold tracking-[0.12em] text-neutral-500 uppercase">
              Payment Method
            </p>
            <div className="grid grid-cols-5 gap-1">
              {(["CASH", "BKASH", "NAGAD", "CARD", "SPLIT"] as const).map(
                (m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => setPaymentMethod(m)}
                    className={`h-9 border font-mono text-[10px] font-bold uppercase ${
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
          </div>

          {paymentMethod === "CASH" && (
            <label className="block">
              <span className="mb-1 block font-mono text-[10px] font-bold text-neutral-500 uppercase">
                Cash Tendered (৳)
              </span>
              <input
                type="number"
                min={0}
                value={cashTendered}
                onChange={(e) => setCashTendered(e.target.value)}
                placeholder={String(grandTotal)}
                className="h-10 w-full border border-neutral-300 px-3 font-mono text-sm font-bold"
              />
            </label>
          )}

          {paymentMethod === "SPLIT" && (
            <div className="grid grid-cols-2 gap-2">
              <input
                type="number"
                min={0}
                value={splitCash}
                onChange={(e) => setSplitCash(e.target.value)}
                placeholder="Cash ৳"
                className="h-9 border border-neutral-300 px-2 font-mono text-xs"
              />
              <input
                type="number"
                min={0}
                value={splitBkash}
                onChange={(e) => setSplitBkash(e.target.value)}
                placeholder="bKash ৳"
                className="h-9 border border-neutral-300 px-2 font-mono text-xs"
              />
              <input
                type="number"
                min={0}
                value={splitNagad}
                onChange={(e) => setSplitNagad(e.target.value)}
                placeholder="Nagad ৳"
                className="h-9 border border-neutral-300 px-2 font-mono text-xs"
              />
              <input
                type="number"
                min={0}
                value={splitCard}
                onChange={(e) => setSplitCard(e.target.value)}
                placeholder="Card ৳"
                className="h-9 border border-neutral-300 px-2 font-mono text-xs"
              />
            </div>
          )}

          {/* Summary */}
          <div className="space-y-1 border-t border-neutral-200 pt-3 font-mono text-xs">
            <div className="flex justify-between">
              <span className="text-neutral-500">Subtotal</span>
              <span>{formatPrice(subtotal)}</span>
            </div>
            {discountAmount > 0 && (
              <div className="flex justify-between text-[#E11D2E]">
                <span>Discount</span>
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
            disabled={cart.length === 0 || checkingOut}
            onClick={handleCheckout}
            className="h-12 w-full bg-[#E11D2E] font-mono text-xs font-bold tracking-[0.16em] text-white uppercase transition-colors hover:bg-[#0A0A0A] disabled:opacity-40"
          >
            {checkingOut
              ? "Processing..."
              : `Complete Sale · ${formatPrice(grandTotal)}`}
          </button>
        </div>
      </div>

      {cameraOpen && (
        <CameraBarcodeScannerModal
          onDetected={(code) => {
            void lookupBarcode(code);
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
