"use client";

import { useEffect, useRef } from "react";
import JsBarcode from "jsbarcode";

interface BarcodeSvgProps {
  value: string;
  height?: number;
  width?: number;
  displayValue?: boolean;
  fontSize?: number;
  className?: string;
}

export function BarcodeSvg({
  value,
  height = 36,
  width = 1.35,
  displayValue = true,
  fontSize = 10,
  className = "",
}: BarcodeSvgProps) {
  const svgRef = useRef<SVGSVGElement>(null);

  useEffect(() => {
    if (!svgRef.current || !value) return;
    try {
      JsBarcode(svgRef.current, value, {
        format: "CODE128",
        width,
        height,
        displayValue,
        fontSize,
        margin: 2,
        background: "#FFFFFF",
        lineColor: "#000000",
      });
    } catch {
      // Ignore invalid barcode characters
    }
  }, [value, height, width, displayValue, fontSize]);

  return <svg ref={svgRef} className={className} />;
}
