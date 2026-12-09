"use client";

import { useEffect, useRef } from "react";

/**
 * Always-on hands-free USB / Bluetooth HID barcode scanner listener.
 * Detects rapid scanner keystroke bursts (< 55ms between chars, >= 6 chars + Enter)
 * globally at window level WITHOUT requiring any focused input, while cleanly
 * ignoring normal typing inside form inputs, textareas, and selects.
 */
export function GlobalScannerListener({
  onScan,
  enabled = true,
}: {
  onScan: (code: string) => void;
  enabled?: boolean;
}) {
  const bufferRef = useRef("");
  const lastKeyTimeRef = useRef(0);

  useEffect(() => {
    if (!enabled) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const tag = target?.tagName?.toLowerCase();
      if (
        tag === "input" ||
        tag === "textarea" ||
        tag === "select" ||
        target?.isContentEditable
      ) {
        return;
      }

      const now = performance.now();
      const delta = now - lastKeyTimeRef.current;

      if (e.key === "Enter") {
        const code = bufferRef.current.trim();
        bufferRef.current = "";
        if (code.length >= 6 && delta < 120) {
          e.preventDefault();
          onScan(code);
        }
        return;
      }

      if (e.key.length === 1 && !e.ctrlKey && !e.metaKey && !e.altKey) {
        if (delta > 55 && bufferRef.current.length > 0) {
          bufferRef.current = "";
        }
        bufferRef.current += e.key;
        lastKeyTimeRef.current = now;
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [onScan, enabled]);

  return null;
}
