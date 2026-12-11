import JsBarcode from "jsbarcode";
import { formatPrice } from "@/src/config/store";
import type { ReceiptOrderData } from "@/src/components/admin/ThermalReceiptModal";

export const DEFAULT_RECEIPT_POLICY =
  "Exchange within 7 days with receipt & original tag.";

function escapeHtml(raw: string): string {
  return raw
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

export function formatReceiptDate(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  const datePart = d.toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
  const timePart = d.toLocaleTimeString("en-US", {
    hour: "2-digit",
    minute: "2-digit",
    hour12: true,
  });
  return `${datePart}, ${timePart}`;
}

export function formatPaymentLabel(method: string): string {
  switch (method.toUpperCase()) {
    case "CASH":
      return "Cash";
    case "BKASH":
      return "bKash";
    case "NAGAD":
      return "Nagad";
    case "CARD":
      return "Card";
    case "SPLIT":
      return "Split";
    default:
      return method;
  }
}

export function resolveReceiptPolicy(receiptFooter?: string | null): string {
  const cleaned = receiptFooter?.trim();
  return cleaned && cleaned.length > 0 ? cleaned : DEFAULT_RECEIPT_POLICY;
}

export function shouldShowClosingThanks(policyText: string): boolean {
  return !policyText.toLowerCase().includes("thank you for shopping with dreevv");
}

function renderInvoiceBarcodeSvg(invoiceNo: string): string {
  const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  svg.setAttribute("shape-rendering", "crispEdges");
  JsBarcode(svg, invoiceNo, {
    format: "CODE128",
    width: 1.35,
    height: 36,
    margin: 0,
    marginLeft: 6,
    marginRight: 6,
    displayValue: false,
    background: "#FFFFFF",
    lineColor: "#000000",
  });
  svg.removeAttribute("width");
  svg.removeAttribute("height");
  svg.setAttribute(
    "style",
    "display:block;width:100%;max-width:58mm;height:10mm;margin:0 auto;"
  );
  return svg.outerHTML;
}

/**
 * Prints an 80mm (72mm printable width) thermal receipt via a dedicated hidden iframe.
 * Designed for high-contrast, razor-sharp output on Rongta RP80VI and standard 80mm thermal printers.
 */
export function printThermalReceiptInIframe(
  order: ReceiptOrderData,
  receiptFooter?: string | null
) {
  if (typeof window === "undefined") return;

  const policyText = resolveReceiptPolicy(receiptFooter);
  const showClosing = shouldShowClosingThanks(policyText);
  const formattedDate = formatReceiptDate(order.createdAt);
  const customerLine = [order.customerName, order.customerPhone]
    .filter(Boolean)
    .join(" · ");
  const logoUrl = `${window.location.origin}/images/dreevv-logo-black.png`;
  const barcodeSvg = renderInvoiceBarcodeSvg(order.invoiceNo);

  const itemsHtml = order.items
    .map((item) => {
      const serials = Array.isArray(item.unitBarcodes)
        ? item.unitBarcodes.filter(Boolean)
        : [];
      const metaParts = [
        item.variantLabel,
        item.quantity > 1 ? `${item.quantity} × ${formatPrice(item.unitPrice)}` : "",
      ].filter(Boolean);

      return `
        <tr class="item-row">
          <td class="col-item">
            <div class="item-name">${escapeHtml(item.productName)}</div>
            ${metaParts.length > 0 ? `<div class="item-meta">${escapeHtml(metaParts.join(" · "))}</div>` : ""}
            ${serials.length > 0 ? `<div class="item-serial">${escapeHtml(serials.map((s) => `#${s}`).join("  "))}</div>` : ""}
          </td>
          <td class="col-qty">${item.quantity}</td>
          <td class="col-total">${escapeHtml(formatPrice(item.lineTotal))}</td>
        </tr>
      `;
    })
    .join("");

  const splitRowsHtml =
    order.paymentMethod === "SPLIT" && order.paymentSplit
      ? Object.entries(order.paymentSplit)
          .filter(([, amt]) => Number(amt) > 0)
          .map(
            ([k, amt]) => `
              <div class="row sub-row">
                <span>${escapeHtml(formatPaymentLabel(k))}</span>
                <span class="num">${escapeHtml(formatPrice(Number(amt)))}</span>
              </div>
            `
          )
          .join("")
      : "";

  const html = `<!DOCTYPE html>
<html>
  <head>
    <meta charset="utf-8" />
    <title>DREEVV Receipt ${escapeHtml(order.invoiceNo)}</title>
    <style>
      @page {
        size: 80mm auto;
        margin: 0;
      }
      * {
        box-sizing: border-box;
        -webkit-print-color-adjust: exact;
        print-color-adjust: exact;
      }
      html, body {
        margin: 0;
        padding: 0;
        background: #FFFFFF;
        color: #000000;
        font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Inter, Roboto, Arial, sans-serif;
        font-size: 11px;
        line-height: 1.38;
      }
      body {
        width: 72mm;
        margin: 0 auto;
        padding: 3mm 0 6mm;
      }
      .mono {
        font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
      }
      .num {
        font-variant-numeric: tabular-nums;
      }
      .header {
        text-align: center;
        padding-bottom: 3mm;
      }
      .brand-logo {
        display: block;
        height: 4.8mm;
        width: auto;
        max-width: 50mm;
        margin: 0 auto;
        object-fit: contain;
      }
      .subtitle {
        margin-top: 1.5mm;
        font-size: 9px;
        font-weight: 600;
        letter-spacing: 0.22em;
        text-transform: uppercase;
      }
      .address {
        margin-top: 2mm;
        font-size: 10px;
        line-height: 1.35;
      }
      .contact {
        margin-top: 1mm;
        font-size: 10px;
        font-weight: 600;
      }
      .dashed-block {
        border-top: 1px dashed #000000;
        border-bottom: 1px dashed #000000;
        padding: 2.2mm 0;
        margin-bottom: 2.2mm;
      }
      .row {
        display: flex;
        justify-content: space-between;
        align-items: baseline;
        gap: 2mm;
        font-size: 10.5px;
        margin-bottom: 0.8mm;
      }
      .row:last-child {
        margin-bottom: 0;
      }
      .row .label {
        font-weight: 400;
      }
      .row .val {
        font-weight: 600;
        text-align: right;
      }
      table.items {
        width: 100%;
        border-collapse: collapse;
        margin-bottom: 2mm;
      }
      table.items thead th {
        font-size: 9.5px;
        font-weight: 700;
        letter-spacing: 0.08em;
        text-transform: uppercase;
        padding: 1.2mm 0;
        border-top: 1px solid #000000;
        border-bottom: 1px solid #000000;
      }
      table.items th.col-item, table.items td.col-item {
        text-align: left;
        width: 62%;
        padding-right: 1.5mm;
      }
      table.items th.col-qty, table.items td.col-qty {
        text-align: center;
        width: 12%;
        font-variant-numeric: tabular-nums;
      }
      table.items th.col-total, table.items td.col-total {
        text-align: right;
        width: 26%;
        font-variant-numeric: tabular-nums;
        font-weight: 600;
        white-space: nowrap;
      }
      table.items td {
        vertical-align: top;
        padding: 1.6mm 0;
        border-bottom: 1px dashed #000000;
      }
      table.items tr:last-child td {
        border-bottom: none;
      }
      .item-name {
        font-size: 11px;
        font-weight: 600;
        line-height: 1.25;
      }
      .item-meta {
        margin-top: 0.5mm;
        font-size: 9.5px;
        line-height: 1.25;
      }
      .item-serial {
        margin-top: 0.5mm;
        font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
        font-size: 9px;
      }
      .totals {
        border-top: 1px dashed #000000;
        padding-top: 2mm;
      }
      .grand-total {
        display: flex;
        justify-content: space-between;
        align-items: baseline;
        border-top: 1.5px solid #000000;
        border-bottom: 1.5px solid #000000;
        padding: 2mm 0;
        margin: 1.8mm 0;
      }
      .grand-total .gt-label {
        font-size: 14px;
        font-weight: 700;
        letter-spacing: 0.06em;
      }
      .grand-total .gt-val {
        font-size: 16px;
        font-weight: 700;
        font-variant-numeric: tabular-nums;
      }
      .payment {
        padding-bottom: 2.5mm;
        border-bottom: 1px dashed #000000;
      }
      .sub-row {
        padding-left: 3mm;
        font-size: 9.5px;
      }
      .footer {
        padding-top: 2.8mm;
        text-align: center;
      }
      .policy {
        font-size: 10px;
        line-height: 1.45;
      }
      .barcode-wrap {
        margin-top: 2.8mm;
      }
      .invoice-code {
        margin-top: 1mm;
        font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
        font-size: 10px;
        font-weight: 600;
        letter-spacing: 0.06em;
      }
      .thanks {
        margin-top: 2.5mm;
        font-size: 9.5px;
        font-weight: 600;
        letter-spacing: 0.12em;
        text-transform: uppercase;
      }
    </style>
  </head>
  <body>
    <div class="header">
      <img class="brand-logo" src="${escapeHtml(logoUrl)}" alt="DREEVV" />
      <div class="subtitle">SNEAKERS &amp; STREETWEAR</div>
      <div class="address">
        102/1 Majid Sarani (Beside City Inn Hotel)<br />
        Shib Bari Mor, Khulna-9100
      </div>
      <div class="contact">Tel: 01410-673090 &nbsp;&middot;&nbsp; dreevv.com</div>
    </div>

    <div class="dashed-block">
      <div class="row">
        <span class="label">Invoice</span>
        <span class="val mono">#${escapeHtml(order.invoiceNo)}</span>
      </div>
      <div class="row">
        <span class="label">Date</span>
        <span class="val">${escapeHtml(formattedDate)}</span>
      </div>
      ${
        customerLine
          ? `<div class="row">
              <span class="label">Customer</span>
              <span class="val">${escapeHtml(customerLine)}</span>
            </div>`
          : ""
      }
    </div>

    <table class="items">
      <thead>
        <tr>
          <th class="col-item">ITEM</th>
          <th class="col-qty">QTY</th>
          <th class="col-total">TOTAL</th>
        </tr>
      </thead>
      <tbody>
        ${itemsHtml}
      </tbody>
    </table>

    <div class="totals">
      <div class="row">
        <span class="label">Subtotal</span>
        <span class="val num">${escapeHtml(formatPrice(order.subtotal))}</span>
      </div>
      ${
        order.discountAmount > 0
          ? `<div class="row">
              <span class="label">Discount</span>
              <span class="val num">-${escapeHtml(formatPrice(order.discountAmount))}</span>
            </div>`
          : ""
      }
      ${
        order.vatAmount > 0
          ? `<div class="row">
              <span class="label">VAT</span>
              <span class="val num">${escapeHtml(formatPrice(order.vatAmount))}</span>
            </div>`
          : ""
      }
    </div>

    <div class="grand-total">
      <span class="gt-label">TOTAL</span>
      <span class="gt-val">${escapeHtml(formatPrice(order.total))}</span>
    </div>

    <div class="payment">
      <div class="row">
        <span class="label">Paid (${escapeHtml(formatPaymentLabel(order.paymentMethod))})</span>
        <span class="val num">${escapeHtml(formatPrice(order.paidAmount))}</span>
      </div>
      ${splitRowsHtml}
      ${
        order.changeAmount > 0
          ? `<div class="row">
              <span class="label">Change</span>
              <span class="val num">${escapeHtml(formatPrice(order.changeAmount))}</span>
            </div>`
          : ""
      }
    </div>

    <div class="footer">
      <div class="policy">${escapeHtml(policyText)}</div>
      <div class="barcode-wrap">
        ${barcodeSvg}
        <div class="invoice-code">#${escapeHtml(order.invoiceNo)}</div>
      </div>
      ${showClosing ? `<div class="thanks">THANK YOU FOR SHOPPING WITH DREEVV</div>` : ""}
    </div>
  </body>
</html>`;

  const iframe = document.createElement("iframe");
  iframe.setAttribute("aria-hidden", "true");
  iframe.style.position = "fixed";
  iframe.style.right = "0";
  iframe.style.bottom = "0";
  iframe.style.width = "0";
  iframe.style.height = "0";
  iframe.style.border = "0";
  document.body.appendChild(iframe);

  const cleanup = () => {
    window.setTimeout(() => {
      if (iframe.parentNode) {
        iframe.parentNode.removeChild(iframe);
      }
    }, 300);
  };

  const win = iframe.contentWindow;
  const doc = iframe.contentDocument;
  if (!win || !doc) {
    cleanup();
    return;
  }

  doc.open();
  doc.write(html);
  doc.close();

  win.onafterprint = cleanup;
  const triggerPrint = () => {
    try {
      win.focus();
      win.print();
    } finally {
      window.setTimeout(cleanup, 60000);
    }
  };
  const imgs = Array.from(doc.images);
  if (imgs.length === 0 || imgs.every((img) => img.complete)) {
    window.setTimeout(triggerPrint, 80);
  } else {
    let fired = false;
    const done = () => {
      if (fired) return;
      fired = true;
      window.setTimeout(triggerPrint, 60);
    };
    Promise.all(
      imgs.map(
        (img) =>
          new Promise<void>((res) => {
            if (img.complete) return res();
            img.onload = () => res();
            img.onerror = () => res();
          })
      )
    ).then(done);
    window.setTimeout(done, 800);
  }
}
