"use client";

import {
  useCallback,
  useEffect,
  useState,
  type FormEvent,
  type MouseEvent,
} from "react";
import { Check, MapPin, Plus, Trash2 } from "lucide-react";

interface ProductOption {
  id: string;
  name: string;
  slug: string;
}

interface HotspotDraft {
  productId: string;
  label: string;
  xPercent: number;
  yPercent: number;
}

interface LookRecord {
  id: string;
  title: string;
  subtitle: string | null;
  modelImage: string;
  sortOrder: number;
  isActive: boolean;
  hotspots: {
    id: string;
    productId: string | null;
    label: string;
    xPercent: number;
    yPercent: number;
  }[];
}

export default function AdminOnlineStorePage() {
  const [tab, setTab] = useState<"announcement" | "hero" | "lookbook">(
    "announcement"
  );
  const [savedBanner, setSavedBanner] = useState<string | null>(null);

  // Announcement Bar state
  const [annEnabled, setAnnEnabled] = useState(true);
  const [annItemsText, setAnnItemsText] = useState(
    "UP TO 30% OFF\nNEW SNEAKER DROPS\nWINTER DROP LIVE"
  );
  const [annLink, setAnnLink] = useState("/shop");

  // Hero state
  const [heroTag, setHeroTag] = useState("DROP 01");
  const [heroHeadline, setHeroHeadline] = useState(
    "ELEVATE YOUR EVERYDAY STYLE"
  );
  const [heroCtaText, setHeroCtaText] = useState("Explore Products");
  const [heroCtaHref, setHeroCtaHref] = useState("/shop");
  const [heroVideoUrl, setHeroVideoUrl] = useState("");

  // Lookbook state
  const [looks, setLooks] = useState<LookRecord[]>([]);
  const [products, setProducts] = useState<ProductOption[]>([]);
  const [activeLookId, setActiveLookId] = useState<string | null>(null);
  const [lookTitle, setLookTitle] = useState("");
  const [lookSubtitle, setLookSubtitle] = useState("");
  const [lookImage, setLookImage] = useState("/images/looks/look-1.png");
  const [hotspots, setHotspots] = useState<HotspotDraft[]>([]);

  const load = useCallback(async () => {
    const res = await fetch("/api/admin/online-store");
    if (!res.ok) return;
    const data = await res.json();
    const s = data.settings;
    if (s) {
      setAnnEnabled(Boolean(s.announcementEnabled));
      if (Array.isArray(s.announcementItems) && s.announcementItems.length > 0) {
        setAnnItemsText(s.announcementItems.join("\n"));
      }
      setAnnLink(s.announcementLink || "/shop");
      setHeroTag(s.heroTag || "DROP 01");
      setHeroHeadline(s.heroHeadline || "ELEVATE YOUR EVERYDAY STYLE");
      setHeroCtaText(s.heroCtaText || "Explore Products");
      setHeroCtaHref(s.heroCtaHref || "/shop");
      setHeroVideoUrl(s.heroVideoUrl || "");
    }
    setLooks(data.looks ?? []);
    setProducts(data.products ?? []);
  }, []);

  useEffect(() => {
    const id = window.setTimeout(() => {
      void load();
    }, 0);
    return () => window.clearTimeout(id);
  }, [load]);

  const showSaved = (msg: string) => {
    setSavedBanner(msg);
    window.setTimeout(() => setSavedBanner(null), 2500);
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
    if (res.ok) showSaved("Announcement Bar updated live!");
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
    if (res.ok) showSaved("Hero Section updated live!");
  };

  const selectLookForEdit = (look: LookRecord) => {
    setActiveLookId(look.id);
    setLookTitle(look.title);
    setLookSubtitle(look.subtitle ?? "");
    setLookImage(look.modelImage);
    setHotspots(
      look.hotspots.map((h) => ({
        productId: h.productId ?? "",
        label: h.label,
        xPercent: h.xPercent,
        yPercent: h.yPercent,
      }))
    );
  };

  const handleModelImageClick = (e: MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const xPercent = Number(
      (((e.clientX - rect.left) / rect.width) * 100).toFixed(1)
    );
    const yPercent = Number(
      (((e.clientY - rect.top) / rect.height) * 100).toFixed(1)
    );
    setHotspots((prev) => [
      ...prev,
      {
        productId: products[0]?.id ?? "",
        label: products[0]?.name ?? `Piece ${prev.length + 1}`,
        xPercent,
        yPercent,
      },
    ]);
  };

  const saveLook = async (e: FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/admin/online-store", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        section: "look",
        look: {
          id: activeLookId ?? undefined,
          title: lookTitle || "New Look",
          subtitle: lookSubtitle,
          modelImage: lookImage,
          sortOrder: looks.length,
          isActive: true,
          hotspots: hotspots.map((h) => ({
            productId: h.productId || null,
            label: h.label,
            xPercent: h.xPercent,
            yPercent: h.yPercent,
          })),
        },
      }),
    });
    if (res.ok) {
      showSaved("Lookbook saved & published live!");
      await load();
    }
  };

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <div>
        <span className="inline-block rounded-full bg-[#FFF1F2] px-3 py-0.5 font-mono text-[10px] font-bold tracking-[0.14em] text-[#E11D2E] uppercase">
          Live Storefront Customizer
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
            { id: "announcement", label: "Announcement Bar" },
            { id: "hero", label: "Hero Section" },
            { id: "lookbook", label: "Lookbook (Five Looks)" },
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

      {/* Tab 1: Announcement Bar */}
      {tab === "announcement" && (
        <form
          onSubmit={saveAnnouncement}
          className="space-y-4 rounded-2xl border border-[#ECEEF2] bg-white p-6"
        >
          <label className="flex items-center gap-2.5 font-sans text-sm font-semibold">
            <input
              type="checkbox"
              checked={annEnabled}
              onChange={(e) => setAnnEnabled(e.target.checked)}
              className="h-4 w-4 accent-[#E11D2E]"
            />
            <span>Show Top Announcement Offer Bar</span>
          </label>

          <label className="block">
            <span className="mb-1.5 block font-mono text-[10px] font-bold text-neutral-500 uppercase">
              Rotating Offer Messages (One per line — e.g. UP TO 30% OFF)
            </span>
            <textarea
              rows={4}
              value={annItemsText}
              onChange={(e) => setAnnItemsText(e.target.value)}
              className="w-full rounded-md border border-neutral-300 p-3 font-mono text-xs"
            />
          </label>

          <label className="block">
            <span className="mb-1.5 block font-mono text-[10px] font-bold text-neutral-500 uppercase">
              Bar Click Destination Link
            </span>
            <input
              type="text"
              value={annLink}
              onChange={(e) => setAnnLink(e.target.value)}
              placeholder="/shop?sale=true"
              className="h-10 w-full rounded-md border border-neutral-300 px-3 font-mono text-xs"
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

      {/* Tab 2: Hero Section */}
      {tab === "hero" && (
        <form
          onSubmit={saveHero}
          className="space-y-4 rounded-2xl border border-[#ECEEF2] bg-white p-6"
        >
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <label className="block">
              <span className="mb-1 block font-mono text-[10px] font-bold text-neutral-500 uppercase">
                Hero Tag Pill
              </span>
              <input
                type="text"
                required
                value={heroTag}
                onChange={(e) => setHeroTag(e.target.value)}
                className="h-10 w-full rounded-md border border-neutral-300 px-3 font-mono text-xs"
              />
            </label>
            <label className="block">
              <span className="mb-1 block font-mono text-[10px] font-bold text-neutral-500 uppercase">
                Hero Headline
              </span>
              <input
                type="text"
                required
                value={heroHeadline}
                onChange={(e) => setHeroHeadline(e.target.value)}
                className="h-10 w-full rounded-md border border-neutral-300 px-3 text-sm font-semibold"
              />
            </label>
            <label className="block">
              <span className="mb-1 block font-mono text-[10px] font-bold text-neutral-500 uppercase">
                CTA Button Text
              </span>
              <input
                type="text"
                required
                value={heroCtaText}
                onChange={(e) => setHeroCtaText(e.target.value)}
                className="h-10 w-full rounded-md border border-neutral-300 px-3 text-sm"
              />
            </label>
            <label className="block">
              <span className="mb-1 block font-mono text-[10px] font-bold text-neutral-500 uppercase">
                CTA Button Link
              </span>
              <input
                type="text"
                required
                value={heroCtaHref}
                onChange={(e) => setHeroCtaHref(e.target.value)}
                className="h-10 w-full rounded-md border border-neutral-300 px-3 font-mono text-xs"
              />
            </label>
          </div>

          <label className="block">
            <span className="mb-1 block font-mono text-[10px] font-bold text-neutral-500 uppercase">
              Hero Video or Banner Image URL
            </span>
            <input
              type="text"
              value={heroVideoUrl}
              onChange={(e) => setHeroVideoUrl(e.target.value)}
              placeholder="/videos/hero-bg.mp4 or https://..."
              className="h-10 w-full rounded-md border border-neutral-300 px-3 font-mono text-xs"
            />
          </label>

          <button
            type="submit"
            className="h-10 rounded-md bg-[#0A0A0A] px-5 font-mono text-xs font-bold text-white uppercase hover:bg-[#E11D2E]"
          >
            Save &amp; Publish Hero
          </button>
        </form>
      )}

      {/* Tab 3: Interactive Lookbook Hotspot Editor */}
      {tab === "lookbook" && (
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
          <div className="space-y-3 rounded-lg border border-neutral-200 bg-white p-4 lg:col-span-4">
            <div className="flex items-center justify-between">
              <p className="font-mono text-[10px] font-bold text-neutral-500 uppercase">
                Saved Looks ({looks.length})
              </p>
              <button
                type="button"
                onClick={() => {
                  setActiveLookId(null);
                  setLookTitle("New Look");
                  setLookSubtitle("DRIP");
                  setLookImage("/images/looks/look-1.png");
                  setHotspots([]);
                }}
                className="inline-flex items-center gap-1 rounded-md bg-[#0A0A0A] px-2.5 py-1 font-mono text-[10px] font-bold text-white uppercase"
              >
                <Plus className="h-3 w-3" />
                <span>New</span>
              </button>
            </div>

            {looks.map((l) => (
              <button
                key={l.id}
                type="button"
                onClick={() => selectLookForEdit(l)}
                className={`flex w-full items-center justify-between rounded-md border p-2.5 text-left text-xs ${
                  activeLookId === l.id
                    ? "border-[#E11D2E] bg-[#FFF5F6]"
                    : "border-neutral-200 hover:border-[#0A0A0A]"
                }`}
              >
                <div>
                  <p className="font-semibold">{l.title}</p>
                  <p className="font-mono text-[10px] text-neutral-500">
                    {l.hotspots.length} hotspot pins
                  </p>
                </div>
              </button>
            ))}
          </div>

          <form
            onSubmit={saveLook}
            className="space-y-4 rounded-lg border border-neutral-200 bg-white p-5 lg:col-span-8"
          >
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <input
                type="text"
                required
                value={lookTitle}
                onChange={(e) => setLookTitle(e.target.value)}
                placeholder="Look Title (e.g. Look 01 — Street)"
                className="h-9 rounded-md border border-neutral-300 px-3 text-xs"
              />
              <input
                type="text"
                value={lookSubtitle}
                onChange={(e) => setLookSubtitle(e.target.value)}
                placeholder="Background Watermark (e.g. STREET)"
                className="h-9 rounded-md border border-neutral-300 px-3 font-mono text-xs uppercase"
              />
            </div>

            <input
              type="text"
              required
              value={lookImage}
              onChange={(e) => setLookImage(e.target.value)}
              placeholder="Model Cutout Image URL (/images/looks/look-1.png)"
              className="h-9 w-full rounded-md border border-neutral-300 px-3 font-mono text-xs"
            />

            {/* Interactive Click-to-Place Hotspot Stage */}
            <div>
              <p className="mb-2 font-mono text-[10px] font-bold text-neutral-500 uppercase">
                Click anywhere on the model photo to drop a hotspot pin
              </p>
              <div
                onClick={handleModelImageClick}
                className="relative mx-auto aspect-[3/4] max-w-xs cursor-crosshair overflow-hidden rounded-md border border-neutral-300 bg-neutral-100"
              >
                {lookImage && (
                  /* eslint-disable-next-line @next/next/no-img-element */
                  <img
                    src={lookImage}
                    alt={lookTitle || "Model look preview"}
                    className="h-full w-full object-contain"
                  />
                )}
                {hotspots.map((h, i) => (
                  <span
                    key={i}
                    style={{ left: `${h.xPercent}%`, top: `${h.yPercent}%` }}
                    className="pointer-events-none absolute flex h-6 w-6 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full bg-[#E11D2E] font-mono text-[10px] font-bold text-white shadow-md"
                  >
                    {i + 1}
                  </span>
                ))}
              </div>
            </div>

            {/* Hotspot Links List */}
            {hotspots.length > 0 && (
              <div className="space-y-2">
                {hotspots.map((h, idx) => (
                  <div
                    key={idx}
                    className="flex flex-wrap items-center gap-2 rounded-md border border-neutral-200 bg-neutral-50 p-2 text-xs"
                  >
                    <span className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-[#E11D2E] font-mono text-[10px] font-bold text-white">
                      {idx + 1}
                    </span>
                    <select
                      value={h.productId}
                      onChange={(e) => {
                        const prod = products.find(
                          (p) => p.id === e.target.value
                        );
                        setHotspots((prev) =>
                          prev.map((item, i) =>
                            i === idx
                              ? {
                                  ...item,
                                  productId: e.target.value,
                                  label: prod?.name ?? item.label,
                                }
                              : item
                          )
                        );
                      }}
                      className="h-8 flex-1 rounded-md border border-neutral-300 bg-white px-2 text-xs"
                    >
                      <option value="">Link to DB Product...</option>
                      {products.map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.name}
                        </option>
                      ))}
                    </select>
                    <span className="inline-flex items-center gap-0.5 font-mono text-[10px] text-neutral-500">
                      <MapPin className="h-3 w-3" />
                      {h.xPercent}%, {h.yPercent}%
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        setHotspots((prev) => prev.filter((_, i) => i !== idx))
                      }
                      className="text-neutral-400 hover:text-[#E11D2E]"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}

            <button
              type="submit"
              className="h-10 rounded-md bg-[#0A0A0A] px-5 font-mono text-xs font-bold text-white uppercase hover:bg-[#E11D2E]"
            >
              Save Look &amp; Hotspots
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
