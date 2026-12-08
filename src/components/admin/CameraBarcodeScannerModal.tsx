"use client";

import { useEffect, useRef, useState } from "react";
import { X } from "lucide-react";

export function CameraBarcodeScannerModal({
  onDetected,
  onClose,
}: {
  onDetected: (code: string) => void;
  onClose: () => void;
}) {
  const [error, setError] = useState<string | null>(null);
  const stoppedRef = useRef(false);

  useEffect(() => {
    let html5QrCode: {
      stop: () => Promise<void>;
      clear: () => void;
    } | null = null;

    void (async () => {
      try {
        const { Html5Qrcode } = await import("html5-qrcode");
        const scanner = new Html5Qrcode("dreevv-camera-reader");
        html5QrCode = scanner;

        await scanner.start(
          { facingMode: "environment" },
          { fps: 10, qrbox: { width: 250, height: 120 } },
          (decodedText) => {
            if (stoppedRef.current) return;
            stoppedRef.current = true;
            void scanner.stop().catch(() => {});
            onDetected(decodedText);
          },
          () => {}
        );
      } catch {
        setError(
          "Camera permission denied or no camera available on this device."
        );
      }
    })();

    return () => {
      stoppedRef.current = true;
      if (html5QrCode) {
        void html5QrCode
          .stop()
          .then(() => html5QrCode?.clear())
          .catch(() => {});
      }
    };
  }, [onDetected]);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Camera Barcode Scanner"
      className="fixed inset-0 z-[60] flex items-center justify-center bg-black/70 p-4 backdrop-blur-xs"
    >
      <div className="w-full max-w-md overflow-hidden bg-white shadow-2xl">
        <div className="flex items-center justify-between border-b border-neutral-200 px-4 py-3">
          <span className="font-mono text-xs font-bold tracking-[0.12em] uppercase">
            Camera Barcode Scanner
          </span>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close camera scanner"
            className="flex h-8 w-8 items-center justify-center rounded-full text-neutral-600 hover:bg-neutral-100"
          >
            <X className="h-4 w-4" strokeWidth={2} />
          </button>
        </div>

        <div className="p-4">
          {error ? (
            <p className="border border-[#E11D2E]/30 bg-[#FFF5F6] p-3 text-xs text-[#C8102E]">
              {error}
            </p>
          ) : (
            <div
              id="dreevv-camera-reader"
              className="min-h-[260px] w-full overflow-hidden bg-black"
            />
          )}
          <p className="mt-3 text-center font-sans text-xs text-neutral-500">
            Point your camera at any DREEVV Code-128 sticker barcode.
          </p>
        </div>
      </div>
    </div>
  );
}
