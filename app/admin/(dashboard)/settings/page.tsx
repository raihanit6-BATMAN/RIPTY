"use client";

import { useEffect, useState, type FormEvent } from "react";

export default function AdminSettingsPage() {
  const [announcementEnabled, setAnnouncementEnabled] = useState(true);
  const [announcementText, setAnnouncementText] = useState("");
  const [heroHeadline, setHeroHeadline] = useState("");
  const [heroTag, setHeroTag] = useState("");
  const [heroVideoUrl, setHeroVideoUrl] = useState("");
  const [dhakaFee, setDhakaFee] = useState("80");
  const [outsideFee, setOutsideFee] = useState("150");
  const [bkashNumber, setBkashNumber] = useState("");
  const [nagadNumber, setNagadNumber] = useState("");
  const [exchangeEnabled, setExchangeEnabled] = useState(true);
  const [noExchangeOnDiscount, setNoExchangeOnDiscount] = useState(true);
  const [receiptFooter, setReceiptFooter] = useState(
    "Thank you for shopping with DREEVV. Exchange within 7 days with receipt."
  );
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    void (async () => {
      const res = await fetch("/api/admin/settings");
      if (!res.ok) return;
      const data = await res.json();
      const s = data.settings;
      if (!s) return;
      setAnnouncementEnabled(Boolean(s.announcementEnabled));
      setAnnouncementText(
        Array.isArray(s.announcementItems) ? s.announcementItems.join("\n") : ""
      );
      setHeroHeadline(s.heroHeadline ?? "");
      setHeroTag(s.heroTag ?? "");
      setHeroVideoUrl(s.heroVideoUrl ?? "");
      setDhakaFee(String(s.dhakaDeliveryFee ?? 80));
      setOutsideFee(String(s.outsideDhakaFee ?? 150));
      setBkashNumber(s.bkashNumber ?? "");
      setNagadNumber(s.nagadNumber ?? "");
      setExchangeEnabled(s.exchangeEnabled ?? true);
      setNoExchangeOnDiscount(s.noExchangeOnDiscount ?? true);
      setReceiptFooter(
        s.receiptFooter ??
          "Thank you for shopping with DREEVV. Exchange within 7 days with receipt."
      );
    })();
  }, []);

  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
    setSaved(false);
    const res = await fetch("/api/admin/settings", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        announcementEnabled,
        announcementItems: announcementText
          .split("\n")
          .map((l) => l.trim())
          .filter(Boolean),
        heroHeadline,
        heroTag,
        heroVideoUrl,
        dhakaDeliveryFee: Number(dhakaFee) || 0,
        outsideDhakaFee: Number(outsideFee) || 0,
        bkashNumber,
        nagadNumber,
        exchangeEnabled,
        noExchangeOnDiscount,
        receiptFooter,
      }),
    });
    if (res.ok) {
      setSaved(true);
      window.setTimeout(() => setSaved(false), 2500);
    }
  };

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div>
        <span className="inline-block rounded-full bg-[#FFF1F2] px-3 py-0.5 font-mono text-[10px] font-bold tracking-[0.14em] text-[#E11D2E] uppercase">
          Configuration
        </span>
        <h2 className="mt-1 font-sans text-xl font-bold text-[#111111]">
          Store Settings
        </h2>
      </div>

      <form
        onSubmit={handleSave}
        className="space-y-5 rounded-2xl border border-[#ECEEF2] bg-white p-6"
      >
        <label className="flex items-center gap-2.5 font-sans text-sm font-semibold">
          <input
            type="checkbox"
            checked={announcementEnabled}
            onChange={(e) => setAnnouncementEnabled(e.target.checked)}
            className="h-4 w-4 accent-[#E11D2E]"
          />
          <span>Enable Top Announcement Bar</span>
        </label>

        <label className="block">
          <span className="mb-1 block font-mono text-[10px] font-bold tracking-[0.12em] text-neutral-500 uppercase">
            Announcement Items (One per line)
          </span>
          <textarea
            rows={4}
            value={announcementText}
            onChange={(e) => setAnnouncementText(e.target.value)}
            className="w-full border border-neutral-300 p-3 font-mono text-xs"
          />
        </label>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <label className="block">
            <span className="mb-1 block font-mono text-[10px] font-bold tracking-[0.12em] text-neutral-500 uppercase">
              Hero Headline
            </span>
            <input
              type="text"
              required
              value={heroHeadline}
              onChange={(e) => setHeroHeadline(e.target.value)}
              className="h-10 w-full border border-neutral-300 px-3 text-sm"
            />
          </label>

          <label className="block">
            <span className="mb-1 block font-mono text-[10px] font-bold tracking-[0.12em] text-neutral-500 uppercase">
              Hero Tag
            </span>
            <input
              type="text"
              required
              value={heroTag}
              onChange={(e) => setHeroTag(e.target.value)}
              className="h-10 w-full border border-neutral-300 px-3 font-mono text-xs"
            />
          </label>
        </div>

        <label className="block">
          <span className="mb-1 block font-mono text-[10px] font-bold tracking-[0.12em] text-neutral-500 uppercase">
            Hero Video URL (Optional)
          </span>
          <input
            type="text"
            value={heroVideoUrl}
            onChange={(e) => setHeroVideoUrl(e.target.value)}
            className="h-10 w-full border border-neutral-300 px-3 font-mono text-xs"
          />
        </label>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <label className="block">
            <span className="mb-1 block font-mono text-[10px] font-bold tracking-[0.12em] text-neutral-500 uppercase">
              Inside Khulna Delivery Fee (৳)
            </span>
            <input
              type="number"
              min={0}
              required
              value={dhakaFee}
              onChange={(e) => setDhakaFee(e.target.value)}
              className="h-10 w-full border border-neutral-300 px-3 font-mono text-sm"
            />
          </label>

          <label className="block">
            <span className="mb-1 block font-mono text-[10px] font-bold tracking-[0.12em] text-neutral-500 uppercase">
              Outside Khulna Delivery Fee (৳)
            </span>
            <input
              type="number"
              min={0}
              required
              value={outsideFee}
              onChange={(e) => setOutsideFee(e.target.value)}
              className="h-10 w-full border border-neutral-300 px-3 font-mono text-sm"
            />
          </label>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <label className="block">
            <span className="mb-1 block font-mono text-[10px] font-bold tracking-[0.12em] text-neutral-500 uppercase">
              Store bKash Merchant / Personal Number
            </span>
            <input
              type="text"
              value={bkashNumber}
              onChange={(e) => setBkashNumber(e.target.value)}
              placeholder="01XXXXXXXXX"
              className="h-10 w-full border border-neutral-300 px-3 font-mono text-sm"
            />
          </label>

          <label className="block">
            <span className="mb-1 block font-mono text-[10px] font-bold tracking-[0.12em] text-neutral-500 uppercase">
              Store Nagad Merchant / Personal Number
            </span>
            <input
              type="text"
              value={nagadNumber}
              onChange={(e) => setNagadNumber(e.target.value)}
              placeholder="01XXXXXXXXX"
              className="h-10 w-full border border-neutral-300 px-3 font-mono text-sm"
            />
          </label>
        </div>

        {/* Flexible Receipt & Exchange Policy Controls */}
        <div className="space-y-3 rounded-2xl border border-[#ECEEF2] bg-[#F6F7F9]/70 p-4">
          <div>
            <p className="font-sans text-[14px] font-semibold text-[#111111]">
              POS Receipt &amp; Exchange Policy
            </p>
            <p className="font-sans text-[12px] text-[#6B7280]">
              Control exchange rules anytime — turn off exchange during offers or block exchange on discounted items.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
            <label className="flex cursor-pointer items-center justify-between rounded-xl border border-[#ECEEF2] bg-white px-3.5 py-2.5 font-sans text-[13px] font-medium text-[#111111]">
              <span>Allow Exchange Offer</span>
              <input
                type="checkbox"
                checked={exchangeEnabled}
                onChange={(e) => setExchangeEnabled(e.target.checked)}
                className="h-4 w-4 accent-[#E11D2E]"
              />
            </label>

            <label className="flex cursor-pointer items-center justify-between rounded-xl border border-[#ECEEF2] bg-white px-3.5 py-2.5 font-sans text-[13px] font-medium text-[#111111]">
              <span>No Exchange on Discount Items</span>
              <input
                type="checkbox"
                checked={noExchangeOnDiscount}
                onChange={(e) => setNoExchangeOnDiscount(e.target.checked)}
                className="h-4 w-4 accent-[#E11D2E]"
              />
            </label>
          </div>

          <div className="flex flex-wrap gap-1.5">
            <button
              type="button"
              onClick={() => {
                setExchangeEnabled(true);
                setNoExchangeOnDiscount(true);
                setReceiptFooter(
                  "Thank you for shopping with DREEVV. Exchange within 7 days with receipt. No exchange on discounted items."
                );
              }}
              className="rounded-lg border border-[#ECEEF2] bg-white px-2.5 py-1.5 font-sans text-[11px] font-medium text-[#111111] hover:border-[#111111]"
            >
              7-Day Exchange (No Discount Exchange)
            </button>
            <button
              type="button"
              onClick={() => {
                setExchangeEnabled(true);
                setNoExchangeOnDiscount(false);
                setReceiptFooter(
                  "Thank you for shopping with DREEVV. Exchange within 7 days with receipt."
                );
              }}
              className="rounded-lg border border-[#ECEEF2] bg-white px-2.5 py-1.5 font-sans text-[11px] font-medium text-[#111111] hover:border-[#111111]"
            >
              7-Day Exchange (All Items)
            </button>
            <button
              type="button"
              onClick={() => {
                setExchangeEnabled(false);
                setNoExchangeOnDiscount(true);
                setReceiptFooter(
                  "Thank you for shopping with DREEVV. No exchange or return on this purchase."
                );
              }}
              className="rounded-lg border border-[#ECEEF2] bg-white px-2.5 py-1.5 font-sans text-[11px] font-medium text-[#E11D2E] hover:border-[#E11D2E]"
            >
              No Exchange / Final Sale
            </button>
          </div>

          <label className="block">
            <span className="mb-1 block font-sans text-[12px] font-medium text-[#6B7280]">
              Custom Receipt Footer Text
            </span>
            <input
              type="text"
              required
              value={receiptFooter}
              onChange={(e) => setReceiptFooter(e.target.value)}
              className="h-10 w-full rounded-xl border border-[#ECEEF2] bg-white px-3 text-[13px] text-[#111111] focus:border-[#111111] focus:outline-none"
            />
          </label>
        </div>

        <div className="flex items-center justify-between pt-2">
          {saved ? (
            <span className="font-mono text-xs font-bold text-emerald-700 uppercase">
              Settings Saved ✓
            </span>
          ) : (
            <span />
          )}

          <button
            type="submit"
            className="h-11 rounded-full bg-[#E11D2E] px-7 font-sans text-xs font-bold text-white transition-colors hover:bg-[#C81626]"
          >
            Save Settings
          </button>
        </div>
      </form>
    </div>
  );
}
