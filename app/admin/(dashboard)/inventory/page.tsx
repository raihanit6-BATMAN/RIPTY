"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { Minus, Plus } from "lucide-react";

interface VariantRow {
  id: string;
  option1Value: string | null;
  option2Value: string | null;
  sku: string;
  barcode: string;
  stock: number;
  lowStockThreshold: number;
  product: { id: string; name: string };
}

interface LogRow {
  id: string;
  change: number;
  reason: string;
  note: string | null;
  createdAt: string;
  variant: {
    sku: string;
    product: { name: string };
  };
  adminUser: { name: string } | null;
}

export default function AdminInventoryPage() {
  const [variants, setVariants] = useState<VariantRow[]>([]);
  const [logs, setLogs] = useState<LogRow[]>([]);
  const [search, setSearch] = useState("");
  const [reason, setReason] = useState<"STOCK_IN" | "ADJUSTMENT" | "RETURN">(
    "STOCK_IN"
  );
  const [note, setNote] = useState("");

  const load = useCallback(async () => {
    const res = await fetch("/api/admin/inventory");
    if (res.ok) {
      const data = await res.json();
      setVariants(data.variants ?? []);
      setLogs(data.logs ?? []);
    }
  }, []);

  useEffect(() => {
    const id = window.setTimeout(() => {
      void load();
    }, 0);
    return () => window.clearTimeout(id);
  }, [load]);

  const filteredVariants = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return variants;
    return variants.filter((v) =>
      `${v.product.name} ${v.sku} ${v.barcode} ${v.option1Value ?? ""} ${v.option2Value ?? ""}`
        .toLowerCase()
        .includes(q)
    );
  }, [variants, search]);

  const adjustStock = async (variantId: string, change: number) => {
    await fetch("/api/admin/inventory", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ variantId, change, reason, note }),
    });
    void load();
  };

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <div>
        <span className="inline-block rounded-full bg-[#FFF1F2] px-3 py-0.5 font-mono text-[10px] font-bold tracking-[0.14em] text-[#E11D2E] uppercase">
          Stock Ledger
        </span>
        <h2 className="mt-1 font-sans text-xl font-bold text-[#111111]">
          Inventory &amp; Stock Adjustments
        </h2>
      </div>

      {/* Search & Adjustment Controls */}
      <div className="grid grid-cols-1 gap-3 rounded-2xl border border-[#ECEEF2] bg-white p-4 md:grid-cols-3">
        <input
          type="search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search product, SKU, or scan barcode..."
          className="h-10 rounded-full border border-[#ECEEF2] bg-[#F6F7F9] px-4 text-xs text-[#111111] focus:border-[#111111] focus:bg-white focus:outline-none"
        />
        <select
          value={reason}
          onChange={(e) =>
            setReason(e.target.value as "STOCK_IN" | "ADJUSTMENT" | "RETURN")
          }
          className="h-10 rounded-full border border-[#ECEEF2] bg-[#F6F7F9] px-4 font-sans text-xs font-medium text-[#111111]"
        >
          <option value="STOCK_IN">Stock In</option>
          <option value="ADJUSTMENT">Correction / Damaged</option>
          <option value="RETURN">Customer Return</option>
        </select>
        <input
          type="text"
          value={note}
          onChange={(e) => setNote(e.target.value)}
          placeholder="Optional audit note"
          className="h-10 rounded-full border border-[#ECEEF2] bg-[#F6F7F9] px-4 text-xs text-[#111111] focus:border-[#111111] focus:bg-white focus:outline-none"
        />
      </div>

      {/* Variant Stock Table */}
      <div className="overflow-hidden rounded-2xl border border-[#ECEEF2] bg-white">
        <div className="overflow-x-auto">
        <table className="w-full text-left font-sans text-xs">
          <thead>
            <tr className="border-b border-[#ECEEF2] bg-[#F6F7F9] font-sans text-[11px] font-semibold text-[#6B7280]">
              <th className="px-4 py-3">Product</th>
              <th className="px-4 py-3">SKU / Barcode</th>
              <th className="px-4 py-3">Variant</th>
              <th className="px-4 py-3">Stock</th>
              <th className="px-4 py-3 text-right">Quick Adjust</th>
            </tr>
          </thead>
          <tbody>
            {filteredVariants.map((v) => {
              const isLow = v.stock <= v.lowStockThreshold;
              return (
                <tr key={v.id} className="border-b border-neutral-100">
                  <td className="px-4 py-3 font-semibold text-[#0A0A0A]">
                    {v.product.name}
                  </td>
                  <td className="px-4 py-3 font-mono text-[11px] text-neutral-600">
                    {v.sku}
                  </td>
                  <td className="px-4 py-3 text-neutral-600">
                    {[v.option1Value, v.option2Value]
                      .filter(Boolean)
                      .join(" / ") || "Default"}
                  </td>
                  <td
                    className={`px-4 py-3 font-mono font-bold tabular-nums ${
                      isLow ? "text-[#E11D2E]" : "text-[#0A0A0A]"
                    }`}
                  >
                    {v.stock}
                  </td>
                  <td className="px-4 py-3 text-right">
                    <div className="inline-flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => adjustStock(v.id, -1)}
                        className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-[#ECEEF2] bg-[#F6F7F9] text-[#111111] transition-colors hover:border-[#E11D2E] hover:bg-[#FFF1F2] hover:text-[#E11D2E]"
                        aria-label="Decrease stock by 1"
                      >
                        <Minus className="h-3.5 w-3.5" strokeWidth={2} />
                      </button>
                      <button
                        type="button"
                        onClick={() => adjustStock(v.id, 1)}
                        className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-[#E11D2E] text-white transition-colors hover:bg-[#C81626]"
                        aria-label="Increase stock by 1"
                      >
                        <Plus className="h-3.5 w-3.5" strokeWidth={2} />
                      </button>
                      <button
                        type="button"
                        onClick={() => adjustStock(v.id, 5)}
                        className="h-8 rounded-full border border-[#ECEEF2] bg-[#F6F7F9] px-3 font-mono text-[10px] font-bold text-[#111111] transition-colors hover:bg-[#111111] hover:text-white"
                      >
                        +5
                      </button>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
        </div>
      </div>

      {/* Audit History */}
      <div className="overflow-hidden rounded-2xl border border-[#ECEEF2] bg-white">
        <div className="border-b border-[#ECEEF2] px-5 py-3.5 font-sans text-sm font-bold text-[#111111]">
          Recent Inventory Audit History
        </div>
        <div className="overflow-x-auto">
        <table className="w-full text-left font-sans text-xs">
          <thead>
            <tr className="border-b border-[#ECEEF2] bg-[#F6F7F9] font-sans text-[11px] font-semibold text-[#6B7280]">
              <th className="px-4 py-2.5">Time</th>
              <th className="px-4 py-2.5">Product / SKU</th>
              <th className="px-4 py-2.5">Change</th>
              <th className="px-4 py-2.5">Reason</th>
              <th className="px-4 py-2.5">By</th>
            </tr>
          </thead>
          <tbody>
            {logs.length === 0 ? (
              <tr>
                <td colSpan={5} className="p-5 text-center text-neutral-500">
                  No stock movements logged yet.
                </td>
              </tr>
            ) : (
              logs.map((log) => (
                <tr key={log.id} className="border-b border-neutral-100">
                  <td className="px-4 py-2.5 font-mono text-[10px] text-neutral-500">
                    {new Date(log.createdAt).toLocaleString()}
                  </td>
                  <td className="px-4 py-2.5">
                    <span className="font-semibold">
                      {log.variant.product.name}
                    </span>{" "}
                    <span className="font-mono text-[10px] text-neutral-500">
                      ({log.variant.sku})
                    </span>
                  </td>
                  <td
                    className={`px-4 py-2.5 font-mono font-bold tabular-nums ${
                      log.change > 0 ? "text-emerald-700" : "text-[#E11D2E]"
                    }`}
                  >
                    {log.change > 0 ? `+${log.change}` : log.change}
                  </td>
                  <td className="px-4 py-2.5 font-mono text-[10px] uppercase">
                    {log.reason}
                    {log.note ? ` · ${log.note}` : ""}
                  </td>
                  <td className="px-4 py-2.5 text-neutral-600">
                    {log.adminUser?.name ?? "System"}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
        </div>
      </div>
    </div>
  );
}
