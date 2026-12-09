"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  CheckCircle2,
  Maximize2,
  Printer,
  RotateCcw,
  Sparkles,
  Trash2,
  X,
} from "lucide-react";
import { formatPrice } from "@/src/config/store";
import { BarcodeSvg } from "@/src/components/admin/BarcodeSvg";

interface SerialUnit {
  id: string;
  serialNumber: number;
  barcode: string;
  printedAt: string | null;
  createdAt: string;
}

interface BarcodeVariant {
  id: string;
  option1Value: string | null;
  option2Value: string | null;
  sku: string;
  barcode: string;
  barcodePrefix: string | null;
  nextSerial: number;
  regularPrice: number | null;
  salePrice: number | null;
  stock: number;
  units: SerialUnit[];
}

interface BarcodeProduct {
  id: string;
  name: string;
  regularPrice: number;
  salePrice: number | null;
  variants: BarcodeVariant[];
}

interface StickerUnitItem {
  unitId: string;
  variantId: string;
  productName: string;
  variantLabel: string;
  serialNumber: number;
  barcode: string;
  printedAt: string | null;
  regularPrice: number;
  salePrice: number | null;
}

interface BackfillSummary {
  totalAvailableUnits: number;
  totalUnprintedUnits: number;
  variantsNeedingBackfill: number;
  unitsNeedingBackfill: number;
}

type LabelFormat = "38x25" | "50x30" | "a4";
type PriceMode = "mrp" | "sale" | "hide";
type UnitFilter = "unprinted" | "all";

function formatVariantLabel(v: {
  option1Value: string | null;
  option2Value: string | null;
}) {
  return [v.option1Value, v.option2Value].filter(Boolean).join(" / ") || "Default";
}

export default function AdminBarcodesPage() {
  const [products, setProducts] = useState<BarcodeProduct[]>([]);
  const [summary, setSummary] = useState<BackfillSummary>({
    totalAvailableUnits: 0,
    totalUnprintedUnits: 0,
    variantsNeedingBackfill: 0,
    unitsNeedingBackfill: 0,
  });
  const [search, setSearch] = useState("");
  const [unitFilter, setUnitFilter] = useState<UnitFilter>("unprinted");
  const [reprintMode, setReprintMode] = useState(false);
  const [queue, setQueue] = useState<StickerUnitItem[]>([]);
  const [labelFormat, setLabelFormat] = useState<LabelFormat>("50x30");
  const [priceMode, setPriceMode] = useState<PriceMode>("mrp");
  const [scanTestItem, setScanTestItem] = useState<StickerUnitItem | null>(null);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [backfilling, setBackfilling] = useState(false);
  const [markingPrinted, setMarkingPrinted] = useState(false);

  const loadUnits = useCallback(async (preloadFromUrl = false) => {
    const res = await fetch("/api/admin/barcodes/units");
    if (!res.ok) return;
    const data = await res.json();
    const loaded: BarcodeProduct[] = data.products ?? [];
    setProducts(loaded);
    if (data.summary) setSummary(data.summary);

    if (preloadFromUrl) {
      const params = new URLSearchParams(window.location.search);
      const pid = params.get("productId");
      if (pid) {
        const match = loaded.find((p) => p.id === pid);
        if (match) {
          const stickers: StickerUnitItem[] = [];
          for (const v of match.variants) {
            const label = formatVariantLabel(v);
            const unprinted = v.units.filter((u) => !u.printedAt);
            const chosen = unprinted.length > 0 ? unprinted : v.units;
            for (const u of chosen) {
              stickers.push({
                unitId: u.id,
                variantId: v.id,
                productName: match.name,
                variantLabel: label,
                serialNumber: u.serialNumber,
                barcode: u.barcode,
                printedAt: u.printedAt,
                regularPrice: v.regularPrice ?? match.regularPrice,
                salePrice: v.salePrice ?? match.salePrice,
              });
            }
          }
          setQueue(stickers);
        }
      }
    }
  }, []);

  useEffect(() => {
    const id = window.setTimeout(() => {
      void loadUnits(true);
    }, 0);
    return () => window.clearTimeout(id);
  }, [loadUnits]);

  const handleBackfill = async () => {
    setBackfilling(true);
    setStatusMsg(null);
    try {
      const res = await fetch("/api/admin/barcodes/backfill-units", {
        method: "POST",
      });
      const data = await res.json();
      if (res.ok) {
        setStatusMsg(data.message || "Serialized barcodes generated.");
        await loadUnits(false);
      } else {
        setStatusMsg(data.error || "Failed to generate serial barcodes.");
      }
    } finally {
      setBackfilling(false);
    }
  };

  const markUnitsAsPrinted = async (unitIds: string[]) => {
    if (unitIds.length === 0) return;
    setMarkingPrinted(true);
    try {
      const res = await fetch("/api/admin/barcodes/mark-printed", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ unitIds }),
      });
      if (res.ok) {
        const nowIso = new Date().toISOString();
        const idSet = new Set(unitIds);
        setQueue((prev) =>
          prev.map((item) =>
            idSet.has(item.unitId)
              ? { ...item, printedAt: item.printedAt ?? nowIso }
              : item
          )
        );
        setStatusMsg(`Marked ${unitIds.length} unique sticker(s) as printed.`);
        await loadUnits(false);
      }
    } finally {
      setMarkingPrinted(false);
    }
  };

  const handlePrint = () => {
    if (queue.length === 0) return;
    const unprintedIds = queue
      .filter((item) => !item.printedAt)
      .map((item) => item.unitId);

    window.print();

    if (unprintedIds.length > 0) {
      void markUnitsAsPrinted(unprintedIds);
    }
  };

  const filteredProducts = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = !q
      ? products
      : products.filter(
          (p) =>
            p.name.toLowerCase().includes(q) ||
            p.variants.some(
              (v) =>
                v.sku.toLowerCase().includes(q) ||
                (v.barcodePrefix ?? "").includes(q) ||
                v.units.some((u) => u.barcode.toLowerCase().includes(q))
            )
        );
    return list.slice(0, 20);
  }, [products, search]);

  const queueUnitsFromProduct = (
    product: BarcodeProduct,
    includePrinted: boolean
  ) => {
    setQueue((prev) => {
      const existingIds = new Set(prev.map((q) => q.unitId));
      const additions: StickerUnitItem[] = [];
      for (const v of product.variants) {
        const label = formatVariantLabel(v);
        for (const u of v.units) {
          if (!includePrinted && u.printedAt) continue;
          if (existingIds.has(u.id)) continue;
          existingIds.add(u.id);
          additions.push({
            unitId: u.id,
            variantId: v.id,
            productName: product.name,
            variantLabel: label,
            serialNumber: u.serialNumber,
            barcode: u.barcode,
            printedAt: u.printedAt,
            regularPrice: v.regularPrice ?? product.regularPrice,
            salePrice: v.salePrice ?? product.salePrice,
          });
        }
      }
      return [...prev, ...additions];
    });
  };

  const queueSingleUnit = (
    product: BarcodeProduct,
    variant: BarcodeVariant,
    unit: SerialUnit
  ) => {
    setQueue((prev) => {
      if (prev.some((item) => item.unitId === unit.id)) return prev;
      return [
        ...prev,
        {
          unitId: unit.id,
          variantId: variant.id,
          productName: product.name,
          variantLabel: formatVariantLabel(variant),
          serialNumber: unit.serialNumber,
          barcode: unit.barcode,
          printedAt: unit.printedAt,
          regularPrice: variant.regularPrice ?? product.regularPrice,
          salePrice: variant.salePrice ?? product.salePrice,
        },
      ];
    });
  };

  const queueAllUnprinted = () => {
    const existingIds = new Set(queue.map((q) => q.unitId));
    const additions: StickerUnitItem[] = [];
    for (const p of products) {
      for (const v of p.variants) {
        const label = formatVariantLabel(v);
        for (const u of v.units) {
          if (u.printedAt || existingIds.has(u.id)) continue;
          existingIds.add(u.id);
          additions.push({
            unitId: u.id,
            variantId: v.id,
            productName: p.name,
            variantLabel: label,
            serialNumber: u.serialNumber,
            barcode: u.barcode,
            printedAt: u.printedAt,
            regularPrice: v.regularPrice ?? p.regularPrice,
            salePrice: v.salePrice ?? p.salePrice,
          });
        }
      }
    }
    setQueue((prev) => [...prev, ...additions]);
  };

  const pageCss =
    labelFormat === "38x25"
      ? "@page { size: 38mm 25mm; margin: 0; }"
      : labelFormat === "50x30"
        ? "@page { size: 50mm 30mm; margin: 0; }"
        : "@page { size: A4; margin: 8mm; }";

  const stickerClass =
    labelFormat === "38x25"
      ? "w-[38mm] min-h-[25mm] p-[1.5mm]"
      : labelFormat === "50x30"
        ? "w-[50mm] min-h-[30mm] p-[2mm]"
        : "w-[52mm] min-h-[32mm] p-[2mm]";

  return (
    <div className="mx-auto max-w-6xl space-y-5">
      <style>{`
        @media print {
          body * { visibility: hidden !important; }
          #dreevv-barcode-sheet, #dreevv-barcode-sheet * { visibility: visible !important; }
          #dreevv-barcode-sheet {
            position: fixed !important;
            left: 0 !important;
            top: 0 !important;
            width: 100% !important;
            background: #FFFFFF !important;
            padding: 0 !important;
            margin: 0 !important;
          }
          .dreevv-sticker-card {
            break-inside: avoid;
            page-break-inside: avoid;
            border: ${labelFormat === "a4" ? "1px dashed #ccc" : "none"} !important;
          }
          ${pageCss}
        }
      `}</style>

      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4 print:hidden">
        <div>
          <span className="inline-block rounded-full bg-[#FFF1F2] px-3 py-0.5 font-mono text-[10px] font-bold tracking-[0.14em] text-[#E11D2E] uppercase">
            Per-Unit Unique Serialized Code-128C
          </span>
          <h2 className="mt-1 font-sans text-xl font-bold text-[#111111]">
            Barcode Sticker Printer
          </h2>
          <p className="mt-0.5 font-sans text-xs text-[#6B7280]">
            {summary.totalAvailableUnits} available units ·{" "}
            <strong className="text-[#111111]">
              {summary.totalUnprintedUnits} unprinted
            </strong>{" "}
            — every sticker prints a globally unique serial number.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {queue.some((q) => !q.printedAt) && (
            <button
              type="button"
              disabled={markingPrinted}
              onClick={() =>
                void markUnitsAsPrinted(
                  queue.filter((q) => !q.printedAt).map((q) => q.unitId)
                )
              }
              className="inline-flex h-10 items-center gap-1.5 rounded-full border border-[#ECEEF2] bg-white px-4 font-sans text-xs font-semibold text-[#111111] hover:border-[#111111] disabled:opacity-50"
            >
              <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
              <span>Mark Printed</span>
            </button>
          )}

          <button
            type="button"
            disabled={queue.length === 0}
            onClick={handlePrint}
            className="inline-flex h-10 items-center gap-2 rounded-full bg-[#E11D2E] px-5 font-sans text-xs font-semibold text-white transition-colors hover:bg-[#C81626] disabled:opacity-40"
          >
            <Printer className="h-4 w-4" strokeWidth={2} />
            <span>Print Stickers ({queue.length})</span>
          </button>
        </div>
      </div>

      {/* Auto-Backfill Banner whenever existing stock lacks ProductUnit rows */}
      {summary.unitsNeedingBackfill > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#E11D2E]/30 bg-[#FFF1F2] p-4 print:hidden">
          <div className="space-y-0.5">
            <p className="font-sans text-xs font-bold text-[#111111]">
              {summary.unitsNeedingBackfill} existing in-stock piece(s) across{" "}
              {summary.variantsNeedingBackfill} variant(s) need unique serial
              barcodes
            </p>
            <p className="font-sans text-[11px] text-[#6B7280]">
              Run 1-click serial backfill so every physical unit has its own
              sequential Code-128C barcode before printing or scanning.
            </p>
          </div>
          <button
            type="button"
            disabled={backfilling}
            onClick={handleBackfill}
            className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full bg-[#E11D2E] px-4 font-sans text-xs font-semibold text-white hover:bg-[#C81626] disabled:opacity-50"
          >
            <Sparkles className="h-3.5 w-3.5" />
            <span>
              {backfilling
                ? "Generating Serials..."
                : "Generate Unique Serials Now"}
            </span>
          </button>
        </div>
      )}

      {statusMsg && (
        <div className="flex items-center justify-between rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 font-sans text-xs font-medium text-emerald-800 print:hidden">
          <span>{statusMsg}</span>
          <button
            type="button"
            onClick={() => setStatusMsg(null)}
            className="ml-2 opacity-60 hover:opacity-100"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      {/* Label & Duplicate-Prevention Controls */}
      <div className="grid grid-cols-1 gap-4 rounded-2xl border border-[#ECEEF2] bg-white p-4 md:grid-cols-4 print:hidden">
        <div>
          <p className="mb-1.5 font-sans text-xs font-semibold text-[#6B7280]">
            Label Size
          </p>
          <select
            value={labelFormat}
            onChange={(e) => setLabelFormat(e.target.value as LabelFormat)}
            className="h-10 w-full rounded-full border border-[#ECEEF2] bg-[#F6F7F9] px-4 font-sans text-xs font-medium"
          >
            <option value="38x25">38mm × 25mm (Thermal Roll)</option>
            <option value="50x30">50mm × 30mm (Thermal Roll)</option>
            <option value="a4">A4 Multi-Label Sheet</option>
          </select>
        </div>

        <div>
          <p className="mb-1.5 font-sans text-xs font-semibold text-[#6B7280]">
            Price Display
          </p>
          <select
            value={priceMode}
            onChange={(e) => setPriceMode(e.target.value as PriceMode)}
            className="h-10 w-full rounded-full border border-[#ECEEF2] bg-[#F6F7F9] px-4 font-sans text-xs font-medium"
          >
            <option value="mrp">Show MRP (MRP: ৳ X)</option>
            <option value="sale">Show Sale Price (Strike MRP + Sale)</option>
            <option value="hide">Hide Price (Gift Tag)</option>
          </select>
        </div>

        <div>
          <p className="mb-1.5 font-sans text-xs font-semibold text-[#6B7280]">
            Duplicate Guard Filter
          </p>
          <div className="grid h-10 grid-cols-2 rounded-full bg-[#F6F7F9] p-1">
            <button
              type="button"
              onClick={() => {
                setUnitFilter("unprinted");
                setReprintMode(false);
              }}
              className={`rounded-full font-sans text-[11px] font-semibold transition-colors ${
                unitFilter === "unprinted"
                  ? "bg-[#111111] text-white"
                  : "text-[#6B7280]"
              }`}
            >
              Unprinted Only
            </button>
            <button
              type="button"
              onClick={() => setUnitFilter("all")}
              className={`rounded-full font-sans text-[11px] font-semibold transition-colors ${
                unitFilter === "all"
                  ? "bg-[#111111] text-white"
                  : "text-[#6B7280]"
              }`}
            >
              All Available
            </button>
          </div>
        </div>

        <div className="flex items-end gap-2">
          <button
            type="button"
            onClick={queueAllUnprinted}
            disabled={summary.totalUnprintedUnits === 0}
            className="h-10 flex-1 rounded-full bg-[#111111] px-3.5 font-sans text-xs font-semibold text-white transition-colors hover:bg-[#E11D2E] disabled:opacity-40"
          >
            + Queue All Unprinted
          </button>
          <button
            type="button"
            onClick={() => setQueue([])}
            disabled={queue.length === 0}
            className="h-10 rounded-full border border-[#ECEEF2] bg-[#F6F7F9] px-3.5 font-sans text-xs font-semibold text-[#6B7280] hover:border-[#E11D2E] hover:text-[#E11D2E] disabled:opacity-40"
          >
            Clear
          </button>
        </div>
      </div>

      {/* Explicit Reprint Toggle when viewing All Available */}
      {unitFilter === "all" && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-[#ECEEF2] bg-white px-4 py-2.5 print:hidden">
          <div className="flex items-center gap-2 font-sans text-xs text-[#6B7280]">
            <RotateCcw className="h-3.5 w-3.5 text-[#E11D2E]" />
            <span>
              Already-printed serials are locked against accidental duplicate
              printing. Enable reprint only if a physical sticker was damaged.
            </span>
          </div>
          <label className="inline-flex cursor-pointer items-center gap-2 font-sans text-xs font-semibold text-[#111111]">
            <input
              type="checkbox"
              checked={reprintMode}
              onChange={(e) => setReprintMode(e.target.checked)}
              className="h-4 w-4 accent-[#E11D2E]"
            />
            <span>Reprint Damaged Sticker Mode</span>
          </label>
        </div>
      )}

      {/* Product Serial Picker + Unique Unit Print Queue */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12 print:hidden">
        {/* Left: Products & Their Unique Serial Units */}
        <div className="rounded-2xl border border-[#ECEEF2] bg-white p-4 lg:col-span-6">
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search product, SKU, prefix, or serial barcode..."
            className="mb-3 h-10 w-full rounded-full border border-[#ECEEF2] bg-[#F6F7F9] px-4 text-xs focus:border-[#111111] focus:bg-white focus:outline-none"
          />

          <div className="max-h-[420px] space-y-2.5 overflow-y-auto pr-1">
            {filteredProducts.map((p) => {
              const allUnits = p.variants.flatMap((v) => v.units);
              const unprintedCount = allUnits.filter((u) => !u.printedAt).length;

              return (
                <div
                  key={p.id}
                  className="space-y-2 rounded-2xl border border-[#ECEEF2] bg-[#F6F7F9]/50 p-3"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <p className="truncate font-sans text-xs font-bold text-[#111111]">
                        {p.name}
                      </p>
                      <p className="font-mono text-[10px] text-[#6B7280]">
                        {allUnits.length} available · {unprintedCount} unprinted
                      </p>
                    </div>
                    <button
                      type="button"
                      disabled={unprintedCount === 0}
                      onClick={() => queueUnitsFromProduct(p, false)}
                      className="shrink-0 rounded-full bg-[#111111] px-3 py-1 font-sans text-[11px] font-semibold text-white hover:bg-[#E11D2E] disabled:opacity-35"
                    >
                      + Queue Unprinted ({unprintedCount})
                    </button>
                  </div>

                  {/* Per-Variant Serial Chips */}
                  <div className="space-y-1.5">
                    {p.variants.map((v) => {
                      const visibleUnits =
                        unitFilter === "unprinted"
                          ? v.units.filter((u) => !u.printedAt)
                          : v.units;

                      if (visibleUnits.length === 0) return null;

                      return (
                        <div
                          key={v.id}
                          className="rounded-xl border border-[#ECEEF2] bg-white p-2"
                        >
                          <div className="mb-1.5 flex items-center justify-between text-[11px]">
                            <span className="font-semibold text-[#111111]">
                              {formatVariantLabel(v)}
                            </span>
                            <span className="font-mono text-[10px] text-[#6B7280]">
                              Prefix: {v.barcodePrefix ?? "Pending"}
                            </span>
                          </div>
                          <div className="flex flex-wrap gap-1.5">
                            {visibleUnits.map((u) => {
                              const alreadyQueued = queue.some(
                                (item) => item.unitId === u.id
                              );
                              const isPrinted = Boolean(u.printedAt);
                              const locked = isPrinted && !reprintMode;

                              return (
                                <button
                                  key={u.id}
                                  type="button"
                                  disabled={alreadyQueued || locked}
                                  onClick={() => queueSingleUnit(p, v, u)}
                                  title={
                                    locked
                                      ? "Already printed — enable Reprint Damaged Sticker Mode to reprint"
                                      : `Add unique serial ${u.barcode}`
                                  }
                                  className={`rounded-full border px-2.5 py-0.5 font-mono text-[10px] font-semibold transition-colors ${
                                    alreadyQueued
                                      ? "border-[#E11D2E] bg-[#E11D2E] text-white"
                                      : isPrinted
                                        ? reprintMode
                                          ? "border-amber-300 bg-amber-50 text-amber-800 hover:border-[#E11D2E]"
                                          : "border-[#ECEEF2] bg-[#F6F7F9] text-[#6B7280] opacity-55"
                                        : "border-[#ECEEF2] bg-[#F6F7F9] text-[#111111] hover:border-[#111111] hover:bg-white"
                                  }`}
                                >
                                  {u.barcode}
                                  {isPrinted ? " ✓" : ""}
                                </button>
                              );
                            })}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Right: Unique Sticker Queue (1 row = 1 unique serial) */}
        <div className="rounded-2xl border border-[#ECEEF2] bg-white p-4 lg:col-span-6">
          <div className="mb-3 flex items-center justify-between">
            <p className="font-sans text-xs font-bold text-[#111111]">
              Print Queue — {queue.length} Unique Serial Sticker
              {queue.length === 1 ? "" : "s"}
            </p>
            <span className="rounded-full bg-[#FFF1F2] px-2.5 py-0.5 font-mono text-[10px] font-bold text-[#E11D2E]">
              Zero Duplicates Guaranteed
            </span>
          </div>

          {queue.length === 0 ? (
            <div className="flex h-64 flex-col items-center justify-center rounded-2xl border border-dashed border-[#ECEEF2] bg-[#F6F7F9]/60 p-6 text-center">
              <p className="font-sans text-xs font-semibold text-[#111111]">
                No serial stickers queued yet
              </p>
              <p className="mt-1 max-w-xs font-sans text-[11px] text-[#6B7280]">
                Click &ldquo;+ Queue Unprinted&rdquo; on any product or tap
                individual serial numbers on the left.
              </p>
            </div>
          ) : (
            <div className="max-h-[420px] space-y-2 overflow-y-auto pr-1">
              {queue.map((item) => (
                <div
                  key={item.unitId}
                  className="flex items-center justify-between gap-2 rounded-xl border border-[#ECEEF2] bg-[#F6F7F9]/50 p-2.5 text-xs"
                >
                  <div className="min-w-0">
                    <p className="truncate font-semibold text-[#111111]">
                      {item.productName}{" "}
                      <span className="font-normal text-[#6B7280]">
                        ({item.variantLabel})
                      </span>
                    </p>
                    <div className="mt-0.5 flex items-center gap-2 font-mono text-[10px]">
                      <span className="font-bold text-[#111111]">
                        {item.barcode}
                      </span>
                      <span
                        className={`rounded-full px-2 py-0.5 font-sans text-[9px] font-semibold ${
                          item.printedAt
                            ? "bg-amber-50 text-amber-700"
                            : "bg-emerald-50 text-emerald-700"
                        }`}
                      >
                        {item.printedAt ? "Reprint" : "Unprinted"}
                      </span>
                    </div>
                  </div>

                  <div className="flex shrink-0 items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => setScanTestItem(item)}
                      title="Open Large Scan Test View"
                      className="flex h-8 w-8 items-center justify-center rounded-full border border-[#ECEEF2] bg-white text-[#6B7280] hover:border-[#111111] hover:text-[#111111]"
                    >
                      <Maximize2 className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setQueue((prev) =>
                          prev.filter((q) => q.unitId !== item.unitId)
                        )
                      }
                      aria-label={`Remove serial ${item.barcode}`}
                      className="flex h-8 w-8 items-center justify-center rounded-full bg-[#FFF1F2] text-[#E11D2E] hover:bg-[#E11D2E] hover:text-white"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Live Printable Sticker Sheet (1 Sticker = 1 Unique ProductUnit Serial) */}
      <div className="rounded-2xl border border-[#ECEEF2] bg-white p-5 print:border-0 print:p-0">
        <div className="mb-3 flex items-center justify-between print:hidden">
          <p className="font-sans text-xs font-bold text-[#111111]">
            Sticker Sheet Preview ({queue.length} Unique Serial Labels)
          </p>
          <span className="font-mono text-[10px] text-[#6B7280]">
            Code-128C · Pure #FFFFFF / #000000
          </span>
        </div>

        <div
          id="dreevv-barcode-sheet"
          className={
            labelFormat === "a4"
              ? "flex flex-wrap gap-2 bg-white"
              : "flex flex-wrap gap-2 bg-white print:block"
          }
        >
          {queue.map((sticker) => (
            <div
              key={sticker.unitId}
              className={`dreevv-sticker-card flex flex-col items-center justify-between overflow-hidden rounded-lg border border-neutral-300 bg-white text-center text-black print:rounded-none ${stickerClass}`}
            >
              <div className="w-full">
                <p className="font-brand text-[9px] leading-none font-extrabold tracking-tight uppercase">
                  DREEVV
                </p>
                <p className="mt-0.5 truncate font-sans text-[8px] leading-tight font-bold">
                  {sticker.productName}
                </p>
                <p className="truncate font-mono text-[7px] leading-tight text-neutral-700">
                  {sticker.variantLabel}
                </p>
              </div>

              <div className="my-0.5 w-full bg-white px-0.5">
                <BarcodeSvg
                  value={sticker.barcode}
                  width={labelFormat === "38x25" ? 1.8 : 2}
                  height={labelFormat === "38x25" ? 36 : 46}
                  margin={12}
                  displayValue
                  fontSize={10}
                />
              </div>

              {priceMode !== "hide" && (
                <div className="font-mono text-[9px] leading-none font-black">
                  {priceMode === "sale" &&
                  sticker.salePrice &&
                  sticker.salePrice < sticker.regularPrice ? (
                    <span className="flex items-center justify-center gap-1">
                      <span className="font-normal text-neutral-500 line-through">
                        {formatPrice(sticker.regularPrice)}
                      </span>
                      <span>{formatPrice(sticker.salePrice)}</span>
                    </span>
                  ) : (
                    <span>MRP: {formatPrice(sticker.regularPrice)}</span>
                  )}
                </div>
              )}
            </div>
          ))}
        </div>
      </div>

      {/* Scan Test View Modal (Enlarged High-Contrast White Card for Screen Testing) */}
      {scanTestItem && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-[60] flex items-center justify-center bg-black/75 p-4 backdrop-blur-xs print:hidden"
          onClick={() => setScanTestItem(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md rounded-3xl border border-[#ECEEF2] bg-white p-6 text-center shadow-2xl"
          >
            <div className="mb-3 flex items-center justify-between">
              <span className="rounded-full bg-[#FFF1F2] px-3 py-0.5 font-mono text-[10px] font-bold text-[#E11D2E] uppercase">
                Scan Test View (Unique Serial)
              </span>
              <button
                type="button"
                onClick={() => setScanTestItem(null)}
                className="flex h-8 w-8 items-center justify-center rounded-full bg-[#F6F7F9] text-[#6B7280] hover:bg-[#111111] hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <p className="font-sans text-base font-bold text-[#111111]">
              {scanTestItem.productName}
            </p>
            <p className="font-mono text-xs text-[#6B7280]">
              {scanTestItem.variantLabel} · Serial #{scanTestItem.serialNumber}
            </p>

            <div className="my-5 rounded-2xl border border-[#ECEEF2] bg-white p-4">
              <BarcodeSvg
                value={scanTestItem.barcode}
                width={2.6}
                height={80}
                margin={16}
                displayValue
                fontSize={16}
              />
            </div>

            <p className="font-mono text-sm font-bold text-[#111111]">
              MRP: {formatPrice(scanTestItem.regularPrice)}
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
