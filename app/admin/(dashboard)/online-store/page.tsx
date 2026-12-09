"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import { Check } from "lucide-react";
import { AdminLookbookManager } from "@/src/components/admin/AdminLookbookManager";

export default function AdminOnlineStorePage() {
  const [tab, setTab] = useState<"lookbook" | "announcement" | "hero">(
    "lookbook"
  );
  const [savedBanner, setSavedBanner] = useState<string | null>(null);

  // Announcement state
  const [annEnabled, setAnnEnabled] = useState(true);
  const [annItemsText, setAnnItemsText] = useState("");
  const [annLink, setAnnLink] = useState("/shop");

  // Hero state
  const [heroTag, setHeroTag] = useState("DROP 01");
  const [heroHeadline, setHeroHeadline] = useState(
    "ELEVATE YOUR EVERYDAY STYLE"
  );
  const [heroCtaText, setHeroCtaText] = useState("Explore Products");
  const [heroCtaHref, setHeroCtaHref] = useState("/shop");
  const [heroVideoUrl, setHeroVideoUrl] = useState("");

  const load = useCallback(async () => {
    const res = await fetch("/api/admin/online-store");
    if (!res.ok) return;
    const data = await res.json();
    const s = data.settings;
    if (s) {
      setAnnEnabled(Boolean(s.announcementEnabled));
      setAnnItemsText(
        Array.isArray(s.announcementItems) ? s.announcementItems.join("\n") : ""
      );
      setAnnLink(s.announcementLink || "/shop");
      setHeroTag(s.heroTag || "DROP 01");
      setHeroHeadline(s.heroHeadline || "ELEVATE YOUR EVERYDAY STYLE");
      setHeroCtaText(s.heroCtaText || "Explore Products");
      setHeroCtaHref(s.heroCtaHref || "/shop");
      setHeroVideoUrl(s.heroVideoUrl || "");
    }
  }, []);

  useEffect(() => {
    const id = window.setTimeout(() => {
      void load();
    }, 0);
    return () => window.clearTimeout(id);
  }, [load]);

  const showSaved = (msg: string) => {
    setSavedBanner(msg);
    window.setTimeout(() => setSavedBanner(null), 2600);
  };

  const saveAnnouncement = async (e: FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/admin/online-store", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        section: "announcement",
        announcementEnabled: annEnabled,
        announcementItems: annItemsText
          .split("\n")
          .map((l) => l.trim())
          .filter(Boolean),
        announcementLink: annLink,
      }),
    });
    if (res.ok) showSaved("Announcement Bar saved & published live!");
  };

  const saveHero = async (e: FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/admin/online-store", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        section: "hero",
        heroTag,
        heroHeadline,
        heroCtaText,
        heroCtaHref,
        heroVideoUrl,
      }),
    });
    if (res.ok) showSaved("Hero Section saved & published live!");
  };

  return (
    <div className="mx-auto max-w-6xl space-y-5">
      <div>
        <span className="inline-block rounded-full bg-[#FFF1F2] px-3 py-0.5 font-mono text-[10px] font-bold tracking-[0.14em] text-[#E11D2E] uppercase">
          Live Website Editor
        </span>
        <h2 className="mt-1 font-sans text-xl font-bold text-[#111111]">
          Online Store
        </h2>
      </div>

      {savedBanner && (
        <div className="flex items-center gap-2 rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 font-sans text-xs font-semibold text-emerald-800">
          <Check className="h-4 w-4" />
          <span>{savedBanner}</span>
        </div>
      )}

      {/* Tabs */}
      <div className="flex flex-wrap gap-2">
        {(
          [
            { id: "lookbook", label: "Lookbook (6 Avatars)" },
            { id: "announcement", label: "Announcement Bar" },
            { id: "hero", label: "Hero Section" },
          ] as const
        ).map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id)}
            className={`rounded-full px-4 py-2 font-sans text-xs font-semibold transition-colors ${
              tab === t.id
                ? "bg-[#E11D2E] text-white"
                : "border border-[#ECEEF2] bg-white text-[#6B7280] hover:border-[#111111] hover:text-[#111111]"
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* Tab 1: Visual 6-Avatar Lookbook Manager */}
      {tab === "lookbook" && (
        <AdminLookbookManager onSavedMessage={showSaved} />
      )}

      {/* Tab 2: Announcement Bar */}
      {tab === "announcement" && (
        <form
          onSubmit={saveAnnouncement}
          className="space-y-4 rounded-2xl border border-[#ECEEF2] bg-white p-6"
        >
          <label className="flex items-center gap-2.5 font-sans text-sm font-semibold text-[#111111]">
            <input
              type="checkbox"
              checked={annEnabled}
              onChange={(e) => setAnnEnabled(e.target.checked)}
              className="h-4 w-4 accent-[#E11D2E]"
            />
            <span>Show Top Announcement Offer Bar</span>
          </label>

          <label className="block">
            <span className="mb-1.5 block font-sans text-xs font-semibold text-[#6B7280]">
              Offer Messages (One per line — e.g. UP TO 30% OFF)
            </span>
            <textarea
              rows={4}
              value={annItemsText}
              onChange={(e) => setAnnItemsText(e.target.value)}
              className="w-full rounded-xl border border-[#ECEEF2] bg-[#F6F7F9] p-3 font-mono text-xs focus:border-[#111111] focus:bg-white focus:outline-none"
            />
          </label>

          <label className="block">
            <span className="mb-1.5 block font-sans text-xs font-semibold text-[#6B7280]">
              Bar Click Link
            </span>
            <input
              type="text"
              value={annLink}
              onChange={(e) => setAnnLink(e.target.value)}
              placeholder="/shop?sale=true"
              className="h-10 w-full rounded-xl border border-[#ECEEF2] bg-[#F6F7F9] px-3.5 font-mono text-xs focus:border-[#111111] focus:bg-white focus:outline-none"
            />
          </label>

          <button
            type="submit"
            className="h-10 rounded-full bg-[#E11D2E] px-6 font-sans text-xs font-semibold text-white hover:bg-[#C81626]"
          >
            Save &amp; Publish Announcement
          </button>
        </form>
      )}

      {/* Tab 3: Hero Section */}
      {tab === "hero" && (
        <form
          onSubmit={saveHero}
          className="space-y-4 rounded-2xl border border-[#ECEEF2] bg-white p-6"
        >
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <label className="block">
              <span className="mb-1 block font-sans text-xs font-semibold text-[#6B7280]">
                Hero Tag
              </span>
              <input
                type="text"
                required
                value={heroTag}
                onChange={(e) => setHeroTag(e.target.value)}
                className="h-10 w-full rounded-xl border border-[#ECEEF2] bg-[#F6F7F9] px-3.5 font-mono text-xs"
              />
            </label>
            <label className="block">
              <span className="mb-1 block font-sans text-xs font-semibold text-[#6B7280]">
                Hero Headline
              </span>
              <input
                type="text"
                required
                value={heroHeadline}
                onChange={(e) => setHeroHeadline(e.target.value)}
                className="h-10 w-full rounded-xl border border-[#ECEEF2] bg-[#F6F7F9] px-3.5 text-sm font-semibold"
              />
            </label>
            <label className="block">
              <span className="mb-1 block font-sans text-xs font-semibold text-[#6B7280]">
                Button Text
              </span>
              <input
                type="text"
                required
                value={heroCtaText}
                onChange={(e) => setHeroCtaText(e.target.value)}
                className="h-10 w-full rounded-xl border border-[#ECEEF2] bg-[#F6F7F9] px-3.5 text-sm"
              />
            </label>
            <label className="block">
              <span className="mb-1 block font-sans text-xs font-semibold text-[#6B7280]">
                Button Link
              </span>
              <input
                type="text"
                required
                value={heroCtaHref}
                onChange={(e) => setHeroCtaHref(e.target.value)}
                className="h-10 w-full rounded-xl border border-[#ECEEF2] bg-[#F6F7F9] px-3.5 font-mono text-xs"
              />
            </label>
          </div>

          <label className="block">
            <span className="mb-1 block font-sans text-xs font-semibold text-[#6B7280]">
              Hero Video or Banner Image URL
            </span>
            <input
              type="text"
              value={heroVideoUrl}
              onChange={(e) => setHeroVideoUrl(e.target.value)}
              placeholder="/videos/hero-bg.mp4 or https://..."
              className="h-10 w-full rounded-xl border border-[#ECEEF2] bg-[#F6F7F9] px-3.5 font-mono text-xs"
            />
          </label>

          <button
            type="submit"
            className="h-10 rounded-full bg-[#E11D2E] px-6 font-sans text-xs font-semibold text-white hover:bg-[#C81626]"
          >
            Save &amp; Publish Hero
          </button>
        </form>
      )}
    </div>
  );
}
