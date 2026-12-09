"use client";

import { useCallback, useEffect, useState } from "react";
import { Printer, RefreshCw, X } from "lucide-react";
import { formatPrice } from "@/src/config/store";
import {
  ThermalReceiptModal,
  type ReceiptOrderData,
} from "@/src/components/admin/ThermalReceiptModal";

interface OrderItemRow {
  id: string;
  variantId: string;
  productName: string;
  variantLabel: string;
  barcode: string;
  quantity: number;
  returnedQty: number;
  unitPrice: number;
  lineTotal: number;
}

interface OrderRow extends ReceiptOrderData {
  id: string;
  channel: string;
  status: string;
  items: OrderItemRow[];
}

interface ReplacementCandidate {
  id: string;
  productName: string;
  variantLabel: string;
  sku: string;
  stock: number;
  unitPrice: number;
}

export default function AdminOrdersPage() {
  const [orders, setOrders] = useState<OrderRow[]>([]);
  const [receiptFooter, setReceiptFooter] = useState("");
  const [q, setQ] = useState("");
  const [channel, setChannel] = useState("");
  const [status, setStatus] = useState("");
  const [loading, setLoading] = useState(true);

  const [printOrder, setPrintOrder] = useState<OrderRow | null>(null);
  const [exchangeOrder, setExchangeOrder] = useState<OrderRow | null>(null);

  // Return & Exchange modal state
  const [returnQtyMap, setReturnQtyMap] = useState<Record<string, number>>({});
  const [repQuery, setRepQuery] = useState("");
  const [repResults, setRepResults] = useState<ReplacementCandidate[]>([]);
  const [replacements, setReplacements] = useState<
    (ReplacementCandidate & { quantity: number })[]
  >([]);
  const [exchangeNote, setExchangeNote] = useState("");
  const [exchangeError, setExchangeError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const loadOrders = useCallback(async () => {
    setLoading(true);
    const params = new URLSearchParams();
    if (q.trim()) params.set("q", q.trim());
    if (channel) params.set("channel", channel);
    if (status) params.set("status", status);

    const res = await fetch(`/api/admin/orders?${params.toString()}`);
    if (res.ok) {
      const data = await res.json();
      setOrders(data.orders ?? []);
      setReceiptFooter(data.receiptFooter ?? "");
    }
    setLoading(false);
  }, [q, channel, status]);

  useEffect(() => {
    const id = window.setTimeout(() => {
      void loadOrders();
    }, 0);
    return () => window.clearTimeout(id);
  }, [loadOrders]);

  useEffect(() => {
    const query = repQuery.trim();
    const t = window.setTimeout(async () => {
      if (!query) {
        setRepResults([]);
        return;
      }
      const res = await fetch(
        `/api/admin/pos/scan?q=${encodeURIComponent(query)}`
      );
      if (res.ok) {
        const data = await res.json();
        setRepResults(data.variants ?? []);
      }
    }, query ? 180 : 0);
    return () => window.clearTimeout(t);
  }, [repQuery]);

  const openExchangeModal = (order: OrderRow) => {
    setExchangeOrder(order);
    setReturnQtyMap({});
    setReplacements([]);
    setRepQuery("");
    setExchangeNote("");
    setExchangeError(null);
  };

  const returnValue = exchangeOrder
    ? exchangeOrder.items.reduce(
        (sum, item) => sum + item.unitPrice * (returnQtyMap[item.id] ?? 0),
        0
      )
    : 0;
  const replacementValue = replacements.reduce(
    (sum, r) => sum + r.unitPrice * r.quantity,
    0
  );
  const netDiff = replacementValue - returnValue;

  const submitReturnExchange = async () => {
    if (!exchangeOrder) return;
    const returns = Object.entries(returnQtyMap)
      .filter(([, qty]) => qty > 0)
      .map(([orderItemId, quantity]) => ({ orderItemId, quantity }));

    if (returns.length === 0) {
      setExchangeError("Select at least 1 item to return.");
      return;
    }

    setSubmitting(true);
    setExchangeError(null);

    try {
      const res = await fetch(
        `/api/admin/orders/${exchangeOrder.id}/return-exchange`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            returns,
            replacements: replacements.map((r) => ({
              variantId: r.id,
              quantity: r.quantity,
            })),
            note: exchangeNote,
          }),
        }
      );
      const data = await res.json();
      if (!res.ok) {
        setExchangeError(data.error || "Failed to process return/exchange");
        setSubmitting(false);
        return;
      }

      setExchangeOrder(null);
      void loadOrders();
    } catch {
      setExchangeError("Network error");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-6xl space-y-5">
      <div>
        <span className="inline-block rounded-full bg-[#FFF1F2] px-3 py-0.5 font-mono text-[10px] font-bold tracking-[0.14em] text-[#E11D2E] uppercase">
          Transactions
        </span>
        <h2 className="mt-1 font-sans text-xl font-bold text-[#111111]">
          Orders, Returns &amp; Exchanges
        </h2>
      </div>

      {/* Filters */}
      <div className="grid grid-cols-1 gap-3 rounded-2xl border border-[#ECEEF2] bg-white p-4 sm:grid-cols-3">
        <input
          type="search"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Scan invoice or serial barcode, or search phone/name..."
          className="h-10 rounded-full border border-[#ECEEF2] bg-[#F6F7F9] px-4 font-mono text-xs focus:border-[#111111] focus:bg-white focus:outline-none"
        />
        <select
          value={channel}
          onChange={(e) => setChannel(e.target.value)}
          className="h-10 rounded-full border border-[#ECEEF2] bg-[#F6F7F9] px-4 font-sans text-xs font-medium"
        >
          <option value="">All Channels</option>
          <option value="POS">POS</option>
          <option value="ONLINE">Online</option>
        </select>
        <select
          value={status}
          onChange={(e) => setStatus(e.target.value)}
          className="h-10 rounded-full border border-[#ECEEF2] bg-[#F6F7F9] px-4 font-sans text-xs font-medium"
        >
          <option value="">All Statuses</option>
          <option value="DELIVERED">Delivered</option>
          <option value="CONFIRMED">Confirmed</option>
          <option value="PENDING">Pending</option>
          <option value="RETURNED">Returned</option>
          <option value="CANCELLED">Cancelled</option>
        </select>
      </div>

      {/* Orders Table */}
      <div className="overflow-hidden rounded-2xl border border-[#ECEEF2] bg-white">
        <div className="overflow-x-auto">
        <table className="w-full text-left font-sans text-xs">
          <thead>
            <tr className="border-b border-[#ECEEF2] bg-[#F6F7F9] font-sans text-[11px] font-semibold text-[#6B7280]">
              <th className="px-4 py-3">Invoice</th>
              <th className="px-4 py-3">Channel</th>
              <th className="px-4 py-3">Customer</th>
              <th className="px-4 py-3">Items</th>
              <th className="px-4 py-3">Total</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr>
                <td colSpan={7} className="p-6 text-center text-neutral-500">
                  Loading orders...
                </td>
              </tr>
            ) : orders.length === 0 ? (
              <tr>
                <td colSpan={7} className="p-6 text-center text-neutral-500">
                  No orders found.
                </td>
              </tr>
            ) : (
              orders.map((o) => (
                <tr key={o.id} className="border-b border-neutral-100">
                  <td className="px-4 py-3">
                    <p className="font-mono font-bold text-[#0A0A0A]">
                      {o.invoiceNo}
                    </p>
                    <p className="font-mono text-[10px] text-neutral-500">
                      {new Date(o.createdAt).toLocaleString()}
                    </p>
                  </td>
                  <td className="px-4 py-3 font-mono text-[10px] font-bold uppercase">
                    {o.channel} · {o.paymentMethod}
                  </td>
                  <td className="px-4 py-3">
                    <p className="font-medium">{o.customerName || "Walk-in"}</p>
                    <p className="font-mono text-[10px] text-neutral-500">
                      {o.customerPhone || "—"}
                    </p>
                  </td>
                  <td className="px-4 py-3 font-mono tabular-nums">
                    {o.items.reduce((s, i) => s + i.quantity, 0)}
                  </td>
                  <td className="px-4 py-3 font-mono font-bold tabular-nums">
                    {formatPrice(o.total)}
                  </td>
                  <td className="px-4 py-3">
                    <span className="rounded-full bg-[#F6F7F9] px-2.5 py-0.5 font-mono text-[10px] font-bold text-[#111111] uppercase">
                      {o.status}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-right">
                    <div className="inline-flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => setPrintOrder(o)}
                        className="inline-flex items-center gap-1 rounded-full border border-[#ECEEF2] bg-[#F6F7F9] px-3 py-1 font-sans text-[11px] font-semibold text-[#111111] hover:border-[#111111] hover:bg-white"
                      >
                        <Printer className="h-3 w-3" />
                        <span>Receipt</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => openExchangeModal(o)}
                        className="inline-flex items-center gap-1 rounded-full bg-[#FFF1F2] px-3 py-1 font-sans text-[11px] font-semibold text-[#E11D2E] hover:bg-[#E11D2E] hover:text-white"
                      >
                        <RefreshCw className="h-3 w-3" />
                        <span>Return / Exchange</span>
                      </button>
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
        </div>
      </div>

      {/* Return & Exchange Modal */}
      {exchangeOrder && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-[60] flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs"
        >
          <div className="flex max-h-[90dvh] w-full max-w-xl flex-col overflow-hidden rounded-3xl border border-[#ECEEF2] bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-neutral-200 px-5 py-3.5">
              <div>
                <p className="font-mono text-[10px] font-bold text-[#E11D2E] uppercase">
                  {exchangeOrder.invoiceNo}
                </p>
                <h2 className="font-display text-2xl leading-none font-black uppercase">
                  RETURN &amp; SIZE EXCHANGE
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setExchangeOrder(null)}
                className="flex h-8 w-8 items-center justify-center rounded-full hover:bg-neutral-100"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="flex-1 space-y-5 overflow-y-auto p-5 text-xs">
              {exchangeError && (
                <div className="border border-[#E11D2E]/40 bg-[#FFF5F6] p-2.5 text-[#C8102E]">
                  {exchangeError}
                </div>
              )}

              <div>
                <p className="mb-2 font-mono text-[10px] font-bold tracking-[0.12em] text-neutral-500 uppercase">
                  1. Select Items to Return
                </p>
                <div className="divide-y divide-neutral-100 border border-neutral-200">
                  {exchangeOrder.items.map((item) => {
                    const maxRet = item.quantity - item.returnedQty;
                    return (
                      <div
                        key={item.id}
                        className="flex items-center justify-between gap-2 p-2.5"
                      >
                        <div>
                          <p className="font-semibold">{item.productName}</p>
                          <p className="font-mono text-[10px] text-neutral-500">
                            {item.variantLabel} · {formatPrice(item.unitPrice)}{" "}
                            · Max returnable: {maxRet}
                          </p>
                        </div>
                        <input
                          type="number"
                          min={0}
                          max={maxRet}
                          disabled={maxRet <= 0}
                          value={returnQtyMap[item.id] ?? 0}
                          onChange={(e) =>
                            setReturnQtyMap((prev) => ({
                              ...prev,
                              [item.id]: Math.max(
                                0,
                                Math.min(maxRet, Number(e.target.value) || 0)
                              ),
                            }))
                          }
                          className="h-8 w-16 border border-neutral-300 px-2 font-mono"
                        />
                      </div>
                    );
                  })}
                </div>
              </div>

              <div>
                <p className="mb-2 font-mono text-[10px] font-bold tracking-[0.12em] text-neutral-500 uppercase">
                  2. Optional Replacement Variant (Size/Color Exchange)
                </p>
                <input
                  type="search"
                  value={repQuery}
                  onChange={(e) => setRepQuery(e.target.value)}
                  placeholder="Search replacement product or SKU..."
                  className="h-9 w-full border border-neutral-300 px-3"
                />
                {repResults.length > 0 && (
                  <div className="mt-1 max-h-36 overflow-y-auto border border-neutral-200">
                    {repResults.map((r) => (
                      <button
                        key={r.id}
                        type="button"
                        onClick={() => {
                          if (r.stock <= 0) return;
                          setReplacements((prev) => {
                            const ex = prev.find((p) => p.id === r.id);
                            if (ex) {
                              return prev.map((p) =>
                                p.id === r.id
                                  ? { ...p, quantity: p.quantity + 1 }
                                  : p
                              );
                            }
                            return [...prev, { ...r, quantity: 1 }];
                          });
                          setRepQuery("");
                          setRepResults([]);
                        }}
                        className="flex w-full justify-between border-b border-neutral-100 px-3 py-2 text-left hover:bg-neutral-50"
                      >
                        <span>
                          {r.productName} ({r.variantLabel}) · Stock: {r.stock}
                        </span>
                        <span className="font-mono font-bold">
                          {formatPrice(r.unitPrice)}
                        </span>
                      </button>
                    ))}
                  </div>
                )}

                {replacements.length > 0 && (
                  <div className="mt-2 space-y-1">
                    {replacements.map((r) => (
                      <div
                        key={r.id}
                        className="flex items-center justify-between bg-neutral-50 px-2.5 py-1.5"
                      >
                        <span>
                          {r.productName} ({r.variantLabel}) × {r.quantity}
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            setReplacements((prev) =>
                              prev.filter((p) => p.id !== r.id)
                            )
                          }
                          className="font-mono text-[10px] text-[#E11D2E] uppercase"
                        >
                          Remove
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <input
                type="text"
                value={exchangeNote}
                onChange={(e) => setExchangeNote(e.target.value)}
                placeholder="Reason / note (e.g. Size M to L swap)"
                className="h-9 w-full border border-neutral-300 px-3"
              />

              <div className="space-y-1 border-t border-neutral-200 pt-3 font-mono">
                <div className="flex justify-between">
                  <span>Return Value</span>
                  <span>{formatPrice(returnValue)}</span>
                </div>
                <div className="flex justify-between">
                  <span>Replacement Value</span>
                  <span>{formatPrice(replacementValue)}</span>
                </div>
                <div
                  className={`flex justify-between pt-1 text-sm font-black ${
                    netDiff < 0 ? "text-[#E11D2E]" : "text-emerald-700"
                  }`}
                >
                  <span>
                    {netDiff < 0
                      ? "NET REFUND TO CUSTOMER"
                      : "EXTRA PAYABLE BY CUSTOMER"}
                  </span>
                  <span>{formatPrice(Math.abs(netDiff))}</span>
                </div>
              </div>
            </div>

            <div className="flex justify-end gap-2 border-t border-neutral-200 bg-neutral-50 px-5 py-3.5">
              <button
                type="button"
                onClick={() => setExchangeOrder(null)}
                className="h-10 border border-neutral-300 bg-white px-4 font-mono text-xs font-bold uppercase"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={submitting}
                onClick={submitReturnExchange}
                className="h-10 bg-[#0A0A0A] px-5 font-mono text-xs font-bold text-white uppercase hover:bg-[#E11D2E] disabled:opacity-40"
              >
                {submitting ? "Processing..." : "Confirm Return / Exchange"}
              </button>
            </div>
          </div>
        </div>
      )}

      {printOrder && (
        <ThermalReceiptModal
          order={printOrder}
          receiptFooter={receiptFooter}
          onClose={() => setPrintOrder(null)}
        />
      )}
    </div>
  );
}
