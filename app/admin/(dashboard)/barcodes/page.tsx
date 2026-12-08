"use client";

import { useEffect, useMemo, useState } from "react";
import { Printer, Trash2 } from "lucide-react";
import { formatPrice } from "@/src/config/store";
import { BarcodeSvg } from "@/src/components/admin/BarcodeSvg";

interface BarcodeProduct {
  id: string;
  name: string;
  regularPrice: number;
  salePrice: number | null;
  variants: {
    id: string;
    option1Value: string | null;
    option2Value: string | null;
    sku: string;
    barcode: string;
    regularPrice: number | null;
    salePrice: number | null;
    stock: number;
  }[];
}

interface QueueItem {
  variantId: string;
  productName: string;
  variantLabel: string;
  barcode: string;
  regularPrice: number;
  salePrice: number | null;
  stock: number;
  qty: number;
}

type LabelFormat = "38x25" | "50x30" | "a4";
type PriceMode = "mrp" | "sale" | "hide";

export default function AdminBarcodesPage() {
  const [products, setProducts] = useState<BarcodeProduct[]>([]);
  const [search, setSearch] = useState("");
  const [queue, setQueue] = useState<QueueItem[]>([]);
  const [labelFormat, setLabelFormat] = useState<LabelFormat>("50x30");
  const [priceMode, setPriceMode] = useState<PriceMode>("mrp");

  useEffect(() => {
    void (async () => {
      const res = await fetch("/api/admin/products");
      if (!res.ok) return;
      const data = await res.json();
      const loaded: BarcodeProduct[] = data.products ?? [];
      setProducts(loaded);

      // Preload if `?productId=...` is in URL
      const params = new URLSearchParams(window.location.search);
      const pid = params.get("productId");
      if (pid) {
        const match = loaded.find((p) => p.id === pid);
        if (match) {
          setQueue(
            match.variants.map((v) => ({
              variantId: v.id,
              productName: match.name,
              variantLabel:
                [v.option1Value, v.option2Value].filter(Boolean).join(" / ") ||
                "Default",
              barcode: v.barcode,
              regularPrice: v.regularPrice ?? match.regularPrice,
              salePrice: v.salePrice ?? match.salePrice,
              stock: v.stock,
              qty: Math.max(1, v.stock),
            }))
          );
        }
      }
    })();
  }, []);

  const filteredProducts = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return products.slice(0, 12);
    return products
      .filter(
        (p) =>
          p.name.toLowerCase().includes(q) ||
          p.variants.some(
            (v) =>
              v.sku.toLowerCase().includes(q) ||
              v.barcode.toLowerCase().includes(q)
          )
      )
      .slice(0, 15);
  }, [products, search]);

  const addProductToQueue = (product: BarcodeProduct) => {
    setQueue((prev) => {
      const next = [...prev];
      for (const v of product.variants) {
        if (next.some((item) => item.variantId === v.id)) continue;
        next.push({
          variantId: v.id,
          productName: product.name,
          variantLabel:
            [v.option1Value, v.option2Value].filter(Boolean).join(" / ") ||
            "Default",
          barcode: v.barcode,
          regularPrice: v.regularPrice ?? product.regularPrice,
          salePrice: v.salePrice ?? product.salePrice,
          stock: v.stock,
          qty: 1,
        });
      }
      return next;
    });
  };

  const fillFromStock = () => {
    setQueue((prev) =>
      prev.map((item) => ({ ...item, qty: Math.max(1, item.stock) }))
    );
  };

  const expandedStickers = useMemo(() => {
    const list: (QueueItem & { key: string })[] = [];
    for (const item of queue) {
      for (let i = 0; i < item.qty; i++) {
        list.push({ ...item, key: `${item.variantId}-${i}` });
      }
    }
    return list;
  }, [queue]);

  const pageCss =
    labelFormat === "38x25"
      ? "@page { size: 38mm 25mm; margin: 0; }"
      : labelFormat === "50x30"
        ? "@page { size: 50mm 30mm; margin: 0; }"
        : "@page { size: A4; margin: 8mm; }";

  const stickerClass =
    labelFormat === "38x25"
      ? "w-[38mm] h-[25mm] p-[1.5mm]"
      : labelFormat === "50x30"
        ? "w-[50mm] h-[30mm] p-[2mm]"
        : "w-[48mm] h-[28mm] p-[2mm]";

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <style>{`
        @media print {
          body * { visibility: hidden !important; }
          #dreevv-barcode-sheet, #dreevv-barcode-sheet * { visibility: visible !important; }
          #dreevv-barcode-sheet {
            position: fixed !important;
            left: 0 !important;
            top: 0 !important;
            width: 100% !important;
            background: white !important;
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

      <div className="flex flex-wrap items-center justify-between gap-4 print:hidden">
        <div>
          <p className="font-mono text-[10px] font-bold tracking-[0.18em] text-[#E11D2E] uppercase">
            CODE-128 LABELS
          </p>
          <h1 className="mt-1 font-display text-4xl leading-none font-black uppercase">
            BARCODE STICKER PRINTER
          </h1>
        </div>

        <button
          type="button"
          disabled={expandedStickers.length === 0}
          onClick={() => window.print()}
          className="inline-flex items-center gap-2 bg-[#0A0A0A] px-5 py-2.5 font-mono text-xs font-bold tracking-[0.14em] text-white uppercase hover:bg-[#E11D2E] disabled:opacity-40"
        >
          <Printer className="h-4 w-4" strokeWidth={2} />
          <span>Print Stickers ({expandedStickers.length})</span>
        </button>
      </div>

      {/* Controls */}
      <div className="grid grid-cols-1 gap-4 border border-neutral-200 bg-white p-4 md:grid-cols-3 print:hidden">
        <div>
          <p className="mb-1.5 font-mono text-[10px] font-bold tracking-[0.12em] text-neutral-500 uppercase">
            Label Size
          </p>
          <select
            value={labelFormat}
            onChange={(e) => setLabelFormat(e.target.value as LabelFormat)}
            className="h-9 w-full border border-neutral-300 bg-white px-3 font-mono text-xs"
          >
            <option value="38x25">38mm × 25mm (Thermal Roll)</option>
            <option value="50x30">50mm × 30mm (Thermal Roll)</option>
            <option value="a4">A4 Multi-Label Sheet</option>
          </select>
        </div>

        <div>
          <p className="mb-1.5 font-mono text-[10px] font-bold tracking-[0.12em] text-neutral-500 uppercase">
            Price Display
          </p>
          <select
            value={priceMode}
            onChange={(e) => setPriceMode(e.target.value as PriceMode)}
            className="h-9 w-full border border-neutral-300 bg-white px-3 font-mono text-xs"
          >
            <option value="mrp">Show MRP (MRP: ৳ X)</option>
            <option value="sale">Show Sale Price (Strike MRP + Sale)</option>
            <option value="hide">Hide Price (Gift Tag)</option>
          </select>
        </div>

        <div className="flex items-end gap-2">
          <button
            type="button"
            onClick={fillFromStock}
            disabled={queue.length === 0}
            className="h-9 flex-1 border border-[#0A0A0A] px-3 font-mono text-[10px] font-bold uppercase hover:bg-[#0A0A0A] hover:text-white disabled:opacity-40"
          >
            Fill from Current Stock
          </button>
          <button
            type="button"
            onClick={() => setQueue([])}
            disabled={queue.length === 0}
            className="h-9 border border-neutral-300 px-3 font-mono text-[10px] font-bold text-neutral-600 uppercase hover:border-[#E11D2E] hover:text-[#E11D2E] disabled:opacity-40"
          >
            Clear
          </button>
        </div>
      </div>

      {/* Product Picker + Queue */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12 print:hidden">
        <div className="border border-neutral-200 bg-white p-4 lg:col-span-5">
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search products or SKU to add..."
            className="mb-3 h-9 w-full border border-neutral-300 px-3 text-xs"
          />
          <div className="max-h-64 space-y-1.5 overflow-y-auto">
            {filteredProducts.map((p) => (
              <div
                key={p.id}
                className="flex items-center justify-between border border-neutral-100 p-2 text-xs"
              >
                <div className="min-w-0">
                  <p className="truncate font-semibold">{p.name}</p>
                  <p className="font-mono text-[10px] text-neutral-500">
                    {p.variants.length} variants
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => addProductToQueue(p)}
                  className="shrink-0 bg-[#0A0A0A] px-2.5 py-1 font-mono text-[10px] font-bold text-white uppercase hover:bg-[#E11D2E]"
                >
                  + Queue
                </button>
              </div>
            ))}
          </div>
        </div>

        <div className="border border-neutral-200 bg-white p-4 lg:col-span-7">
          <p className="mb-3 font-mono text-[10px] font-bold tracking-[0.14em] text-neutral-500 uppercase">
            Print Queue ({queue.length} variants · {expandedStickers.length}{" "}
            stickers)
          </p>
          {queue.length === 0 ? (
            <p className="py-10 text-center font-sans text-xs text-neutral-500">
              Add products from the left to build your sticker sheet.
            </p>
          ) : (
            <div className="max-h-64 space-y-1.5 overflow-y-auto">
              {queue.map((item) => (
                <div
                  key={item.variantId}
                  className="flex items-center justify-between gap-2 border border-neutral-100 px-2.5 py-2 text-xs"
                >
                  <div className="min-w-0">
                    <p className="truncate font-semibold">
                      {item.productName}{" "}
                      <span className="font-normal text-neutral-500">
                        ({item.variantLabel})
                      </span>
                    </p>
                    <p className="font-mono text-[10px] text-neutral-500">
                      {item.barcode} · Stock: {item.stock}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <input
                      type="number"
                      min={1}
                      max={200}
                      value={item.qty}
                      onChange={(e) =>
                        setQueue((prev) =>
                          prev.map((q) =>
                            q.variantId === item.variantId
                              ? { ...q, qty: Math.max(1, Number(e.target.value) || 1) }
                              : q
                          )
                        )
                      }
                      className="h-8 w-16 border border-neutral-300 px-2 font-mono text-xs"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        setQueue((prev) =>
                          prev.filter((q) => q.variantId !== item.variantId)
                        )
                      }
                      className="text-neutral-400 hover:text-[#E11D2E]"
                      aria-label="Remove from queue"
                    >
                      <Trash2 className="h-4 w-4" strokeWidth={1.8} />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Live Print Preview Sheet */}
      {expandedStickers.length > 0 && (
        <div
          id="dreevv-barcode-sheet"
          className={`flex flex-wrap gap-2 border border-neutral-200 bg-white p-4 ${
            labelFormat === "a4" ? "grid grid-cols-4 gap-2" : ""
          }`}
        >
          {expandedStickers.map((s) => (
            <div
              key={s.key}
              className={`dreevv-sticker-card flex flex-col items-center justify-between overflow-hidden border border-neutral-300 bg-white text-center text-black ${stickerClass}`}
            >
              <div className="w-full leading-none">
                <p className="font-mono text-[8px] font-black tracking-[0.18em] uppercase">
                  DREEVV
                </p>
                <p className="mt-0.5 truncate font-sans text-[8px] font-semibold">
                  {s.productName} · {s.variantLabel}
                </p>
              </div>

              <div className="my-auto flex w-full justify-center overflow-hidden">
                <BarcodeSvg
                  value={s.barcode}
                  height={labelFormat === "38x25" ? 22 : 28}
                  width={labelFormat === "38x25" ? 0.95 : 1.1}
                  fontSize={8}
                />
              </div>

              {priceMode !== "hide" && (
                <div className="w-full font-mono text-[9px] leading-none font-bold">
                  {priceMode === "sale" && s.salePrice ? (
                    <span>
                      <span className="mr-1 text-neutral-500 line-through">
                        {formatPrice(s.regularPrice)}
                      </span>
                      <span>{formatPrice(s.salePrice)}</span>
                    </span>
                  ) : (
                    <span>MRP: {formatPrice(s.regularPrice)}</span>
                  )}
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
