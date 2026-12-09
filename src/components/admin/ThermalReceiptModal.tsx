"use client";

import { Printer, X } from "lucide-react";
import { formatPrice } from "@/src/config/store";
import { BarcodeSvg } from "@/src/components/admin/BarcodeSvg";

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
    quantity: number;
    unitPrice: number;
    lineTotal: number;
  }[];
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
      aria-label="80mm Thermal Receipt"
      className="fixed inset-0 z-[60] flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs"
    >
      <style>{`
        @media print {
          body * { visibility: hidden !important; }
          #dreevv-thermal-receipt, #dreevv-thermal-receipt * { visibility: visible !important; }
          #dreevv-thermal-receipt {
            position: fixed !important;
            left: 0 !important;
            top: 0 !important;
            width: 80mm !important;
            margin: 0 !important;
            padding: 4mm !important;
            box-shadow: none !important;
            border: none !important;
          }
          @page { size: 80mm auto; margin: 0; }
        }
      `}</style>

      <div className="flex max-h-[90dvh] w-full max-w-sm flex-col overflow-hidden bg-white shadow-2xl">
        <div className="flex items-center justify-between border-b border-neutral-200 px-4 py-3 print:hidden">
          <span className="font-mono text-xs font-bold tracking-[0.12em] uppercase">
            80mm Thermal Receipt
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 bg-[#0A0A0A] px-3 py-1.5 font-mono text-[10px] font-bold tracking-[0.12em] text-white uppercase hover:bg-[#E11D2E]"
            >
              <Printer className="h-3.5 w-3.5" strokeWidth={2} />
              <span>Print Receipt</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close receipt"
              className="flex h-8 w-8 items-center justify-center rounded-full text-neutral-600 hover:bg-neutral-100"
            >
              <X className="h-4 w-4" strokeWidth={2} />
            </button>
          </div>
        </div>

        <div className="overflow-y-auto bg-neutral-100 p-4">
          <div
            id="dreevv-thermal-receipt"
            className="mx-auto w-[80mm] bg-white p-4 font-mono text-[11px] leading-snug text-black shadow-sm"
          >
            <div className="border-b border-dashed border-black pb-2.5 text-center">
              <p className="text-lg font-black tracking-[0.16em] uppercase">
                DREEVV
              </p>
              <p className="text-[10px]">Dhaka Studio Showroom</p>
              <p className="mt-1 text-[10px] font-bold">{order.invoiceNo}</p>
              <p className="text-[9px]">
                {new Date(order.createdAt).toLocaleString()}
              </p>
              {order.adminUser?.name && (
                <p className="text-[9px]">Staff: {order.adminUser.name}</p>
              )}
              {(order.customerName || order.customerPhone) && (
                <p className="mt-0.5 text-[9px]">
                  Customer: {order.customerName || "Walk-in"}{" "}
                  {order.customerPhone ? `(${order.customerPhone})` : ""}
                </p>
              )}
            </div>

            <div className="border-b border-dashed border-black py-2">
              {order.items.map((item) => (
                <div key={item.id} className="mb-1.5 last:mb-0">
                  <div className="flex justify-between gap-2 font-bold">
                    <span className="truncate">{item.productName}</span>
                    <span className="shrink-0 tabular-nums">
                      {formatPrice(item.lineTotal)}
                    </span>
                  </div>
                  <div className="flex justify-between text-[9px] text-neutral-700">
                    <span>
                      {item.variantLabel} × {item.quantity}
                    </span>
                    <span className="tabular-nums">
                      @{formatPrice(item.unitPrice)}
                    </span>
                  </div>
                </div>
              ))}
            </div>

            <div className="space-y-0.5 border-b border-dashed border-black py-2 text-[10px]">
              <div className="flex justify-between">
                <span>Subtotal</span>
                <span className="tabular-nums">
                  {formatPrice(order.subtotal)}
                </span>
              </div>
              {order.discountAmount > 0 && (
                <div className="flex justify-between">
                  <span>Discount</span>
                  <span className="tabular-nums">
                    -{formatPrice(order.discountAmount)}
                  </span>
                </div>
              )}
              {order.vatAmount > 0 && (
                <div className="flex justify-between">
                  <span>VAT</span>
                  <span className="tabular-nums">
                    {formatPrice(order.vatAmount)}
                  </span>
                </div>
              )}
              <div className="flex justify-between pt-1 text-xs font-black">
                <span>GRAND TOTAL</span>
                <span className="tabular-nums">{formatPrice(order.total)}</span>
              </div>
            </div>

            <div className="space-y-0.5 border-b border-dashed border-black py-2 text-[10px]">
              <div className="flex justify-between">
                <span>Payment</span>
                <span className="font-bold">{order.paymentMethod}</span>
              </div>
              {order.paymentMethod === "SPLIT" && order.paymentSplit && (
                <div className="pl-2 text-[9px]">
                  {Object.entries(order.paymentSplit)
                    .filter(([, amt]) => Number(amt) > 0)
                    .map(([k, amt]) => (
                      <div key={k} className="flex justify-between">
                        <span>{k}</span>
                        <span>{formatPrice(Number(amt))}</span>
                      </div>
                    ))}
                </div>
              )}
              <div className="flex justify-between">
                <span>Paid</span>
                <span className="tabular-nums">
                  {formatPrice(order.paidAmount)}
                </span>
              </div>
              {order.changeAmount > 0 && (
                <div className="flex justify-between font-bold">
                  <span>Change Return</span>
                  <span className="tabular-nums">
                    {formatPrice(order.changeAmount)}
                  </span>
                </div>
              )}
              {order.note && (
                <p className="pt-1 text-[9px] text-neutral-700">{order.note}</p>
              )}
            </div>

            <div className="pt-2.5 text-center">
              <p className="text-[9px] leading-snug">{receiptFooter}</p>
              <div className="mt-2 flex justify-center">
                <BarcodeSvg
                  value={order.invoiceNo}
                  height={28}
                  width={1.1}
                  fontSize={9}
                />
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
