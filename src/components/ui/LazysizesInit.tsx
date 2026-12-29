"use client";

import { useEffect } from "react";

declare global {
  interface Window {
    lazySizesConfig?: {
      expand?: number;
      expFactor?: number;
      loadMode?: number;
    };
  }
}

/**
 * Initializes `lazysizes` once on the client with a generous 350px preload margin
 * so off-screen `.lazyload` media unveils smoothly before entering the viewport.
 */
export function LazysizesInit() {
  useEffect(() => {
    window.lazySizesConfig = window.lazySizesConfig || {};
    window.lazySizesConfig.expand = 350;
    window.lazySizesConfig.expFactor = 1.5;
    import("lazysizes").catch(() => {});
  }, []);

  return null;
}
