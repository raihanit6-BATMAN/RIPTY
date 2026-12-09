"use client";

import { useCallback, useEffect, useState } from "react";
import { Download } from "lucide-react";
import { formatPrice } from "@/src/config/store";

interface ReportPayload {
  summary: {
    orderCount: number;
    grossSales: number;
    totalDiscounts: number;
    netRevenue: number;
    totalCogs: number;
    netProfit: number;
    profitMarginPct: number;
  };
  paymentBreakdown: Record<string, number>;
  categorySales: { category: string; units: number; revenue: number }[];
  topVariants: {
    variantId: string;
    productName: string;
    variantLabel: string;
    sku: string;
    units: number;
    revenue: number;
  }[];
  deadStock: {
    id: string;
    productName: string;
    variantLabel: string;
    sku: string;
    stock: number;
    costValue: number;
  }[];
  batchReport: {
    batchCode: string;
    unitsRemaining: number;
    remainingCostValue: number;
    unitsSold: number;
    revenue: number;
    profit: number;
  }[];
  inventoryExport: Record<string, string | number>[];
}

function downloadCsv(
  filename: string,
  rows: Record<string, string | number>[]
) {
  if (rows.length === 0) return;
  const headers = Object.keys(rows[0]);
  const csv = [
    headers.join(","),
    ...rows.map((r) =>
      headers
        .map((h) => `"${String(r[h] ?? "").replace(/"/g, '""')}"`)
        .join(",")
    ),
  ].join("\n");

  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

function toIsoDate(d: Date) {
  return d.toISOString().slice(0, 10);
}

export default function AdminReportsPage() {
  const [from, setFrom] = useState(() => {
    const d = new Date();
    d.setDate(d.getDate() - 30);
    return toIsoDate(d);
  });
  const [to, setTo] = useState(() => toIsoDate(new Date()));
  const [channel, setChannel] = useState("");
  const [data, setData] = useState<ReportPayload | null>(null);

  const load = useCallback(async () => {
    const params = new URLSearchParams({ from, to });
    if (channel) params.set("channel", channel);
    const res = await fetch(`/api/admin/reports?${params.toString()}`);
    if (res.ok) {
      setData(await res.json());
    }
  }, [from, to, channel]);

  useEffect(() => {
    const id = window.setTimeout(() => {
      void load();
    }, 0);
    return () => window.clearTimeout(id);
  }, [load]);

  const setPreset = (days: number) => {
    const end = new Date();
    const start = new Date();
    start.setDate(end.getDate() - days);
    setFrom(toIsoDate(start));
    setTo(toIsoDate(end));
  };

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="font-mono text-[10px] font-bold tracking-[0.18em] text-[#E11D2E] uppercase">
            ANALYTICS &amp; PROFITABILITY
          </p>
          <h1 className="mt-1 font-display text-4xl leading-none font-black uppercase">
            SALES, PROFIT &amp; BATCH REPORTS
          </h1>
        </div>

        {data && (
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() =>
                downloadCsv(`dreevv-batch-profit-${from}-to-${to}.csv`, data.batchReport)
              }
              className="inline-flex h-9 items-center gap-1.5 border border-[#0A0A0A] bg-white px-3 font-mono text-[10px] font-bold uppercase hover:bg-[#0A0A0A] hover:text-white"
            >
              <Download className="h-3.5 w-3.5" />
              <span>Batch / Profit CSV</span>
            </button>
            <button
              type="button"
              onClick={() =>
                downloadCsv(
                  `dreevv-inventory-valuation-${to}.csv`,
                  data.inventoryExport
                )
              }
              className="inline-flex h-9 items-center gap-1.5 border border-neutral-300 bg-white px-3 font-mono text-[10px] font-bold uppercase hover:border-[#0A0A0A]"
            >
              <Download className="h-3.5 w-3.5" />
              <span>Inventory CSV</span>
            </button>
          </div>
        )}
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-center gap-2 rounded-2xl border border-[#ECEEF2] bg-white p-4">
        <button
          type="button"
          onClick={() => setPreset(0)}
          className="h-9 rounded-full border border-[#ECEEF2] bg-[#F6F7F9] px-3.5 font-sans text-xs font-semibold text-[#111111] hover:border-[#111111] hover:bg-white"
        >
          Today
        </button>
        <button
          type="button"
          onClick={() => setPreset(7)}
          className="h-9 rounded-full border border-[#ECEEF2] bg-[#F6F7F9] px-3.5 font-sans text-xs font-semibold text-[#111111] hover:border-[#111111] hover:bg-white"
        >
          Last 7 Days
        </button>
        <button
          type="button"
          onClick={() => setPreset(30)}
          className="h-9 rounded-full border border-[#ECEEF2] bg-[#F6F7F9] px-3.5 font-sans text-xs font-semibold text-[#111111] hover:border-[#111111] hover:bg-white"
        >
          Last 30 Days
        </button>
        <input
          type="date"
          value={from}
          onChange={(e) => setFrom(e.target.value)}
          className="h-9 rounded-full border border-[#ECEEF2] bg-[#F6F7F9] px-3 font-mono text-xs"
        />
        <span className="font-sans text-xs text-[#6B7280]">to</span>
        <input
          type="date"
          value={to}
          onChange={(e) => setTo(e.target.value)}
          className="h-9 rounded-full border border-[#ECEEF2] bg-[#F6F7F9] px-3 font-mono text-xs"
        />
        <select
          value={channel}
          onChange={(e) => setChannel(e.target.value)}
          className="ml-auto h-9 rounded-full border border-[#ECEEF2] bg-[#F6F7F9] px-4 font-sans text-xs font-medium"
        >
          <option value="">All Channels</option>
          <option value="POS">POS</option>
          <option value="ONLINE">Online</option>
        </select>
      </div>

      {data && (
        <>
          {/* Summary KPIs */}
          <div className="grid grid-cols-2 gap-3.5 sm:grid-cols-3 lg:grid-cols-5">
            <div className="rounded-2xl border border-[#ECEEF2] bg-white p-4">
              <p className="font-sans text-xs font-medium text-[#6B7280]">
                Gross Sales ({data.summary.orderCount})
              </p>
              <p className="mt-1.5 font-mono text-xl font-bold text-[#111111] tabular-nums">
                {formatPrice(data.summary.grossSales)}
              </p>
            </div>
            <div className="rounded-2xl border border-[#ECEEF2] bg-white p-4">
              <p className="font-sans text-xs font-medium text-[#6B7280]">
                Discounts
              </p>
              <p className="mt-1.5 font-mono text-xl font-bold text-[#E11D2E] tabular-nums">
                -{formatPrice(data.summary.totalDiscounts)}
              </p>
            </div>
            <div className="rounded-2xl border border-[#ECEEF2] bg-white p-4">
              <p className="font-sans text-xs font-medium text-[#6B7280]">
                Net Revenue
              </p>
              <p className="mt-1.5 font-mono text-xl font-bold text-[#111111] tabular-nums">
                {formatPrice(data.summary.netRevenue)}
              </p>
            </div>
            <div className="rounded-2xl border border-[#ECEEF2] bg-white p-4">
              <p className="font-sans text-xs font-medium text-[#6B7280]">
                COGS (Landed)
              </p>
              <p className="mt-1.5 font-mono text-xl font-bold text-[#6B7280] tabular-nums">
                {formatPrice(data.summary.totalCogs)}
              </p>
            </div>
            <div className="rounded-2xl border border-[#ECEEF2] bg-white p-4">
              <p className="font-sans text-xs font-medium text-[#6B7280]">
                Net Profit ({data.summary.profitMarginPct}%)
              </p>
              <p className="mt-1.5 font-mono text-xl font-bold text-emerald-700 tabular-nums">
                {formatPrice(data.summary.netProfit)}
              </p>
            </div>
          </div>

          {/* Payment Breakdown + Category Sales */}
          <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
            <div className="rounded-2xl border border-[#ECEEF2] bg-white p-5">
              <h2 className="mb-3 font-sans text-sm font-bold text-[#111111]">
                Payment Method Breakdown
              </h2>
              <div className="space-y-2 font-mono text-xs">
                {Object.entries(data.paymentBreakdown).map(([method, amt]) => (
                  <div
                    key={method}
                    className="flex justify-between border-b border-[#ECEEF2]/70 pb-2"
                  >
                    <span className="font-semibold text-[#111111]">{method}</span>
                    <span className="font-bold tabular-nums">
                      {formatPrice(amt)}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            <div className="rounded-2xl border border-[#ECEEF2] bg-white p-5">
              <h2 className="mb-3 font-sans text-sm font-bold text-[#111111]">
                Category-Wise Revenue
              </h2>
              {data.categorySales.length === 0 ? (
                <p className="text-xs text-[#6B7280]">No sales in period.</p>
              ) : (
                <div className="space-y-2 font-mono text-xs">
                  {data.categorySales.map((c) => (
                    <div
                      key={c.category}
                      className="flex justify-between border-b border-[#ECEEF2]/70 pb-2"
                    >
                      <span>
                        {c.category} ({c.units} pcs)
                      </span>
                      <span className="font-bold tabular-nums">
                        {formatPrice(c.revenue)}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* China Batch / Lot Report */}
          <div className="overflow-hidden rounded-2xl border border-[#ECEEF2] bg-white">
            <div className="border-b border-[#ECEEF2] px-5 py-3.5 font-sans text-sm font-bold text-[#111111]">
              China Import Batch / Lot Report
            </div>
            <div className="overflow-x-auto">
            <table className="w-full text-left font-sans text-xs">
              <thead>
                <tr className="border-b border-[#ECEEF2] bg-[#F6F7F9] font-sans text-[11px] font-semibold text-[#6B7280]">
                  <th className="px-4 py-2.5">Batch Code</th>
                  <th className="px-4 py-2.5">Units Remaining</th>
                  <th className="px-4 py-2.5">Remaining Cost Value</th>
                  <th className="px-4 py-2.5">Units Sold</th>
                  <th className="px-4 py-2.5">Revenue</th>
                  <th className="px-4 py-2.5">Profit</th>
                </tr>
              </thead>
              <tbody>
                {data.batchReport.map((b) => (
                  <tr key={b.batchCode} className="border-b border-neutral-100">
                    <td className="px-4 py-2.5 font-mono font-bold">
                      {b.batchCode}
                    </td>
                    <td className="px-4 py-2.5 font-mono tabular-nums">
                      {b.unitsRemaining}
                    </td>
                    <td className="px-4 py-2.5 font-mono tabular-nums">
                      {formatPrice(b.remainingCostValue)}
                    </td>
                    <td className="px-4 py-2.5 font-mono tabular-nums">
                      {b.unitsSold}
                    </td>
                    <td className="px-4 py-2.5 font-mono tabular-nums">
                      {formatPrice(b.revenue)}
                    </td>
                    <td className="px-4 py-2.5 font-mono font-bold text-emerald-700 tabular-nums">
                      {formatPrice(b.profit)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            </div>
          </div>

          {/* Dead Stock Alert */}
          <div className="overflow-hidden rounded-2xl border border-[#ECEEF2] bg-white">
            <div className="border-b border-[#ECEEF2] px-5 py-3.5 font-sans text-sm font-bold text-[#E11D2E]">
              Dead Stock Alert (Zero Sales in Period · {data.deadStock.length})
            </div>
            <div className="overflow-x-auto">
            <table className="w-full text-left font-sans text-xs">
              <thead>
                <tr className="border-b border-[#ECEEF2] bg-[#F6F7F9] font-sans text-[11px] font-semibold text-[#6B7280]">
                  <th className="px-4 py-2.5">Product</th>
                  <th className="px-4 py-2.5">SKU</th>
                  <th className="px-4 py-2.5">Variant</th>
                  <th className="px-4 py-2.5">Stock</th>
                  <th className="px-4 py-2.5">Tied-Up Cost</th>
                </tr>
              </thead>
              <tbody>
                {data.deadStock.map((d) => (
                  <tr key={d.id} className="border-b border-neutral-100">
                    <td className="px-4 py-2.5 font-semibold">
                      {d.productName}
                    </td>
                    <td className="px-4 py-2.5 font-mono text-neutral-600">
                      {d.sku}
                    </td>
                    <td className="px-4 py-2.5 text-neutral-600">
                      {d.variantLabel}
                    </td>
                    <td className="px-4 py-2.5 font-mono tabular-nums">
                      {d.stock}
                    </td>
                    <td className="px-4 py-2.5 font-mono font-bold tabular-nums">
                      {formatPrice(d.costValue)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
