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
    const params = new URLSearchParams(window.location.search);
    const code = params.get("code")?.trim();
    if (code) setPairCode(code);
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
    <div className="mx-auto max-w-md space-y-5">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <Link
            href="/admin/pos"
            className="flex h-8 w-8 items-center justify-center rounded-md border border-neutral-300 bg-white"
            aria-label="Back to POS"
          >
            <ArrowLeft className="h-4 w-4" />
          </Link>
          <div>
            <p className="font-mono text-[10px] font-bold tracking-[0.16em] text-[#E11D2E] uppercase">
              WIRELESS COUNTER SYNC
            </p>
            <h1 className="font-display text-2xl leading-none font-black uppercase">
              PHONE SCANNER
            </h1>
          </div>
        </div>
        <Smartphone className="h-5 w-5 text-neutral-500" />
      </div>

      <div className="rounded-lg border border-neutral-200 bg-white p-4">
        <label className="block">
          <span className="mb-1 block font-mono text-[10px] font-bold tracking-[0.12em] text-neutral-500 uppercase">
            4-Digit Laptop Pairing Code
          </span>
          <input
            type="text"
            value={pairCode}
            onChange={(e) => setPairCode(e.target.value)}
            placeholder="e.g. 4829"
            className="h-11 w-full rounded-md border-2 border-[#0A0A0A] px-3 text-center font-mono text-xl font-black tracking-[0.25em]"
          />
        </label>

        {lastSent && (
          <div className="mt-3 flex items-center justify-center gap-1.5 rounded-md bg-emerald-50 py-2 font-mono text-xs font-bold text-emerald-700">
            <CheckCircle2 className="h-4 w-4" />
            <span>Sent to PC Counter ✓ ({lastSent})</span>
          </div>
        )}

        {error && (
          <p className="mt-3 rounded-md bg-[#FFF5F6] p-2 text-center text-xs text-[#C8102E]">
            {error}
          </p>
        )}
      </div>

      <div className="rounded-lg border border-neutral-200 bg-white p-4">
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
