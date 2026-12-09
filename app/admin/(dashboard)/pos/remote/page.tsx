"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { ArrowLeft, CheckCircle2, Smartphone } from "lucide-react";
import { CameraBarcodeScannerModal } from "@/src/components/admin/CameraBarcodeScannerModal";

export default function RemotePhoneScannerPage() {
  const [pairCode, setPairCode] = useState("");
  const [lastSent, setLastSent] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const id = window.setTimeout(() => {
      const params = new URLSearchParams(window.location.search);
      const code = params.get("code")?.trim();
      if (code) setPairCode(code);
    }, 0);
    return () => window.clearTimeout(id);
  }, []);

  const handleDetected = useCallback(
    async (barcode: string) => {
      if (!pairCode.trim()) {
        setError("Enter the 4-digit pairing code shown on the laptop POS.");
        return;
      }
      setError(null);
      try {
        const res = await fetch("/api/admin/pos/remote", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ pairCode: pairCode.trim(), barcode }),
        });
        if (res.ok) {
          setLastSent(barcode);
          window.setTimeout(() => setLastSent(null), 2200);
        } else {
          const data = await res.json();
          setError(data.error || "Failed to send scan");
        }
      } catch {
        setError("Network error while sending barcode");
      }
    },
    [pairCode]
  );

  return (
    <div className="mx-auto max-w-md space-y-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Link
            href="/admin/pos"
            className="flex h-9 w-9 items-center justify-center rounded-full border border-[#ECEEF2] bg-white text-[#111111] hover:border-[#111111]"
            aria-label="Back to POS"
          >
            <ArrowLeft className="h-4 w-4" />
          </Link>
          <div>
            <span className="inline-block rounded-full bg-[#FFF1F2] px-2.5 py-0.5 font-mono text-[9px] font-bold tracking-[0.14em] text-[#E11D2E] uppercase">
              Wireless Counter Sync
            </span>
            <h2 className="mt-0.5 font-sans text-lg font-bold text-[#111111]">
              Phone Barcode Scanner
            </h2>
          </div>
        </div>
        <div className="flex h-9 w-9 items-center justify-center rounded-full bg-[#F6F7F9] text-[#E11D2E]">
          <Smartphone className="h-4.5 w-4.5" />
        </div>
      </div>

      <div className="rounded-2xl border border-[#ECEEF2] bg-white p-4">
        <label className="block">
          <span className="mb-1.5 block font-sans text-xs font-semibold text-[#6B7280]">
            4-Digit Laptop Pairing Code
          </span>
          <input
            type="text"
            inputMode="numeric"
            maxLength={12}
            value={pairCode}
            onChange={(e) => setPairCode(e.target.value)}
            placeholder="e.g. 4829"
            className="h-12 w-full rounded-2xl border border-[#ECEEF2] bg-[#F6F7F9] px-4 text-center font-mono text-2xl font-black tracking-[0.28em] text-[#111111] focus:border-[#E11D2E] focus:bg-white focus:outline-none"
          />
        </label>

        {lastSent && (
          <div className="mt-3 flex items-center justify-center gap-1.5 rounded-full bg-emerald-50 py-2 font-sans text-xs font-semibold text-emerald-700">
            <CheckCircle2 className="h-4 w-4" />
            <span>Sent to PC Counter ✓ ({lastSent})</span>
          </div>
        )}

        {error && (
          <p className="mt-3 rounded-2xl bg-[#FFF1F2] px-3 py-2 text-center font-sans text-xs font-medium text-[#C81626]">
            {error}
          </p>
        )}
      </div>

      <div className="rounded-3xl border border-[#ECEEF2] bg-white p-4">
        <CameraBarcodeScannerModal
          inline
          readerId="dreevv-remote-phone-reader"
          onDetected={(code) => {
            void handleDetected(code);
          }}
        />
      </div>
    </div>
  );
}
