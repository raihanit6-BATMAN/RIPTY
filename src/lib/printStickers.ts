import JsBarcode from "jsbarcode";
import { formatPrice } from "@/src/config/store";
import {
  getCleanStickerSize,
  type PrintableSticker,
} from "@/src/components/admin/StickerLabel";

export type PrinterMode = "38x25" | "50x30";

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
 * Prints thermal roll stickers via an isolated hidden iframe with standalone HTML + inline Code-128 SVGs.
 * Layout: DREEVV -> Full Product Name (up to 2 lines) -> Left Size + Centered Price -> Bottom Code-128 Barcode + Serial.
 */
export function printStickersInIframe({
  stickers,
  printerMode,
  showPrice,
}: {
  stickers: PrintableSticker[];
  printerMode: PrinterMode;
  showPrice: boolean;
}) {
  if (typeof window === "undefined" || stickers.length === 0) return;

  const isSmallThermal = printerMode === "38x25";
  const logoUrl = `${window.location.origin}/images/dreevv-logo-black.png`;

  const barcodeOpts = isSmallThermal
    ? { width: 1.5, height: 24, marginLeft: 8, marginRight: 8 }
    : { width: 1.8, height: 32, marginLeft: 10, marginRight: 10 };

  const stickerHtml = stickers
    .map((s) => {
      const svgMarkup = renderBarcodeSvgMarkup(s.barcode, barcodeOpts);
      const cleanSize = getCleanStickerSize(s);

      return `
        <div class="sticker">
          <div class="top">
            <img class="brand-logo" src="${escapeHtml(logoUrl)}" alt="DREEVV" />
            <div class="name">${escapeHtml(s.productName)}</div>
            ${cleanSize ? `<div class="size">${escapeHtml(cleanSize)}</div>` : ""}
          </div>
          ${showPrice ? `<div class="price">${escapeHtml(formatPrice(s.regularPrice))}</div>` : ""}
          <div class="barcode-wrap">
            <div class="svg-box">${svgMarkup}</div>
            <div class="serial">${escapeHtml(s.barcode)}</div>
          </div>
        </div>
      `;
    })
    .join("");

  const pageCss = isSmallThermal
    ? `
      @page { size: 38mm 25mm; margin: 0; }
      body { margin: 0; padding: 0; background: #FFFFFF; }
      .sheet { display: block; margin: 0; padding: 0; }
      .sticker {
        width: 38mm;
        height: 25mm;
        padding: 1mm 1.4mm;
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
      .brand-logo { display: block; height: 2.1mm; width: auto; max-width: 24mm; margin: 0 auto; object-fit: contain; }
      .name {
        font-size: 5.8pt;
        font-weight: 700;
        line-height: 1.12;
        margin-top: 0.4mm;
        display: -webkit-box;
        -webkit-line-clamp: 2;
        -webkit-box-orient: vertical;
        overflow: hidden;
        max-width: 100%;
      }
      .size { font-size: 6pt; font-weight: 800; text-transform: uppercase; line-height: 1; margin-top: 0.35mm; }
      .price { font-family: ui-monospace, SFMono-Regular, Menlo, monospace; font-size: 6.8pt; font-weight: 900; line-height: 1; margin: 0.3mm 0 0.25mm; }
      .barcode-wrap { width: 100%; display: flex; flex-direction: column; align-items: center; justify-content: flex-end; }
      .svg-box { width: 100%; height: 6.8mm; display: flex; align-items: center; justify-content: center; }
      .serial { font-family: ui-monospace, SFMono-Regular, Menlo, monospace; font-size: 5.8pt; font-weight: 700; letter-spacing: 0.05em; line-height: 1; margin-top: 0.2mm; }
    `
    : `
      @page { size: 50mm 30mm; margin: 0; }
      body { margin: 0; padding: 0; background: #FFFFFF; }
      .sheet { display: block; margin: 0; padding: 0; }
      .sticker {
        width: 50mm;
        height: 30mm;
        padding: 1.2mm 1.8mm;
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
      .brand-logo { display: block; height: 2.6mm; width: auto; max-width: 30mm; margin: 0 auto; object-fit: contain; }
      .name {
        font-size: 7pt;
        font-weight: 700;
        line-height: 1.14;
        margin-top: 0.5mm;
        display: -webkit-box;
        -webkit-line-clamp: 2;
        -webkit-box-orient: vertical;
        overflow: hidden;
        max-width: 100%;
      }
      .size { font-size: 7pt; font-weight: 800; text-transform: uppercase; line-height: 1; margin-top: 0.45mm; }
      .price { font-family: ui-monospace, SFMono-Regular, Menlo, monospace; font-size: 8.2pt; font-weight: 900; line-height: 1; margin: 0.4mm 0 0.35mm; }
      .barcode-wrap { width: 100%; display: flex; flex-direction: column; align-items: center; justify-content: flex-end; }
      .svg-box { width: 100%; height: 8.4mm; display: flex; align-items: center; justify-content: center; }
      .serial { font-family: ui-monospace, SFMono-Regular, Menlo, monospace; font-size: 6.8pt; font-weight: 700; letter-spacing: 0.05em; line-height: 1; margin-top: 0.25mm; }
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
