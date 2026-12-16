"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Check,
  Maximize2,
  Printer,
  RotateCcw,
  Search,
  Sparkles,
  X,
} from "lucide-react";
import {
  StickerLabel,
  type PrintableSticker,
} from "@/src/components/admin/StickerLabel";
import {
  DEFAULT_STICKER_CALIBRATION,
  printStickersInIframe,
  type PageSizeMode,
  type PrinterMode,
  type StickerPrintCalibration,
} from "@/src/lib/printStickers";
import { useAdminLang } from "@/src/components/admin/AdminLangProvider";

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

interface BackfillSummary {
  totalAvailableUnits: number;
  totalUnprintedUnits: number;
  variantsNeedingBackfill: number;
  unitsNeedingBackfill: number;
}

type UnitFilter = "unprinted" | "all";

const PRINTER_STORAGE_KEY = "dreevv_barcode_printer_mode_v2";
const CALIBRATION_STORAGE_KEY = "dreevv_barcode_print_calibration_v1";

function formatVariantLabel(v: {
  option1Value: string | null;
  option2Value: string | null;
}) {
  return [v.option1Value, v.option2Value].filter(Boolean).join(" / ") || "One Size";
}

function toPrintableSticker(
  product: BarcodeProduct,
  variant: BarcodeVariant,
  unit: SerialUnit
): PrintableSticker {
  return {
    unitId: unit.id,
    variantId: variant.id,
    productName: product.name,
    variantLabel: formatVariantLabel(variant),
    sizeLabel: variant.option2Value,
    serialNumber: unit.serialNumber,
    barcode: unit.barcode,
    printedAt: unit.printedAt,
    regularPrice: variant.regularPrice ?? product.regularPrice,
    salePrice: variant.salePrice ?? product.salePrice,
  };
}

export default function AdminBarcodesPage() {
  const { t } = useAdminLang();
  const [products, setProducts] = useState<BarcodeProduct[]>([]);
  const [summary, setSummary] = useState<BackfillSummary>({
    totalAvailableUnits: 0,
    totalUnprintedUnits: 0,
    variantsNeedingBackfill: 0,
    unitsNeedingBackfill: 0,
  });

  // Step 1 Printer Settings (Thermal Roll only, persisted in localStorage)
  const [printerMode, setPrinterMode] = useState<PrinterMode>("38x25");
  const [calibration, setCalibration] = useState<StickerPrintCalibration>(
    DEFAULT_STICKER_CALIBRATION
  );
  const [showPrice, setShowPrice] = useState(true);
  const [unitFilter, setUnitFilter] = useState<UnitFilter>("unprinted");
  const [reprintMode, setReprintMode] = useState(false);

  // Step 2 Selection & Preview
  const [search, setSearch] = useState("");
  const [selected, setSelected] = useState<PrintableSticker[]>([]);
  const [scanTestItem, setScanTestItem] = useState<PrintableSticker | null>(null);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [backfilling, setBackfilling] = useState(false);

  // Hydrate saved printer preference & alignment calibration from localStorage
  useEffect(() => {
    const id = window.setTimeout(() => {
      try {
        const savedMode = window.localStorage.getItem(PRINTER_STORAGE_KEY);
        if (
          savedMode === "38x25" ||
          savedMode === "40x30" ||
          savedMode === "50x30"
        ) {
          setPrinterMode(savedMode);
        }
        const savedCal = window.localStorage.getItem(CALIBRATION_STORAGE_KEY);
        if (savedCal) {
          const parsed = JSON.parse(savedCal) as Partial<StickerPrintCalibration>;
          setCalibration({
            offsetXmm:
              typeof parsed.offsetXmm === "number" ? parsed.offsetXmm : 0,
            offsetYmm:
              typeof parsed.offsetYmm === "number" ? parsed.offsetYmm : 0,
            rotate90: Boolean(parsed.rotate90),
            pageSizeMode:
              parsed.pageSizeMode === "exact" ? "exact" : "auto",
          });
        }
      } catch {
        // Ignore storage errors
      }
    }, 0);
    return () => window.clearTimeout(id);
  }, []);

  const updateCalibration = (patch: Partial<StickerPrintCalibration>) => {
    setCalibration((prev) => {
      const next = { ...prev, ...patch };
      try {
        window.localStorage.setItem(
          CALIBRATION_STORAGE_KEY,
          JSON.stringify(next)
        );
      } catch {
        // Ignore storage errors
      }
      return next;
    });
  };

  const handleChangePrinter = (mode: PrinterMode) => {
    setPrinterMode(mode);
    try {
      window.localStorage.setItem(PRINTER_STORAGE_KEY, mode);
    } catch {
      // Ignore storage errors
    }
  };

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
      const pidsParam = params.get("productIds");
      const targetIds = new Set<string>();
      if (pid) targetIds.add(pid);
      if (pidsParam) {
        for (const id of pidsParam.split(",")) {
          const clean = id.trim();
          if (clean) targetIds.add(clean);
        }
      }
      if (targetIds.size > 0) {
        const stickers: PrintableSticker[] = [];
        for (const match of loaded) {
          if (!targetIds.has(match.id)) continue;
          for (const v of match.variants) {
            const unprinted = v.units.filter((u) => !u.printedAt);
            const chosen = unprinted.length > 0 ? unprinted : v.units;
            for (const u of chosen) {
              stickers.push(toPrintableSticker(match, v, u));
            }
          }
        }
        if (stickers.length > 0) {
          setSelected(stickers);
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

  const handleCreateMissingBarcodes = async () => {
    setBackfilling(true);
    setStatusMsg(null);
    try {
      const res = await fetch("/api/admin/barcodes/backfill-units", {
        method: "POST",
      });
      const data = await res.json();
      if (res.ok) {
        setStatusMsg(data.message || "Missing barcodes created.");
        await loadUnits(false);
      } else {
        setStatusMsg(data.error || "Could not create missing barcodes.");
      }
    } finally {
      setBackfilling(false);
    }
  };

  const markUnitsAsPrinted = async (unitIds: string[]) => {
    if (unitIds.length === 0) return;
    try {
      const res = await fetch("/api/admin/barcodes/mark-printed", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ unitIds }),
      });
      if (res.ok) {
        const nowIso = new Date().toISOString();
        const idSet = new Set(unitIds);
        setSelected((prev) =>
          prev.map((item) =>
            idSet.has(item.unitId)
              ? { ...item, printedAt: item.printedAt ?? nowIso }
              : item
          )
        );
        await loadUnits(false);
      }
    } catch {
      // Non-blocking
    }
  };

  const handlePrint = () => {
    if (selected.length === 0) return;
    const unprintedIds = selected
      .filter((s) => !s.printedAt)
      .map((s) => s.unitId);

    printStickersInIframe({
      stickers: selected,
      printerMode,
      showPrice,
      calibration,
    });

    if (unprintedIds.length > 0) {
      void markUnitsAsPrinted(unprintedIds);
    }
  };

  const selectedIds = useMemo(
    () => new Set(selected.map((s) => s.unitId)),
    [selected]
  );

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
    return list;
  }, [products, search]);

  const toggleProductStickers = (product: BarcodeProduct) => {
    const eligible: PrintableSticker[] = [];
    for (const v of product.variants) {
      for (const u of v.units) {
        if (unitFilter === "unprinted" && u.printedAt) continue;
        if (unitFilter === "all" && u.printedAt && !reprintMode) continue;
        eligible.push(toPrintableSticker(product, v, u));
      }
    }
    if (eligible.length === 0) return;

    const allAlreadySelected = eligible.every((e) => selectedIds.has(e.unitId));
    if (allAlreadySelected) {
      const removeSet = new Set(eligible.map((e) => e.unitId));
      setSelected((prev) => prev.filter((item) => !removeSet.has(item.unitId)));
    } else {
      setSelected((prev) => {
        const existing = new Set(prev.map((p) => p.unitId));
        const additions = eligible.filter((e) => !existing.has(e.unitId));
        return [...prev, ...additions];
      });
    }
  };

  const toggleSingleUnit = (
    product: BarcodeProduct,
    variant: BarcodeVariant,
    unit: SerialUnit
  ) => {
    if (selectedIds.has(unit.id)) {
      setSelected((prev) => prev.filter((s) => s.unitId !== unit.id));
    } else {
      setSelected((prev) => [...prev, toPrintableSticker(product, variant, unit)]);
    }
  };

  const selectAllNew = () => {
    setSelected((prev) => {
      const existing = new Set(prev.map((s) => s.unitId));
      const additions: PrintableSticker[] = [];
      for (const p of products) {
        for (const v of p.variants) {
          for (const u of v.units) {
            if (u.printedAt || existing.has(u.id)) continue;
            existing.add(u.id);
            additions.push(toPrintableSticker(p, v, u));
          }
        }
      }
      return [...prev, ...additions];
    });
  };

  const previewSummaryText =
    selected.length === 0
      ? "Ready to Print: 0 Labels"
      : `Ready to Print: ${selected.length} Thermal Label${selected.length === 1 ? "" : "s"} (${printerMode === "38x25" ? "38×25mm" : "50×30mm"})`;

  return (
    <div className="w-full space-y-4">
      {/* Missing Barcodes Banner (shown only if old stock has no serials yet) */}
      {summary.unitsNeedingBackfill > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#E11D2E]/30 bg-[#FFF1F2] px-4 py-3">
          <div>
            <p className="font-sans text-xs font-bold text-[#111111]">
              {summary.unitsNeedingBackfill} old stock piece(s) don&apos;t have
              barcodes yet
            </p>
            <p className="font-sans text-[11px] text-[#6B7280]">
              Click once to create a unique barcode for every piece already in
              stock.
            </p>
          </div>
          <button
            type="button"
            disabled={backfilling}
            onClick={handleCreateMissingBarcodes}
            className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full bg-[#E11D2E] px-4 font-sans text-xs font-semibold text-white hover:bg-[#C81626] disabled:opacity-50"
          >
            <Sparkles className="h-3.5 w-3.5" />
            <span>
              {backfilling ? "Creating..." : "Create Missing Barcodes"}
            </span>
          </button>
        </div>
      )}

      {statusMsg && (
        <div className="flex items-center justify-between rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 font-sans text-xs font-medium text-emerald-800">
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

      {/* STEP 1: COMPACT TOP BAR — VISUAL PRINTER BUTTONS + SIMPLE TOGGLES */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#ECEEF2] bg-white px-4 py-3">
        {/* Step 1: Choose Printer */}
        <div className="flex flex-wrap items-center gap-2">
          <span className="mr-1 font-sans text-xs font-bold text-[#111111]">
            1. Printer:
          </span>

          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => handleChangePrinter("38x25")}
              className={`h-9 rounded-full px-3.5 font-sans text-xs font-semibold transition-colors ${
                printerMode === "38x25"
                  ? "bg-[#111111] text-white"
                  : "bg-[#F6F7F9] text-[#6B7280] hover:bg-[#ECEEF2] hover:text-[#111111]"
              }`}
            >
              38×25mm
            </button>

            <button
              type="button"
              onClick={() => handleChangePrinter("40x30")}
              className={`h-9 rounded-full px-3.5 font-sans text-xs font-semibold transition-colors ${
                printerMode === "40x30"
                  ? "bg-[#111111] text-white"
                  : "bg-[#F6F7F9] text-[#6B7280] hover:bg-[#ECEEF2] hover:text-[#111111]"
              }`}
            >
              40×30mm
            </button>

            <button
              type="button"
              onClick={() => handleChangePrinter("50x30")}
              className={`h-9 rounded-full px-3.5 font-sans text-xs font-semibold transition-colors ${
                printerMode === "50x30"
                  ? "bg-[#111111] text-white"
                  : "bg-[#F6F7F9] text-[#6B7280] hover:bg-[#ECEEF2] hover:text-[#111111]"
              }`}
            >
              50×30mm
            </button>
          </div>
        </div>

        {/* Simple Price & Show Toggles */}
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-1.5">
            <span className="font-sans text-xs font-semibold text-[#6B7280]">
              Price:
            </span>
            <div className="inline-flex h-8 rounded-full bg-[#F6F7F9] p-0.5">
              <button
                type="button"
                onClick={() => setShowPrice(true)}
                className={`rounded-full px-3 font-sans text-[11px] font-semibold ${
                  showPrice
                    ? "bg-[#111111] text-white"
                    : "text-[#6B7280] hover:text-[#111111]"
                }`}
              >
                {t("bcShowPrice")}
              </button>
              <button
                type="button"
                onClick={() => setShowPrice(false)}
                className={`rounded-full px-3 font-sans text-[11px] font-semibold ${
                  !showPrice
                    ? "bg-[#111111] text-white"
                    : "text-[#6B7280] hover:text-[#111111]"
                }`}
              >
                {t("bcHidePrice")}
              </button>
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            <span className="font-sans text-xs font-semibold text-[#6B7280]">
              Show:
            </span>
            <div className="inline-flex h-8 rounded-full bg-[#F6F7F9] p-0.5">
              <button
                type="button"
                onClick={() => {
                  setUnitFilter("unprinted");
                  setReprintMode(false);
                }}
                className={`rounded-full px-3 font-sans text-[11px] font-semibold ${
                  unitFilter === "unprinted"
                    ? "bg-[#111111] text-white"
                    : "text-[#6B7280] hover:text-[#111111]"
                }`}
              >
                {t("bcNotPrinted")}
              </button>
              <button
                type="button"
                onClick={() => setUnitFilter("all")}
                className={`rounded-full px-3 font-sans text-[11px] font-semibold ${
                  unitFilter === "all"
                    ? "bg-[#111111] text-white"
                    : "text-[#6B7280] hover:text-[#111111]"
                }`}
              >
                {t("bcAllStock")}
              </button>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2 border-t border-[#ECEEF2] pt-2.5 lg:w-full">
            <span className="font-sans text-[11px] font-bold text-[#111111]">
              Universal Align:
            </span>

            <div className="inline-flex h-8 rounded-full bg-[#F6F7F9] p-0.5">
              <button
                type="button"
                onClick={() =>
                  updateCalibration({ pageSizeMode: "auto" as PageSizeMode })
                }
                title="Uses your Windows thermal printer driver paper size — prevents Chrome 90° auto-rotation"
                className={`rounded-full px-2.5 font-sans text-[11px] font-semibold ${
                  calibration.pageSizeMode === "auto"
                    ? "bg-[#111111] text-white"
                    : "text-[#6B7280] hover:text-[#111111]"
                }`}
              >
                Auto Driver (Fix Rotate)
              </button>
              <button
                type="button"
                onClick={() =>
                  updateCalibration({ pageSizeMode: "exact" as PageSizeMode })
                }
                className={`rounded-full px-2.5 font-sans text-[11px] font-semibold ${
                  calibration.pageSizeMode === "exact"
                    ? "bg-[#111111] text-white"
                    : "text-[#6B7280] hover:text-[#111111]"
                }`}
              >
                Force Exact mm
              </button>
            </div>

            <button
              type="button"
              onClick={() =>
                updateCalibration({ rotate90: !calibration.rotate90 })
              }
              className={`h-8 rounded-full px-3 font-sans text-[11px] font-semibold transition-colors ${
                calibration.rotate90
                  ? "bg-[#E11D2E] text-white"
                  : "bg-[#F6F7F9] text-[#6B7280] hover:text-[#111111]"
              }`}
            >
              {calibration.rotate90 ? "Rotated 90°" : "Normal 0°"}
            </button>

            <label className="inline-flex items-center gap-1 rounded-full bg-[#F6F7F9] px-2.5 py-1 font-sans text-[11px] font-semibold text-[#6B7280]">
              <span>X</span>
              <input
                type="number"
                step={0.5}
                min={-5}
                max={5}
                value={calibration.offsetXmm}
                onChange={(e) =>
                  updateCalibration({
                    offsetXmm: Math.max(
                      -5,
                      Math.min(5, Number(e.target.value) || 0)
                    ),
                  })
                }
                className="w-12 bg-transparent text-center font-mono text-[11px] font-bold text-[#111111] focus:outline-none"
              />
              <span>mm</span>
            </label>

            <label className="inline-flex items-center gap-1 rounded-full bg-[#F6F7F9] px-2.5 py-1 font-sans text-[11px] font-semibold text-[#6B7280]">
              <span>Y</span>
              <input
                type="number"
                step={0.5}
                min={-5}
                max={5}
                value={calibration.offsetYmm}
                onChange={(e) =>
                  updateCalibration({
                    offsetYmm: Math.max(
                      -5,
                      Math.min(5, Number(e.target.value) || 0)
                    ),
                  })
                }
                className="w-12 bg-transparent text-center font-mono text-[11px] font-bold text-[#111111] focus:outline-none"
              />
              <span>mm</span>
            </label>

            {(calibration.offsetXmm !== 0 ||
              calibration.offsetYmm !== 0 ||
              calibration.rotate90 ||
              calibration.pageSizeMode !== "auto") && (
              <button
                type="button"
                onClick={() => updateCalibration(DEFAULT_STICKER_CALIBRATION)}
                className="h-8 rounded-full px-2.5 font-sans text-[11px] font-semibold text-[#E11D2E] hover:bg-[#FFF1F2]"
              >
                Reset
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Explicit Reprint Toggle only when viewing All Stock */}
      {unitFilter === "all" && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-[#ECEEF2] bg-white px-4 py-2">
          <div className="flex items-center gap-2 font-sans text-xs text-[#6B7280]">
            <RotateCcw className="h-3.5 w-3.5 text-[#E11D2E]" />
            <span>
              Already-printed tags are locked so you don&apos;t print duplicates
              by mistake.
            </span>
          </div>
          <label className="inline-flex cursor-pointer items-center gap-2 font-sans text-xs font-semibold text-[#111111]">
            <input
              type="checkbox"
              checked={reprintMode}
              onChange={(e) => setReprintMode(e.target.checked)}
              className="h-4 w-4 accent-[#E11D2E]"
            />
            <span>Allow Reprinting Damaged Tag</span>
          </label>
        </div>
      )}

      {/* MAIN FULL-WIDTH 2-COLUMN SPLIT (~46% Left Picker / ~54% Right Live Visual Preview) */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        {/* LEFT COLUMN (~46% / 5 cols) — Step 2: Pick Products to Print */}
        <section className="flex flex-col rounded-3xl border border-[#ECEEF2] bg-white p-4 lg:col-span-5">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="font-sans text-[14px] font-semibold text-[#111111]">
                {t("bcPickProducts")}
              </h2>
              <p className="font-sans text-[11px] text-[#6B7280]">
                {summary.totalUnprintedUnits} new unprinted ·{" "}
                {summary.totalAvailableUnits} total in stock
              </p>
            </div>
            <button
              type="button"
              onClick={selectAllNew}
              disabled={summary.totalUnprintedUnits === 0}
              className="h-8 rounded-full bg-[#111111] px-3.5 font-sans text-xs font-semibold text-white transition-colors hover:bg-[#E11D2E] disabled:opacity-35"
            >
              Select All New ({summary.totalUnprintedUnits})
            </button>
          </div>

          <div className="relative mb-3">
            <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#6B7280]" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search product name or barcode..."
              className="h-10 w-full rounded-full border border-[#ECEEF2] bg-[#F6F7F9] pr-4 pl-10 text-xs text-[#111111] focus:border-[#111111] focus:bg-white focus:outline-none"
            />
          </div>

          <div className="max-h-[calc(100vh-300px)] min-h-[380px] space-y-2.5 overflow-y-auto pr-1">
            {filteredProducts.length === 0 ? (
              <div className="flex h-48 flex-col items-center justify-center rounded-2xl border border-dashed border-[#ECEEF2] bg-[#F6F7F9]/60 p-6 text-center">
                <p className="font-sans text-xs font-semibold text-[#111111]">
                  No products found
                </p>
                <p className="mt-1 font-sans text-[11px] text-[#6B7280]">
                  Try a different search or switch Show to &ldquo;All Stock&rdquo;.
                </p>
              </div>
            ) : (
              filteredProducts.map((p) => {
                const eligibleUnits = p.variants.flatMap((v) =>
                  v.units.filter((u) => {
                    if (unitFilter === "unprinted") return !u.printedAt;
                    if (u.printedAt && !reprintMode) return false;
                    return true;
                  })
                );
                const allUnitsCount = p.variants.reduce(
                  (sum, v) => sum + v.units.length,
                  0
                );
                const allSelected =
                  eligibleUnits.length > 0 &&
                  eligibleUnits.every((u) => selectedIds.has(u.id));

                return (
                  <div
                    key={p.id}
                    className="space-y-2 rounded-2xl border border-[#ECEEF2] bg-[#F6F7F9]/60 p-3"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="min-w-0">
                        <p className="truncate font-sans text-xs font-bold text-[#111111]">
                          {p.name}
                        </p>
                        <p className="font-sans text-[11px] text-[#6B7280]">
                          {allUnitsCount} in stock · {eligibleUnits.length}{" "}
                          ready
                        </p>
                      </div>

                      <button
                        type="button"
                        disabled={eligibleUnits.length === 0}
                        onClick={() => toggleProductStickers(p)}
                        className={`inline-flex h-8 shrink-0 items-center gap-1 rounded-full px-3.5 font-sans text-xs font-semibold transition-colors disabled:opacity-35 ${
                          allSelected
                            ? "bg-emerald-600 text-white hover:bg-emerald-700"
                            : "bg-[#111111] text-white hover:bg-[#E11D2E]"
                        }`}
                      >
                        {allSelected ? (
                          <>
                            <Check className="h-3.5 w-3.5" strokeWidth={2.5} />
                            <span>Selected</span>
                          </>
                        ) : (
                          <span>+ Select ({eligibleUnits.length})</span>
                        )}
                      </button>
                    </div>

                    {/* Clickable Single-Piece Serial Pills */}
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
                            <p className="mb-1.5 font-sans text-[11px] font-semibold text-[#6B7280]">
                              {formatVariantLabel(v)}
                            </p>
                            <div className="flex flex-wrap gap-1.5">
                              {visibleUnits.map((u) => {
                                const isPicked = selectedIds.has(u.id);
                                const isPrinted = Boolean(u.printedAt);
                                const locked = isPrinted && !reprintMode;

                                return (
                                  <button
                                    key={u.id}
                                    type="button"
                                    disabled={locked && !isPicked}
                                    onClick={() => toggleSingleUnit(p, v, u)}
                                    title={
                                      locked
                                        ? "Already printed — turn on 'Allow Reprinting Damaged Tag' to reprint"
                                        : isPicked
                                          ? `Remove ${u.barcode}`
                                          : `Add ${u.barcode}`
                                    }
                                    className={`rounded-full border px-2.5 py-0.5 font-mono text-[10px] font-semibold transition-colors ${
                                      isPicked
                                        ? "border-[#E11D2E] bg-[#E11D2E] text-white"
                                        : isPrinted
                                          ? reprintMode
                                            ? "border-amber-300 bg-amber-50 text-amber-800 hover:border-[#E11D2E]"
                                            : "border-[#ECEEF2] bg-[#F6F7F9] text-[#6B7280] opacity-50"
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
              })
            )}
          </div>
        </section>

        {/* RIGHT COLUMN (~54% / 7 cols) — LIVE VISUAL PAPER PREVIEW */}
        <section className="flex flex-col rounded-3xl border border-[#ECEEF2] bg-[#F6F7F9] p-4 lg:col-span-7">
          {/* Preview Header & Primary Print Action */}
          <div className="flex flex-wrap items-center justify-between gap-3 pb-3">
            <div>
              <h2 className="font-sans text-sm font-bold text-[#111111]">
                {previewSummaryText}
              </h2>
              <p className="mt-0.5 font-sans text-[11px] text-[#6B7280]">
                Tip: In the Print popup → More settings, uncheck
                &ldquo;Headers and footers&rdquo; for clean stickers.
              </p>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={selected.length === 0}
                onClick={() => setSelected([])}
                className="h-10 rounded-full border border-[#ECEEF2] bg-white px-4 font-sans text-xs font-semibold text-[#6B7280] transition-colors hover:border-[#E11D2E] hover:text-[#E11D2E] disabled:opacity-40"
              >
                Clear
              </button>
              <button
                type="button"
                disabled={selected.length === 0}
                onClick={handlePrint}
                className="inline-flex h-10 items-center gap-2 rounded-full bg-[#E11D2E] px-5 font-sans text-xs font-bold text-white shadow-[0_10px_22px_-8px_rgba(225,29,46,0.7)] transition-colors hover:bg-[#C81626] disabled:opacity-40"
              >
                <Printer className="h-4 w-4" strokeWidth={2} />
                <span>
                  Print {selected.length}{" "}
                  {selected.length === 1 ? "Sticker" : "Stickers"}
                </span>
              </button>
            </div>
          </div>

          {/* Visual Paper Canvas */}
          <div className="max-h-[calc(100vh-260px)] min-h-[420px] flex-1 overflow-y-auto rounded-2xl border border-[#ECEEF2] bg-white p-4 shadow-2xs">
            {selected.length === 0 ? (
              <div className="flex h-full min-h-[360px] flex-col items-center justify-center rounded-2xl border border-dashed border-[#ECEEF2] bg-[#F6F7F9]/50 p-6 text-center">
                <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#FFF1F2] text-[#E11D2E]">
                  <Printer className="h-5 w-5" />
                </div>
                <p className="mt-3 font-sans text-sm font-bold text-[#111111]">
                  Live Print Preview
                </p>
                <p className="mt-1 max-w-xs font-sans text-xs text-[#6B7280]">
                  Click <strong>+ Select</strong> on any product on the left to
                  see your exact thermal roll labels here.
                </p>
              </div>
            ) : (
              /* THERMAL ROLL LIVE VISUAL PREVIEW (Stacked Exact Labels) */
              <div className="space-y-3">
                <div className="flex items-center justify-between border-b border-[#ECEEF2] pb-2 font-sans text-[11px] text-[#6B7280]">
                  <span>
                    Thermal Roll Preview (
                    {printerMode === "38x25"
                      ? "38×25mm"
                      : printerMode === "40x30"
                        ? "40×30mm"
                        : "50×30mm"}
                    )
                  </span>
                  <span className="font-mono font-semibold text-[#111111]">
                    {selected.length} exact label
                    {selected.length === 1 ? "" : "s"}
                  </span>
                </div>

                <div className="flex flex-col items-center gap-3 py-2">
                  {selected.map((sticker, idx) => (
                    <div
                      key={sticker.unitId}
                      className="flex w-full max-w-[320px] flex-col items-center gap-1.5 rounded-2xl bg-[#F6F7F9] p-3"
                    >
                      <div className="flex w-full items-center justify-between px-1">
                        <span className="font-mono text-[10px] font-bold text-[#6B7280]">
                          Label {idx + 1} of {selected.length}
                        </span>
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => setScanTestItem(sticker)}
                            className="inline-flex h-6 items-center gap-1 rounded-full bg-white px-2.5 font-sans text-[10px] font-semibold text-[#111111] shadow-2xs hover:bg-[#111111] hover:text-white"
                          >
                            <Maximize2 className="h-3 w-3" />
                            <span>Scan Test</span>
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              setSelected((prev) =>
                                prev.filter((s) => s.unitId !== sticker.unitId)
                              )
                            }
                            aria-label={`Remove ${sticker.barcode}`}
                            className="flex h-6 w-6 items-center justify-center rounded-full bg-[#FFF1F2] text-[#E11D2E] hover:bg-[#E11D2E] hover:text-white"
                          >
                            <X className="h-3 w-3" />
                          </button>
                        </div>
                      </div>

                      <StickerLabel
                        sticker={sticker}
                        showPrice={showPrice}
                        size="thermal"
                      />
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </section>
      </div>

      {/* CONSISTENT ENLARGED SCAN TEST MODAL (Exact Same Bordered Sticker Box) */}
      {scanTestItem && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Scan Test View"
          className="fixed inset-0 z-[70] flex items-center justify-center bg-black/75 p-4 backdrop-blur-xs"
          onClick={() => setScanTestItem(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md space-y-4 rounded-3xl border border-[#ECEEF2] bg-white p-6 shadow-2xl"
          >
            <div className="flex items-center justify-between">
              <span className="rounded-full bg-[#FFF1F2] px-3 py-0.5 font-sans text-xs font-bold text-[#E11D2E]">
                Scan Test View
              </span>
              <button
                type="button"
                onClick={() => setScanTestItem(null)}
                aria-label="Close scan test"
                className="flex h-8 w-8 items-center justify-center rounded-full bg-[#F6F7F9] text-[#6B7280] hover:bg-[#111111] hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <StickerLabel
              sticker={scanTestItem}
              showPrice={showPrice}
              size="large"
            />

            <p className="text-center font-sans text-xs text-[#6B7280]">
              Point your barcode scanner at this screen to test scanning serial{" "}
              <strong className="font-mono text-[#111111]">
                {scanTestItem.barcode}
              </strong>
              .
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
