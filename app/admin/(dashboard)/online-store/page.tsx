"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import { Check, Film, Loader2, Upload } from "lucide-react";
import { AdminLookbookManager } from "@/src/components/admin/AdminLookbookManager";

async function compressImageToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error("Could not read image file"));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error("Unsupported image format"));
      img.onload = () => {
        const MAX_DIM = 1400;
        let { width, height } = img;
        if (width > MAX_DIM || height > MAX_DIM) {
          if (width >= height) {
            height = Math.round((height * MAX_DIM) / width);
            width = MAX_DIM;
          } else {
            width = Math.round((width * MAX_DIM) / height);
            height = MAX_DIM;
          }
        }
        const canvas = document.createElement("canvas");
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext("2d");
        if (!ctx) {
          reject(new Error("Canvas unavailable"));
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        resolve(canvas.toDataURL("image/jpeg", 0.84));
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}

async function uploadMediaFile(
  file: File,
  kind: "image" | "video"
): Promise<string> {
  const cloudName = process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME;
  const uploadPreset = process.env.NEXT_PUBLIC_CLOUDINARY_UPLOAD_PRESET;

  if (cloudName && uploadPreset) {
    const formData = new FormData();
    formData.append("file", file);
    formData.append("upload_preset", uploadPreset);
    const endpoint =
      kind === "video"
        ? `https://api.cloudinary.com/v1_1/${cloudName}/video/upload`
        : `https://api.cloudinary.com/v1_1/${cloudName}/image/upload`;
    const res = await fetch(endpoint, { method: "POST", body: formData });
    const data = (await res.json()) as {
      secure_url?: string;
      error?: { message?: string };
    };
    if (!res.ok || !data.secure_url) {
      throw new Error(data.error?.message || "Cloudinary upload failed");
    }
    return data.secure_url;
  }

  if (kind === "video") {
    throw new Error(
      "Direct video upload requires Cloudinary env vars. Please paste an MP4 video link instead."
    );
  }

  return compressImageToDataUrl(file);
}

export default function AdminOnlineStorePage() {
  const [tab, setTab] = useState<
    "lookbook" | "categoryBento" | "announcement" | "hero" | "showcase"
  >("lookbook");
  const [savedBanner, setSavedBanner] = useState<string | null>(null);
  const [errorBanner, setErrorBanner] = useState<string | null>(null);
  const [uploadingSlot, setUploadingSlot] = useState<string | null>(null);

  // Announcement state
  const [annEnabled, setAnnEnabled] = useState(true);
  const [annItemsText, setAnnItemsText] = useState("");
  const [annLink, setAnnLink] = useState("/shop");

  // Hero state (Zero video playback in admin!)
  const [heroTag, setHeroTag] = useState("DROP 01");
  const [heroHeadline, setHeroHeadline] = useState(
    "ELEVATE YOUR EVERYDAY STYLE"
  );
  const [heroCtaText, setHeroCtaText] = useState("Explore Products");
  const [heroCtaHref, setHeroCtaHref] = useState("/shop");
  const [heroMediaType, setHeroMediaType] = useState<"video" | "image">("video");
  const [heroVideoUrl, setHeroVideoUrl] = useState("");
  const [heroAltVideoUrl, setHeroAltVideoUrl] = useState("");
  const [heroImageUrl, setHeroImageUrl] = useState("");

  // Showcase Section state (Zero video playback in admin!)
  const [showcaseMediaType, setShowcaseMediaType] = useState<"video" | "image">(
    "video"
  );
  const [showcaseVideoUrl, setShowcaseVideoUrl] = useState("");
  const [showcaseAltVideoUrl, setShowcaseAltVideoUrl] = useState("");
  const [showcaseImageUrl, setShowcaseImageUrl] = useState("");
  const [showcaseLeftImage, setShowcaseLeftImage] = useState("");
  const [showcaseRightImage, setShowcaseRightImage] = useState("");

  // Category Bento Cards state (Upload-only, ZERO image previews in Admin!)
  const [bentoSneakers, setBentoSneakers] = useState("");
  const [bentoMenClothing, setBentoMenClothing] = useState("");
  const [bentoWomenClothing, setBentoWomenClothing] = useState("");
  const [bentoAccessories, setBentoAccessories] = useState("");
  const [bentoSale, setBentoSale] = useState("");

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
      setHeroMediaType(s.heroMediaType === "image" ? "image" : "video");
      setHeroVideoUrl(s.heroVideoUrl || "");
      setHeroAltVideoUrl(s.heroAltVideoUrl || "");
      setHeroImageUrl(s.heroImageUrl || "");
      setShowcaseMediaType(
        s.showcaseMediaType === "image" ? "image" : "video"
      );
      setShowcaseVideoUrl(s.showcaseVideoUrl || "");
      setShowcaseAltVideoUrl(s.showcaseAltVideoUrl || "");
      setShowcaseImageUrl(s.showcaseImageUrl || "");
      setShowcaseLeftImage(s.showcaseLeftImage || "");
      setShowcaseRightImage(s.showcaseRightImage || "");
      const bento =
        s.categoryBentoImages && typeof s.categoryBentoImages === "object"
          ? (s.categoryBentoImages as Record<string, string>)
          : {};
      setBentoSneakers(bento.sneakers || "");
      setBentoMenClothing(bento.menClothing || "");
      setBentoWomenClothing(bento.womenClothing || "");
      setBentoAccessories(bento.accessories || "");
      setBentoSale(bento.sale || "");
    }
  }, []);

  useEffect(() => {
    const id = window.setTimeout(() => {
      void load();
    }, 0);
    return () => window.clearTimeout(id);
  }, [load]);

  const showSaved = (msg: string) => {
    setErrorBanner(null);
    setSavedBanner(msg);
    window.setTimeout(() => setSavedBanner(null), 2800);
  };

  const handleSlotUpload = async (
    slot: string,
    file: File | undefined,
    kind: "image" | "video",
    onSuccess: (url: string) => void
  ) => {
    if (!file) return;
    setUploadingSlot(slot);
    setErrorBanner(null);
    try {
      const url = await uploadMediaFile(file, kind);
      onSuccess(url);
    } catch (err) {
      setErrorBanner(
        err instanceof Error ? err.message : "Media upload failed"
      );
    } finally {
      setUploadingSlot(null);
    }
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
        heroMediaType,
        heroVideoUrl,
        heroAltVideoUrl,
        heroImageUrl,
      }),
    });
    if (res.ok) showSaved("Hero Section saved & published live!");
  };

  const saveShowcase = async (e: FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/admin/online-store", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        section: "showcase",
        showcaseMediaType,
        showcaseVideoUrl,
        showcaseAltVideoUrl,
        showcaseImageUrl,
        showcaseLeftImage,
        showcaseRightImage,
      }),
    });
    if (res.ok) showSaved("Showcase Section saved & published live!");
  };

  const saveCategoryBento = async (e: FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/admin/online-store", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        section: "categoryBento",
        categoryBentoImages: {
          sneakers: bentoSneakers,
          menClothing: bentoMenClothing,
          womenClothing: bentoWomenClothing,
          accessories: bentoAccessories,
          sale: bentoSale,
        },
      }),
    });
    if (res.ok) showSaved("Category Bento photos saved & published live!");
  };

  return (
    <div className="mx-auto max-w-6xl space-y-5 font-sans">
      <div>
        <h2 className="text-[18px] font-semibold tracking-[-0.015em] text-[#111111]">
          Online Store
        </h2>
        <p className="text-[13px] text-[#6B7280]">
          Edit Lookbook, Announcement Bar, Hero Section, and Showcase media live.
        </p>
      </div>

      {savedBanner && (
        <div className="flex items-center gap-2 rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-[13px] font-medium text-emerald-800">
          <Check className="h-4 w-4" />
          <span>{savedBanner}</span>
        </div>
      )}

      {errorBanner && (
        <div className="rounded-2xl border border-[#E11D2E]/30 bg-[#FFF1F2] px-4 py-2.5 text-[13px] font-medium text-[#C81626]">
          {errorBanner}
        </div>
      )}

      {/* Tabs */}
      <div className="flex flex-wrap gap-2">
        {(
          [
            { id: "lookbook", label: "Lookbook (6 Avatars)" },
            { id: "categoryBento", label: "Category Cards" },
            { id: "announcement", label: "Announcement Bar" },
            { id: "hero", label: "Hero Section" },
            { id: "showcase", label: "Showcase Section" },
          ] as const
        ).map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id)}
            className={`rounded-full px-4 py-2 text-[13px] font-medium transition-colors ${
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

      {/* Tab 1B: Category Bento Photos (Upload-only, ZERO image previews in Admin) */}
      {tab === "categoryBento" && (
        <form
          onSubmit={saveCategoryBento}
          className="space-y-4 rounded-2xl border border-[#ECEEF2] bg-white p-6"
        >
          <div>
            <h3 className="text-[15px] font-semibold text-[#111111]">
              Homepage &ldquo;Shop by Category&rdquo; Bento Cards
            </h3>
            <p className="mt-0.5 text-[12px] text-[#6B7280]">
              Upload or paste a photo link for each of the 5 homepage category cards. Previews are hidden here to keep the Admin panel fast and lightweight.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-3.5 md:grid-cols-2">
            {(
              [
                {
                  slot: "bento-sneakers",
                  title: "Sneakers (Center Tall Card)",
                  hint: "Best ratio: tall portrait photo",
                  value: bentoSneakers,
                  setter: setBentoSneakers,
                },
                {
                  slot: "bento-men",
                  title: "Men's Clothing (Top Left)",
                  hint: "Best ratio: clean horizontal / 4:3 studio photo",
                  value: bentoMenClothing,
                  setter: setBentoMenClothing,
                },
                {
                  slot: "bento-women",
                  title: "Women's Clothing (Top Right)",
                  hint: "Best ratio: clean horizontal / 4:3 studio photo",
                  value: bentoWomenClothing,
                  setter: setBentoWomenClothing,
                },
                {
                  slot: "bento-accessories",
                  title: "Accessories (Bottom Left)",
                  hint: "Best ratio: caps, bags, socks or studio object",
                  value: bentoAccessories,
                  setter: setBentoAccessories,
                },
                {
                  slot: "bento-sale",
                  title: "Sale / Hot Drops (Bottom Right Red Card)",
                  hint: "Optional photo overlay on DREEVV Crimson card",
                  value: bentoSale,
                  setter: setBentoSale,
                },
              ] as const
            ).map((item) => (
              <div
                key={item.slot}
                className="space-y-2 rounded-2xl border border-[#ECEEF2] bg-[#FAFAFB] p-4"
              >
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <p className="text-[13px] font-semibold text-[#111111]">
                      {item.title}
                    </p>
                    <p className="text-[11px] text-[#6B7280]">{item.hint}</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-[10px] font-medium ${
                        item.value
                          ? "bg-emerald-50 text-emerald-700"
                          : "bg-[#ECEEF2] text-[#6B7280]"
                      }`}
                    >
                      {item.value ? "Custom photo set" : "Using default"}
                    </span>
                    {item.value && (
                      <button
                        type="button"
                        onClick={() => item.setter("")}
                        className="text-[11px] font-medium text-[#6B7280] hover:text-[#E11D2E]"
                      >
                        Reset
                      </button>
                    )}
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <label className="inline-flex h-9 shrink-0 cursor-pointer items-center gap-1.5 rounded-xl border border-[#ECEEF2] bg-white px-3 text-[12px] font-medium text-[#111111] hover:border-[#111111]">
                    {uploadingSlot === item.slot ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin text-[#E11D2E]" />
                    ) : (
                      <Upload className="h-3.5 w-3.5 text-[#E11D2E]" />
                    )}
                    <span>Upload Photo</span>
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) =>
                        void handleSlotUpload(
                          item.slot,
                          e.target.files?.[0],
                          "image",
                          item.setter
                        )
                      }
                    />
                  </label>
                  <input
                    type="text"
                    value={item.value}
                    onChange={(e) => item.setter(e.target.value)}
                    placeholder="Or paste photo URL..."
                    className="h-9 min-w-0 flex-1 rounded-xl border border-[#ECEEF2] bg-white px-3 font-mono text-xs"
                  />
                </div>
              </div>
            ))}
          </div>

          <button
            type="submit"
            className="h-10 rounded-xl bg-[#E11D2E] px-6 text-[13px] font-medium text-white hover:bg-[#C81626]"
          >
            Save &amp; Publish Category Cards
          </button>
        </form>
      )}

      {/* Tab 2: Announcement Bar */}
      {tab === "announcement" && (
        <form
          onSubmit={saveAnnouncement}
          className="space-y-4 rounded-2xl border border-[#ECEEF2] bg-white p-6"
        >
          <label className="flex items-center gap-2.5 text-[14px] font-medium text-[#111111]">
            <input
              type="checkbox"
              checked={annEnabled}
              onChange={(e) => setAnnEnabled(e.target.checked)}
              className="h-4 w-4 accent-[#E11D2E]"
            />
            <span>Show Top Announcement Offer Bar</span>
          </label>

          <label className="block">
            <span className="mb-1.5 block text-[13px] font-medium text-[#6B7280]">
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
            <span className="mb-1.5 block text-[13px] font-medium text-[#6B7280]">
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
            className="h-10 rounded-xl bg-[#E11D2E] px-6 text-[13px] font-medium text-white hover:bg-[#C81626]"
          >
            Save &amp; Publish Announcement
          </button>
        </form>
      )}

      {/* Tab 3: Hero Section (Lightweight Dropdown — ZERO Video Playback in Admin) */}
      {tab === "hero" && (
        <form
          onSubmit={saveHero}
          className="space-y-5 rounded-2xl border border-[#ECEEF2] bg-white p-6"
        >
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <label className="block">
              <span className="mb-1.5 block text-[13px] font-medium text-[#111111]">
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
              <span className="mb-1.5 block text-[13px] font-medium text-[#111111]">
                Hero Headline
              </span>
              <input
                type="text"
                required
                value={heroHeadline}
                onChange={(e) => setHeroHeadline(e.target.value)}
                className="h-10 w-full rounded-xl border border-[#ECEEF2] bg-[#F6F7F9] px-3.5 text-[13px] font-medium"
              />
            </label>
            <label className="block">
              <span className="mb-1.5 block text-[13px] font-medium text-[#111111]">
                Button Text
              </span>
              <input
                type="text"
                required
                value={heroCtaText}
                onChange={(e) => setHeroCtaText(e.target.value)}
                className="h-10 w-full rounded-xl border border-[#ECEEF2] bg-[#F6F7F9] px-3.5 text-[13px]"
              />
            </label>
            <label className="block">
              <span className="mb-1.5 block text-[13px] font-medium text-[#111111]">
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

          {/* Media Type Dropdown (No heavy video player) */}
          <div className="space-y-3 rounded-2xl border border-[#ECEEF2] bg-[#F6F7F9]/60 p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-[13px] font-medium text-[#111111]">
                Hero Background Type
              </span>
              <select
                value={heroMediaType}
                onChange={(e) =>
                  setHeroMediaType(e.target.value as "video" | "image")
                }
                className="h-9 rounded-xl border border-[#ECEEF2] bg-white px-3 text-[13px] font-medium text-[#111111] focus:border-[#111111] focus:outline-none"
              >
                <option value="video">Video</option>
                <option value="image">Photo</option>
              </select>
            </div>

            {heroMediaType === "video" ? (
              <div className="space-y-3">
                <div>
                  <span className="mb-1 block text-[12px] font-medium text-[#6B7280]">
                    Primary Video Link (or Upload MP4)
                  </span>
                  <div className="flex flex-wrap items-center gap-2">
                    <input
                      type="text"
                      value={heroVideoUrl}
                      onChange={(e) => setHeroVideoUrl(e.target.value)}
                      placeholder="/videos/hero-bg.mp4 or https://...mp4"
                      className="h-10 min-w-[220px] flex-1 rounded-xl border border-[#ECEEF2] bg-white px-3.5 font-mono text-xs"
                    />
                    <label className="inline-flex h-10 cursor-pointer items-center gap-1.5 rounded-xl border border-[#ECEEF2] bg-white px-3.5 text-[12px] font-medium text-[#111111] hover:border-[#111111]">
                      {uploadingSlot === "hero-video" ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin text-[#E11D2E]" />
                      ) : (
                        <Upload className="h-3.5 w-3.5 text-[#E11D2E]" />
                      )}
                      <span>Upload MP4</span>
                      <input
                        type="file"
                        accept="video/mp4,video/webm"
                        className="hidden"
                        onChange={(e) =>
                          void handleSlotUpload(
                            "hero-video",
                            e.target.files?.[0],
                            "video",
                            setHeroVideoUrl
                          )
                        }
                      />
                    </label>
                  </div>
                </div>

                <div>
                  <span className="mb-1 block text-[12px] font-medium text-[#6B7280]">
                    Alternative / Backup Video Link (Optional)
                  </span>
                  <input
                    type="text"
                    value={heroAltVideoUrl}
                    onChange={(e) => setHeroAltVideoUrl(e.target.value)}
                    placeholder="https://...backup-hero.mp4"
                    className="h-10 w-full rounded-xl border border-[#ECEEF2] bg-white px-3.5 font-mono text-xs"
                  />
                </div>

                <div className="flex items-center gap-2 rounded-xl border border-[#ECEEF2] bg-white px-3 py-2 text-[12px] text-[#6B7280]">
                  <Film className="h-4 w-4 shrink-0 text-[#E11D2E]" />
                  <span className="truncate font-mono">
                    Active: {heroVideoUrl || "/videos/hero-bg.mp4"}
                  </span>
                </div>
              </div>
            ) : (
              <div className="space-y-3">
                <div className="flex flex-wrap items-center gap-2">
                  <label className="inline-flex h-10 cursor-pointer items-center gap-1.5 rounded-xl border border-[#ECEEF2] bg-white px-3.5 text-[12px] font-medium text-[#111111] hover:border-[#111111]">
                    {uploadingSlot === "hero-image" ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin text-[#E11D2E]" />
                    ) : (
                      <Upload className="h-3.5 w-3.5 text-[#E11D2E]" />
                    )}
                    <span>Upload Photo</span>
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) =>
                        void handleSlotUpload(
                          "hero-image",
                          e.target.files?.[0],
                          "image",
                          setHeroImageUrl
                        )
                      }
                    />
                  </label>
                  <input
                    type="text"
                    value={heroImageUrl}
                    onChange={(e) => setHeroImageUrl(e.target.value)}
                    placeholder="Or paste Hero photo URL..."
                    className="h-10 min-w-[220px] flex-1 rounded-xl border border-[#ECEEF2] bg-white px-3.5 font-mono text-xs"
                  />
                </div>
                {heroImageUrl && (
                  <div className="flex items-center gap-3 rounded-xl border border-[#ECEEF2] bg-white p-2">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={heroImageUrl}
                      alt="Hero photo"
                      className="h-14 w-24 shrink-0 rounded-lg object-cover"
                    />
                    <span className="truncate font-mono text-[11px] text-[#6B7280]">
                      Photo ready
                    </span>
                  </div>
                )}
              </div>
            )}
          </div>

          <button
            type="submit"
            className="h-10 rounded-xl bg-[#E11D2E] px-6 text-[13px] font-medium text-white hover:bg-[#C81626]"
          >
            Save &amp; Publish Hero
          </button>
        </form>
      )}

      {/* Tab 4: Showcase Section (Lightweight Dropdown — ZERO Video Playback in Admin) */}
      {tab === "showcase" && (
        <form
          onSubmit={saveShowcase}
          className="space-y-6 rounded-2xl border border-[#ECEEF2] bg-white p-6"
        >
          {/* Center Media: Video or Photo Dropdown */}
          <div className="space-y-3 rounded-2xl border border-[#ECEEF2] bg-[#F6F7F9]/60 p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-[14px] font-medium text-[#111111]">
                  Center Showcase Media (Zoom Frame)
                </h3>
                <p className="text-[12px] text-[#6B7280]">
                  Select Video or Photo. Scroll animation on the website stays unchanged.
                </p>
              </div>
              <select
                value={showcaseMediaType}
                onChange={(e) =>
                  setShowcaseMediaType(e.target.value as "video" | "image")
                }
                className="h-9 rounded-xl border border-[#ECEEF2] bg-white px-3 text-[13px] font-medium text-[#111111] focus:border-[#111111] focus:outline-none"
              >
                <option value="video">Video</option>
                <option value="image">Photo</option>
              </select>
            </div>

            {showcaseMediaType === "video" ? (
              <div className="space-y-3">
                <div>
                  <span className="mb-1 block text-[12px] font-medium text-[#6B7280]">
                    Primary Video Link (or Upload MP4)
                  </span>
                  <div className="flex flex-wrap items-center gap-2">
                    <input
                      type="text"
                      value={showcaseVideoUrl}
                      onChange={(e) => setShowcaseVideoUrl(e.target.value)}
                      placeholder="/videos/showcase.mp4 or https://...mp4"
                      className="h-10 min-w-[220px] flex-1 rounded-xl border border-[#ECEEF2] bg-white px-3.5 font-mono text-xs"
                    />
                    <label className="inline-flex h-10 cursor-pointer items-center gap-1.5 rounded-xl border border-[#ECEEF2] bg-white px-3.5 text-[12px] font-medium text-[#111111] hover:border-[#111111]">
                      {uploadingSlot === "showcase-video" ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin text-[#E11D2E]" />
                      ) : (
                        <Upload className="h-3.5 w-3.5 text-[#E11D2E]" />
                      )}
                      <span>Upload MP4</span>
                      <input
                        type="file"
                        accept="video/mp4,video/webm"
                        className="hidden"
                        onChange={(e) =>
                          void handleSlotUpload(
                            "showcase-video",
                            e.target.files?.[0],
                            "video",
                            setShowcaseVideoUrl
                          )
                        }
                      />
                    </label>
                  </div>
                </div>

                <div>
                  <span className="mb-1 block text-[12px] font-medium text-[#6B7280]">
                    Alternative / Backup Video Link (Optional)
                  </span>
                  <input
                    type="text"
                    value={showcaseAltVideoUrl}
                    onChange={(e) => setShowcaseAltVideoUrl(e.target.value)}
                    placeholder="https://...backup-showcase.mp4"
                    className="h-10 w-full rounded-xl border border-[#ECEEF2] bg-white px-3.5 font-mono text-xs"
                  />
                </div>

                <div className="flex items-center gap-2 rounded-xl border border-[#ECEEF2] bg-white px-3 py-2 text-[12px] text-[#6B7280]">
                  <Film className="h-4 w-4 shrink-0 text-[#E11D2E]" />
                  <span className="truncate font-mono">
                    Active: {showcaseVideoUrl || "/videos/showcase.mp4"}
                  </span>
                </div>
              </div>
            ) : (
              <div className="space-y-3">
                <div className="flex flex-wrap items-center gap-2">
                  <label className="inline-flex h-10 cursor-pointer items-center gap-1.5 rounded-xl border border-[#ECEEF2] bg-white px-3.5 text-[12px] font-medium text-[#111111] hover:border-[#111111]">
                    {uploadingSlot === "showcase-image" ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin text-[#E11D2E]" />
                    ) : (
                      <Upload className="h-3.5 w-3.5 text-[#E11D2E]" />
                    )}
                    <span>Upload Photo</span>
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) =>
                        void handleSlotUpload(
                          "showcase-image",
                          e.target.files?.[0],
                          "image",
                          setShowcaseImageUrl
                        )
                      }
                    />
                  </label>
                  <input
                    type="text"
                    value={showcaseImageUrl}
                    onChange={(e) => setShowcaseImageUrl(e.target.value)}
                    placeholder="Or paste Center photo URL..."
                    className="h-10 min-w-[220px] flex-1 rounded-xl border border-[#ECEEF2] bg-white px-3.5 font-mono text-xs"
                  />
                </div>
                {showcaseImageUrl && (
                  <div className="flex items-center gap-3 rounded-xl border border-[#ECEEF2] bg-white p-2">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={showcaseImageUrl}
                      alt="Showcase center photo"
                      className="h-14 w-24 shrink-0 rounded-lg object-cover"
                    />
                    <span className="truncate font-mono text-[11px] text-[#6B7280]">
                      Photo ready
                    </span>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Two Floating Side Photos (Left & Right) */}
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {/* Left Floating Photo */}
            <div className="space-y-3 rounded-2xl border border-[#ECEEF2] bg-[#F6F7F9]/60 p-4">
              <div className="flex items-center justify-between">
                <span className="text-[13px] font-medium text-[#111111]">
                  Left Side Photo
                </span>
                {showcaseLeftImage && (
                  <button
                    type="button"
                    onClick={() => setShowcaseLeftImage("")}
                    className="text-[11px] font-medium text-[#6B7280] hover:text-[#E11D2E]"
                  >
                    Reset default
                  </button>
                )}
              </div>
              <div className="flex items-center gap-2">
                <label className="inline-flex h-9 shrink-0 cursor-pointer items-center gap-1.5 rounded-xl border border-[#ECEEF2] bg-white px-3 text-[12px] font-medium text-[#111111] hover:border-[#111111]">
                  {uploadingSlot === "showcase-left" ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin text-[#E11D2E]" />
                  ) : (
                    <Upload className="h-3.5 w-3.5 text-[#E11D2E]" />
                  )}
                  <span>Upload</span>
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) =>
                      void handleSlotUpload(
                        "showcase-left",
                        e.target.files?.[0],
                        "image",
                        setShowcaseLeftImage
                      )
                    }
                  />
                </label>
                <input
                  type="text"
                  value={showcaseLeftImage}
                  onChange={(e) => setShowcaseLeftImage(e.target.value)}
                  placeholder="Or paste photo URL..."
                  className="h-9 min-w-0 flex-1 rounded-xl border border-[#ECEEF2] bg-white px-3 font-mono text-xs"
                />
              </div>
              {showcaseLeftImage && (
                <div className="flex items-center gap-3 rounded-xl border border-[#ECEEF2] bg-white p-2">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={showcaseLeftImage}
                    alt="Left showcase photo"
                    className="h-12 w-16 shrink-0 rounded-lg object-cover"
                  />
                  <span className="truncate font-mono text-[11px] text-[#6B7280]">
                    Custom left photo set
                  </span>
                </div>
              )}
            </div>

            {/* Right Floating Photo */}
            <div className="space-y-3 rounded-2xl border border-[#ECEEF2] bg-[#F6F7F9]/60 p-4">
              <div className="flex items-center justify-between">
                <span className="text-[13px] font-medium text-[#111111]">
                  Right Side Photo
                </span>
                {showcaseRightImage && (
                  <button
                    type="button"
                    onClick={() => setShowcaseRightImage("")}
                    className="text-[11px] font-medium text-[#6B7280] hover:text-[#E11D2E]"
                  >
                    Reset default
                  </button>
                )}
              </div>
              <div className="flex items-center gap-2">
                <label className="inline-flex h-9 shrink-0 cursor-pointer items-center gap-1.5 rounded-xl border border-[#ECEEF2] bg-white px-3 text-[12px] font-medium text-[#111111] hover:border-[#111111]">
                  {uploadingSlot === "showcase-right" ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin text-[#E11D2E]" />
                  ) : (
                    <Upload className="h-3.5 w-3.5 text-[#E11D2E]" />
                  )}
                  <span>Upload</span>
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) =>
                      void handleSlotUpload(
                        "showcase-right",
                        e.target.files?.[0],
                        "image",
                        setShowcaseRightImage
                      )
                    }
                  />
                </label>
                <input
                  type="text"
                  value={showcaseRightImage}
                  onChange={(e) => setShowcaseRightImage(e.target.value)}
                  placeholder="Or paste photo URL..."
                  className="h-9 min-w-0 flex-1 rounded-xl border border-[#ECEEF2] bg-white px-3 font-mono text-xs"
                />
              </div>
              {showcaseRightImage && (
                <div className="flex items-center gap-3 rounded-xl border border-[#ECEEF2] bg-white p-2">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={showcaseRightImage}
                    alt="Right showcase photo"
                    className="h-12 w-16 shrink-0 rounded-lg object-cover"
                  />
                  <span className="truncate font-mono text-[11px] text-[#6B7280]">
                    Custom right photo set
                  </span>
                </div>
              )}
            </div>
          </div>

          <button
            type="submit"
            className="h-10 rounded-xl bg-[#E11D2E] px-6 text-[13px] font-medium text-white hover:bg-[#C81626]"
          >
            Save &amp; Publish Showcase
          </button>
        </form>
      )}
    </div>
  );
}
