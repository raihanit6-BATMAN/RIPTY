import JsBarcode from "jsbarcode";
import { formatPrice } from "@/src/config/store";
import {
  getCleanStickerSize,
  type PrintableSticker,
} from "@/src/components/admin/StickerLabel";

export type PrinterMode = "38x25" | "40x30" | "50x30";
export type PageSizeMode = "auto" | "exact";

export interface StickerPrintCalibration {
  /** Horizontal shift in mm (-5 to +5) to compensate for thermal printhead alignment */
  offsetXmm: number;
  /** Vertical shift in mm (-5 to +5) to compensate for gap sensor alignment */
  offsetYmm: number;
  /** Rotate sticker content 90deg for printers that feed labels sideways */
  rotate90: boolean;
  /**
   * "auto" (recommended on Windows Chrome/Edge): omits CSS @page size so Chrome uses the
   * thermal driver's Portrait label paper size and NEVER auto-rotates 38x25mm into Landscape.
   * "exact": emits explicit `@page { size: Wmm Hmm; margin: 0; }`.
   */
  pageSizeMode: PageSizeMode;
}

export const DEFAULT_STICKER_CALIBRATION: StickerPrintCalibration = {
  offsetXmm: 0,
  offsetYmm: 0,
  rotate90: false,
  pageSizeMode: "auto",
};

interface StickerDimensions {
  widthMm: number;
  heightMm: number;
  safeHeightMm: number;
  padYmm: number;
  padXmm: number;
  logoHeightMm: number;
  logoMaxWidthMm: number;
  namePt: number;
  sizePt: number;
  pricePt: number;
  svgHeightMm: number;
  serialPt: number;
  barcodeWidth: number;
  barcodeHeight: number;
  barcodeMarginX: number;
}

const STICKER_SPECS: Record<PrinterMode, StickerDimensions> = {
  "38x25": {
    widthMm: 38,
    heightMm: 25,
    safeHeightMm: 24.2,
    padYmm: 1.1,
    padXmm: 1.8,
    logoHeightMm: 2.1,
    logoMaxWidthMm: 22,
    namePt: 5.8,
    sizePt: 6,
    pricePt: 6.8,
    svgHeightMm: 6.4,
    serialPt: 5.8,
    barcodeWidth: 1.5,
    barcodeHeight: 24,
    barcodeMarginX: 8,
  },
  "40x30": {
    widthMm: 40,
    heightMm: 30,
    safeHeightMm: 29.2,
    padYmm: 1.3,
    padXmm: 1.8,
    logoHeightMm: 2.3,
    logoMaxWidthMm: 25,
    namePt: 6.4,
    sizePt: 6.6,
    pricePt: 7.4,
    svgHeightMm: 7.8,
    serialPt: 6.2,
    barcodeWidth: 1.6,
    barcodeHeight: 28,
    barcodeMarginX: 8,
  },
  "50x30": {
    widthMm: 50,
    heightMm: 30,
    safeHeightMm: 29.2,
    padYmm: 1.3,
    padXmm: 2.2,
    logoHeightMm: 2.6,
    logoMaxWidthMm: 30,
    namePt: 7,
    sizePt: 7,
    pricePt: 8.2,
    svgHeightMm: 8.2,
    serialPt: 6.8,
    barcodeWidth: 1.8,
    barcodeHeight: 32,
    barcodeMarginX: 10,
  },
};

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
  svg.setAttribute("preserveAspectRatio", "none");
  svg.setAttribute(
    "style",
    "display:block;width:100%;max-width:100%;height:100%;max-height:100%;"
  );
  return svg.outerHTML;
}

/**
 * Universal thermal roll sticker printer via an isolated off-screen iframe.
 * Designed for single-column rolls (38x25mm, 40x30mm, 50x30mm) across any thermal
 * label printer (Xprinter, Rongta, TSC, Zebra, Gprinter, Bixolon, etc.) without
 * Chromium's 90deg auto-landscape rotation or sub-pixel page-break drift.
 */
export function printStickersInIframe({
  stickers,
  printerMode,
  showPrice,
  calibration = DEFAULT_STICKER_CALIBRATION,
}: {
  stickers: PrintableSticker[];
  printerMode: PrinterMode;
  showPrice: boolean;
  calibration?: StickerPrintCalibration;
}) {
  if (typeof window === "undefined" || stickers.length === 0) return;

  const spec = STICKER_SPECS[printerMode] ?? STICKER_SPECS["38x25"];
  const logoUrl = `${window.location.origin}/images/dreevv-logo-black.png`;

  const barcodeOpts = {
    width: spec.barcodeWidth,
    height: spec.barcodeHeight,
    marginLeft: spec.barcodeMarginX,
    marginRight: spec.barcodeMarginX,
  };

  const stickerHtml = stickers
    .map((s) => {
      const svgMarkup = renderBarcodeSvgMarkup(s.barcode, barcodeOpts);
      const cleanSize = getCleanStickerSize(s);

      return `
        <div class="sticker-page">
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
        </div>
      `;
    })
    .join("");

  const pageW = calibration.rotate90 ? spec.heightMm : spec.widthMm;
  const pageH = calibration.rotate90 ? spec.widthMm : spec.heightMm;
  const safePageH = calibration.rotate90 ? spec.widthMm - 0.8 : spec.safeHeightMm;
  const offsetX = Number.isFinite(calibration.offsetXmm) ? calibration.offsetXmm : 0;
  const offsetY = Number.isFinite(calibration.offsetYmm) ? calibration.offsetYmm : 0;

  // CRITICAL: "auto" omits `@page { size: Wmm Hmm }` so Chrome on Windows does NOT
  // force-rotate width>height thermal labels 90deg into Landscape!
  const atPageRule =
    calibration.pageSizeMode === "exact"
      ? `@page { size: ${pageW}mm ${pageH}mm; margin: 0; }`
      : `@page { margin: 0; }`;

  const innerTransform = calibration.rotate90
    ? `translate(${offsetX}mm, ${offsetY}mm) rotate(90deg)`
    : `translate(${offsetX}mm, ${offsetY}mm)`;

  const pageCss = `
    ${atPageRule}
    html, body {
      margin: 0 !important;
      padding: 0 !important;
      width: ${pageW}mm;
      background: #FFFFFF;
      -webkit-print-color-adjust: exact;
      print-color-adjust: exact;
    }
    .sheet {
      display: block;
      margin: 0;
      padding: 0;
      width: ${pageW}mm;
    }
    .sticker-page {
      position: relative;
      width: ${pageW}mm;
      height: ${safePageH}mm;
      margin: 0;
      padding: 0;
      overflow: hidden;
      display: flex;
      align-items: center;
      justify-content: center;
      background: #FFFFFF;
      page-break-after: always;
      break-after: page;
      page-break-inside: avoid;
      break-inside: avoid;
    }
    .sticker-page:last-child {
      page-break-after: auto;
      break-after: auto;
    }
    .sticker {
      width: ${spec.widthMm - 0.6}mm;
      height: ${spec.safeHeightMm}mm;
      padding: ${spec.padYmm}mm ${spec.padXmm}mm;
      display: flex;
      flex-direction: column;
      justify-content: space-between;
      align-items: center;
      text-align: center;
      overflow: hidden;
      box-sizing: border-box;
      background: #FFFFFF;
      transform: ${innerTransform};
      transform-origin: center center;
    }
    .top { width: 100%; min-width: 0; }
    .brand-logo {
      display: block;
      height: ${spec.logoHeightMm}mm;
      width: auto;
      max-width: ${spec.logoMaxWidthMm}mm;
      margin: 0 auto;
      object-fit: contain;
    }
    .name {
      font-size: ${spec.namePt}pt;
      font-weight: 700;
      line-height: 1.12;
      margin-top: 0.4mm;
      display: -webkit-box;
      -webkit-line-clamp: 2;
      -webkit-box-orient: vertical;
      overflow: hidden;
      max-width: 100%;
      word-break: break-word;
    }
    .size {
      font-size: ${spec.sizePt}pt;
      font-weight: 800;
      text-transform: uppercase;
      line-height: 1;
      margin-top: 0.35mm;
    }
    .price {
      font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
      font-size: ${spec.pricePt}pt;
      font-weight: 900;
      line-height: 1;
      margin: 0.25mm 0 0.2mm;
    }
    .barcode-wrap {
      width: 100%;
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: flex-end;
    }
    .svg-box {
      width: 100%;
      height: ${spec.svgHeightMm}mm;
      display: flex;
      align-items: center;
      justify-content: center;
    }
    .serial {
      font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
      font-size: ${spec.serialPt}pt;
      font-weight: 700;
      letter-spacing: 0.05em;
      line-height: 1;
      margin-top: 0.2mm;
    }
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
  iframe.style.left = "-9999px";
  iframe.style.top = "0";
  iframe.style.width = `${pageW}mm`;
  iframe.style.height = `${pageH}mm`;
  iframe.style.border = "0";
  iframe.style.visibility = "hidden";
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
