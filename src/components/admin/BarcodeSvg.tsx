"use client";

import { useEffect, useRef } from "react";
import JsBarcode from "jsbarcode";

interface BarcodeSvgProps {
  value: string;
  height?: number;
  width?: number;
  margin?: number;
  displayValue?: boolean;
  fontSize?: number;
  className?: string;
}

export function BarcodeSvg({
  value,
  height = 48,
  width = 2,
  margin = 12,
  displayValue = true,
  fontSize = 11,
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
        margin,
        displayValue,
        fontSize,
        background: "#FFFFFF",
        lineColor: "#000000",
      });
    } catch {
      // Ignore invalid barcode characters
    }
  }, [value, height, width, margin, displayValue, fontSize]);

  return (
    <svg
      ref={svgRef}
      shapeRendering="crispEdges"
      className={`max-w-full ${className}`}
    />
  );
}
