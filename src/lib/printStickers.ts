import JsBarcode from "jsbarcode";
import { formatPrice } from "@/src/config/store";
import type { PrintableSticker } from "@/src/components/admin/StickerLabel";

export type PrinterMode = "a4" | "38x25" | "50x30";
export type A4Cols = 4 | 5;

function escapeHtml(raw: string): string {
  return raw
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function renderBarcodeSvgMarkup(
  barcode: string,
  options: { width: number; height: number; marginLeft: number; marginRight: number }
): string {
  const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  svg.setAttribute("shape-rendering", "crispEdges");
  JsBarcode(svg, barcode, {
    format: "CODE128",
    width: options.width,
    height: options.height,
    margin: 0,
    marginTop: 0,
    marginBottom: 0,
    marginLeft: options.marginLeft,
    marginRight: options.marginRight,
    displayValue: false,
    background: "#FFFFFF",
    lineColor: "#000000",
  });
  svg.removeAttribute("width");
  svg.removeAttribute("height");
  svg.setAttribute(
    "style",
    "display:block;width:100%;max-width:100%;height:100%;max-height:100%;"
  );
  return svg.outerHTML;
}

/**
 * Prints stickers via an isolated hidden iframe with standalone HTML + inline Code-128 SVGs.
 * Completely avoids clipping from the admin app shell's fixed/overflow-hidden layout.
 */
export function printStickersInIframe({
  stickers,
  printerMode,
  a4Cols,
  showPrice,
}: {
  stickers: PrintableSticker[];
  printerMode: PrinterMode;
  a4Cols: A4Cols;
  showPrice: boolean;
}) {
  if (typeof window === "undefined" || stickers.length === 0) return;

  const isA4 = printerMode === "a4";
  const isSmallThermal = printerMode === "38x25";

  const barcodeOpts = isA4
    ? { width: 1.8, height: 36, marginLeft: 10, marginRight: 10 }
    : isSmallThermal
      ? { width: 1.5, height: 28, marginLeft: 8, marginRight: 8 }
      : { width: 1.8, height: 36, marginLeft: 10, marginRight: 10 };

  const stickerHtml = stickers
    .map((s) => {
      const svgMarkup = renderBarcodeSvgMarkup(s.barcode, barcodeOpts);
      const priceRow = showPrice
        ? `<div class="mrp">MRP: ${escapeHtml(formatPrice(s.regularPrice))}</div>`
        : "";
      return `
        <div class="sticker">
          <div class="top">
            <div class="brand">DREEVV</div>
            <div class="name">${escapeHtml(s.productName)}</div>
            <div class="variant">${escapeHtml(s.variantLabel)}</div>
          </div>
          <div class="barcode-wrap">
            <div class="svg-box">${svgMarkup}</div>
            <div class="serial">${escapeHtml(s.barcode)}</div>
          </div>
          ${priceRow}
        </div>
      `;
    })
    .join("");

  const pageCss = isA4
    ? `
      @page { size: A4 portrait; margin: 4mm; }
      body {
        margin: 0;
        padding: 0;
        background: #FFFFFF;
      }
      .sheet {
        display: grid;
        grid-template-columns: repeat(${a4Cols}, 1fr);
        gap: 1.5mm;
        align-content: start;
        width: 100%;
      }
      .sticker {
        height: 27mm;
        padding: 1.3mm 1.5mm;
        border: 0.25mm dashed #D1D5DB;
        display: flex;
        flex-direction: column;
        justify-content: space-between;
        align-items: center;
        text-align: center;
        overflow: hidden;
        box-sizing: border-box;
        break-inside: avoid;
        page-break-inside: avoid;
        background: #FFFFFF;
      }
      .brand { font-size: 7.5pt; font-weight: 900; letter-spacing: 0.04em; line-height: 1; }
      .name { font-size: 6.8pt; font-weight: 700; line-height: 1.15; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; max-width: 100%; margin-top: 0.5mm; }
      .variant { font-size: 6pt; color: #374151; line-height: 1.1; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; max-width: 100%; }
      .barcode-wrap { width: 100%; flex: 1; min-height: 0; display: flex; flex-direction: column; align-items: center; justify-content: center; margin: 0.5mm 0; }
      .svg-box { width: 100%; height: 9.5mm; display: flex; align-items: center; justify-content: center; }
      .serial { font-family: ui-monospace, SFMono-Regular, Menlo, monospace; font-size: 6.8pt; font-weight: 700; letter-spacing: 0.05em; line-height: 1; margin-top: 0.4mm; }
      .mrp { font-family: ui-monospace, SFMono-Regular, Menlo, monospace; font-size: 7.5pt; font-weight: 900; line-height: 1; white-space: nowrap; }
    `
    : isSmallThermal
      ? `
        @page { size: 38mm 25mm; margin: 0; }
        body { margin: 0; padding: 0; background: #FFFFFF; }
        .sheet { display: block; margin: 0; padding: 0; }
        .sticker {
          width: 38mm;
          height: 25mm;
          padding: 1.1mm 1.4mm;
          display: flex;
          flex-direction: column;
          justify-content: space-between;
          align-items: center;
          text-align: center;
          overflow: hidden;
          box-sizing: border-box;
          page-break-after: always;
          break-after: page;
          background: #FFFFFF;
        }
        .sticker:last-child { page-break-after: auto; break-after: auto; }
        .brand { font-size: 7pt; font-weight: 900; letter-spacing: 0.04em; line-height: 1; }
        .name { font-size: 6.2pt; font-weight: 700; line-height: 1.1; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; max-width: 100%; margin-top: 0.3mm; }
        .variant { font-size: 5.5pt; color: #374151; line-height: 1.05; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; max-width: 100%; }
        .barcode-wrap { width: 100%; flex: 1; min-height: 0; display: flex; flex-direction: column; align-items: center; justify-content: center; margin: 0.4mm 0; }
        .svg-box { width: 100%; height: 8.5mm; display: flex; align-items: center; justify-content: center; }
        .serial { font-family: ui-monospace, SFMono-Regular, Menlo, monospace; font-size: 6.5pt; font-weight: 700; letter-spacing: 0.05em; line-height: 1; margin-top: 0.3mm; }
        .mrp { font-family: ui-monospace, SFMono-Regular, Menlo, monospace; font-size: 7.2pt; font-weight: 900; line-height: 1; white-space: nowrap; }
      `
      : `
        @page { size: 50mm 30mm; margin: 0; }
        body { margin: 0; padding: 0; background: #FFFFFF; }
        .sheet { display: block; margin: 0; padding: 0; }
        .sticker {
          width: 50mm;
          height: 30mm;
          padding: 1.4mm 1.8mm;
          display: flex;
          flex-direction: column;
          justify-content: space-between;
          align-items: center;
          text-align: center;
          overflow: hidden;
          box-sizing: border-box;
          page-break-after: always;
          break-after: page;
          background: #FFFFFF;
        }
        .sticker:last-child { page-break-after: auto; break-after: auto; }
        .brand { font-size: 8.5pt; font-weight: 900; letter-spacing: 0.04em; line-height: 1; }
        .name { font-size: 7.5pt; font-weight: 700; line-height: 1.15; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; max-width: 100%; margin-top: 0.4mm; }
        .variant { font-size: 6.5pt; color: #374151; line-height: 1.1; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; max-width: 100%; }
        .barcode-wrap { width: 100%; flex: 1; min-height: 0; display: flex; flex-direction: column; align-items: center; justify-content: center; margin: 0.5mm 0; }
        .svg-box { width: 100%; height: 10.5mm; display: flex; align-items: center; justify-content: center; }
        .serial { font-family: ui-monospace, SFMono-Regular, Menlo, monospace; font-size: 7.5pt; font-weight: 700; letter-spacing: 0.05em; line-height: 1; margin-top: 0.4mm; }
        .mrp { font-family: ui-monospace, SFMono-Regular, Menlo, monospace; font-size: 8.5pt; font-weight: 900; line-height: 1; white-space: nowrap; }
      `;

  const html = `<!DOCTYPE html>
<html>
  <head>
    <meta charset="utf-8" />
    <title>DREEVV Barcode Stickers</title>
    <style>
      * { box-sizing: border-box; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
      html, body {
        font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
        color: #000000;
        background: #FFFFFF;
      }
      .top { width: 100%; min-width: 0; }
      ${pageCss}
    </style>
  </head>
  <body>
    <div class="sheet">${stickerHtml}</div>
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
  window.setTimeout(() => {
    try {
      win.focus();
      win.print();
    } finally {
      // Fallback cleanup in case browser does not fire afterprint
      window.setTimeout(cleanup, 60000);
    }
  }, 80);
}
