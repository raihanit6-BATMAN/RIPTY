"use client";

import { CheckCircle2, Printer, X } from "lucide-react";
import { formatPrice } from "@/src/config/store";
import { BarcodeSvg } from "@/src/components/admin/BarcodeSvg";
import {
  formatPaymentLabel,
  formatReceiptDate,
  printThermalReceiptInIframe,
  resolveReceiptPolicy,
  shouldShowClosingThanks,
} from "@/src/lib/printReceipt";

export interface ReceiptOrderData {
  invoiceNo: string;
  createdAt: string;
  customerName?: string | null;
  customerPhone?: string | null;
  subtotal: number;
  discountAmount: number;
  vatAmount: number;
  total: number;
  paidAmount: number;
  changeAmount: number;
  paymentMethod: string;
  paymentSplit?: Record<string, number> | null;
  note?: string | null;
  adminUser?: { name: string } | null;
  items: {
    id: string;
    productName: string;
    variantLabel: string;
    unitBarcodes?: string[] | null;
    quantity: number;
    unitPrice: number;
    lineTotal: number;
  }[];
}

function BoutiqueReceiptPaper({
  order,
  receiptFooter,
}: {
  order: ReceiptOrderData;
  receiptFooter?: string | null;
}) {
  const policyText = resolveReceiptPolicy(receiptFooter);
  const showClosing = shouldShowClosingThanks(policyText);
  const formattedDate = formatReceiptDate(order.createdAt);
  const customerLine = [order.customerName, order.customerPhone]
    .filter(Boolean)
    .join(" · ");

  return (
    <div className="mx-auto w-[302px] bg-white px-4 py-5 font-sans text-[11px] leading-[1.38] text-black shadow-[0_12px_32px_-12px_rgba(0,0,0,0.18)] ring-1 ring-black/5">
      {/* 1. Shop Header */}
      <div className="pb-3 text-center">
        <p className="text-[20px] leading-tight font-bold tracking-[0.18em] text-black uppercase">
          DREEVV
        </p>
        <p className="mt-1 text-[9px] font-semibold tracking-[0.22em] text-black uppercase">
          SNEAKERS &amp; STREETWEAR
        </p>
        <p className="mt-2 text-[10px] leading-[1.35] text-black">
          102/1 Majid Sarani (Beside City Inn Hotel)
          <br />
          Shib Bari Mor, Khulna-9100
        </p>
        <p className="mt-1 text-[10px] font-semibold text-black">
          Tel: 01410-673090 &nbsp;&middot;&nbsp; dreevv.com
        </p>
      </div>

      {/* 2. Order Meta Block */}
      <div className="mb-2.5 space-y-1 border-y border-dashed border-black py-2 text-[10.5px]">
        <div className="flex items-baseline justify-between gap-2">
          <span>Invoice</span>
          <span className="font-mono font-semibold">#{order.invoiceNo}</span>
        </div>
        <div className="flex items-baseline justify-between gap-2">
          <span>Date</span>
          <span className="text-right font-semibold">{formattedDate}</span>
        </div>
        {customerLine && (
          <div className="flex items-baseline justify-between gap-2">
            <span>Customer</span>
            <span className="truncate text-right font-semibold">
              {customerLine}
            </span>
          </div>
        )}
        {order.adminUser?.name && (
          <div className="flex items-baseline justify-between gap-2">
            <span>Cashier</span>
            <span className="text-right font-semibold">
              {order.adminUser.name}
            </span>
          </div>
        )}
      </div>

      {/* 3. Structured Items Table */}
      <table className="mb-2 w-full border-collapse">
        <thead>
          <tr className="border-y border-black text-[9.5px] font-bold tracking-[0.08em] uppercase">
            <th className="w-[62%] py-1.5 pr-1.5 text-left">ITEM</th>
            <th className="w-[12%] py-1.5 text-center">QTY</th>
            <th className="w-[26%] py-1.5 text-right">TOTAL</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-dashed divide-black">
          {order.items.map((item) => {
            const serials = Array.isArray(item.unitBarcodes)
              ? item.unitBarcodes.filter(Boolean)
              : [];
            const metaParts = [
              item.variantLabel,
              item.quantity > 1
                ? `${item.quantity} × ${formatPrice(item.unitPrice)}`
                : "",
            ].filter(Boolean);

            return (
              <tr key={item.id}>
                <td className="py-2 pr-1.5 align-top">
                  <p className="text-[11px] leading-[1.25] font-semibold text-black">
                    {item.productName}
                  </p>
                  {metaParts.length > 0 && (
                    <p className="mt-0.5 text-[9.5px] leading-[1.25] text-black">
                      {metaParts.join(" · ")}
                    </p>
                  )}
                  {serials.length > 0 && (
                    <p className="mt-0.5 font-mono text-[9px] text-black">
                      {serials.map((s) => `#${s}`).join("  ")}
                    </p>
                  )}
                </td>
                <td className="py-2 text-center align-top text-[11px] font-semibold tabular-nums">
                  {item.quantity}
                </td>
                <td className="py-2 text-right align-top text-[11px] font-semibold whitespace-nowrap tabular-nums">
                  {formatPrice(item.lineTotal)}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>

      {/* 4. Totals & Payment Summary */}
      <div className="space-y-1 border-t border-dashed border-black pt-2 text-[10.5px]">
        <div className="flex justify-between">
          <span>Subtotal</span>
          <span className="font-semibold tabular-nums">
            {formatPrice(order.subtotal)}
          </span>
        </div>
        {order.discountAmount > 0 && (
          <div className="flex justify-between">
            <span>Discount</span>
            <span className="font-semibold tabular-nums">
              -{formatPrice(order.discountAmount)}
            </span>
          </div>
        )}
        {order.vatAmount > 0 && (
          <div className="flex justify-between">
            <span>VAT</span>
            <span className="font-semibold tabular-nums">
              {formatPrice(order.vatAmount)}
            </span>
          </div>
        )}
      </div>

      {/* Highlighted Grand Total Bar */}
      <div className="my-2 flex items-baseline justify-between border-y-[1.5px] border-black py-2">
        <span className="text-[14px] font-bold tracking-[0.06em]">TOTAL</span>
        <span className="text-[16px] font-bold tabular-nums">
          {formatPrice(order.total)}
        </span>
      </div>

      {/* Payment Rows */}
      <div className="space-y-1 border-b border-dashed border-black pb-2.5 text-[10.5px]">
        <div className="flex justify-between">
          <span>Paid ({formatPaymentLabel(order.paymentMethod)})</span>
          <span className="font-semibold tabular-nums">
            {formatPrice(order.paidAmount)}
          </span>
        </div>
        {order.paymentMethod === "SPLIT" && order.paymentSplit && (
          <div className="space-y-0.5 pl-3 text-[9.5px]">
            {Object.entries(order.paymentSplit)
              .filter(([, amt]) => Number(amt) > 0)
              .map(([k, amt]) => (
                <div key={k} className="flex justify-between">
                  <span>{formatPaymentLabel(k)}</span>
                  <span className="tabular-nums">
                    {formatPrice(Number(amt))}
                  </span>
                </div>
              ))}
          </div>
        )}
        {order.changeAmount > 0 && (
          <div className="flex justify-between font-semibold">
            <span>Change</span>
            <span className="tabular-nums">
              {formatPrice(order.changeAmount)}
            </span>
          </div>
        )}
      </div>

      {/* 5. Dynamic Policy Footer + Scannable Invoice Barcode */}
      <div className="pt-3 text-center">
        <p className="text-[10px] leading-relaxed text-black">{policyText}</p>
        <div className="mt-3 flex flex-col items-center">
          <BarcodeSvg
            value={order.invoiceNo}
            height={34}
            width={1.25}
            displayValue={false}
          />
          <p className="mt-1 font-mono text-[10px] font-semibold tracking-[0.06em] text-black">
            #{order.invoiceNo}
          </p>
        </div>
        {showClosing && (
          <p className="mt-2.5 text-[9.5px] font-semibold tracking-[0.12em] text-black uppercase">
            THANK YOU FOR SHOPPING WITH DREEVV
          </p>
        )}
      </div>
    </div>
  );
}

export function ThermalReceiptModal({
  order,
  receiptFooter,
  onClose,
}: {
  order: ReceiptOrderData;
  receiptFooter: string;
  onClose: () => void;
}) {
  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Receipt Preview · 80mm"
      className="fixed inset-0 z-[70] flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="flex max-h-[92dvh] w-full max-w-[380px] flex-col overflow-hidden rounded-2xl bg-white shadow-2xl"
      >
        {/* Clean Modal Header */}
        <div className="flex items-center justify-between border-b border-[#ECEEF2] px-4 py-3">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="h-4.5 w-4.5 text-emerald-600" />
            <span className="font-sans text-[13px] font-semibold text-[#111111]">
              Receipt Preview · 80mm
            </span>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close receipt preview"
            className="flex h-8 w-8 items-center justify-center rounded-full text-[#6B7280] transition-colors hover:bg-[#F4F4F5] hover:text-[#111111]"
          >
            <X className="h-4 w-4" strokeWidth={2} />
          </button>
        </div>

        {/* Realistic 80mm Paper Well */}
        <div className="overflow-y-auto bg-[#F4F4F5] px-4 py-5">
          <BoutiqueReceiptPaper order={order} receiptFooter={receiptFooter} />
        </div>

        {/* Modal Action Footer */}
        <div className="flex items-center gap-2 border-t border-[#ECEEF2] bg-white p-3">
          <button
            type="button"
            onClick={() => printThermalReceiptInIframe(order, receiptFooter)}
            className="inline-flex h-11 flex-1 items-center justify-center gap-2 rounded-xl bg-[#111111] px-4 font-sans text-[13px] font-semibold text-white transition-colors hover:bg-[#E11D2E]"
          >
            <Printer className="h-4 w-4" strokeWidth={2} />
            <span>Print Receipt</span>
          </button>
          <button
            type="button"
            onClick={onClose}
            className="inline-flex h-11 items-center justify-center rounded-xl border border-[#ECEEF2] bg-[#F6F7F9] px-4 font-sans text-[13px] font-medium text-[#111111] transition-colors hover:border-[#111111] hover:bg-white"
          >
            New Sale
          </button>
        </div>
      </div>
    </div>
  );
}
