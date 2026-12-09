"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type DragEvent,
  type FormEvent,
  type MouseEvent,
  type PointerEvent as ReactPointerEvent,
} from "react";
import {
  ArrowDown,
  ArrowUp,
  Check,
  ExternalLink,
  Plus,
  RefreshCw,
  Search,
  Trash2,
  Upload,
  X,
} from "lucide-react";
import { formatPrice } from "@/src/config/store";

interface AdminLookHotspot {
  localId: string;
  pinNumber: number;
  xPercent: number;
  yPercent: number;
  productId: string;
  productName: string;
  productPrice: number;
  productImage: string;
  productStock: number;
}

interface AdminLookRecord {
  id: string;
  title: string;
  subtitle: string;
  modelImage: string;
  sortOrder: number;
  bundleDiscountPercent: number;
  isActive: boolean;
  hotspots: Omit<AdminLookHotspot, "localId">[];
}

interface CatalogPickerProduct {
  id: string;
  name: string;
  brand: string | null;
  price: number;
  image: string;
  stock: number;
}

/**
 * Vercel-safe client-side image optimizer.
 * Preserves transparent PNG cutouts when uploading PNG files, or compresses JPG/WebP cleanly.
 */
async function compressAvatarPhoto(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error("Could not read selected file."));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error("Invalid image file."));
      img.onload = () => {
        const maxDim = 1280;
        let { width, height } = img;
        if (width > maxDim || height > maxDim) {
          if (width >= height) {
            height = Math.round((height * maxDim) / width);
            width = maxDim;
          } else {
            width = Math.round((width * maxDim) / height);
            height = maxDim;
          }
        }
        const canvas = document.createElement("canvas");
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext("2d");
        if (!ctx) {
          resolve(String(reader.result));
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        // Keep WebP with alpha transparency (supports transparent PNGs at ~5x smaller size!)
        const webp = canvas.toDataURL("image/webp", 0.84);
        if (webp.startsWith("data:image/webp")) {
          resolve(webp);
        } else if (file.type === "image/png") {
          resolve(canvas.toDataURL("image/png"));
        } else {
          resolve(canvas.toDataURL("image/jpeg", 0.84));
        }
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}

export function AdminLookbookManager({
  onSavedMessage,
}: {
  onSavedMessage?: (msg: string) => void;
}) {
  const [looks, setLooks] = useState<AdminLookRecord[]>([]);
  const [catalogProducts, setCatalogProducts] = useState<CatalogPickerProduct[]>(
    []
  );
  const [loading, setLoading] = useState(true);
  const [refreshingProducts, setRefreshingProducts] = useState(false);

  // Editor form state
  const [editingLookId, setEditingLookId] = useState<string | null>(null);
  const [title, setTitle] = useState("");
  const [subtitle, setSubtitle] = useState("");
  const [modelImage, setModelImage] = useState("");
  const [bundleDiscountPercent, setBundleDiscountPercent] = useState(10);
  const [isActive, setIsActive] = useState(true);
  const [hotspots, setHotspots] = useState<AdminLookHotspot[]>([]);
  const [activePinLocalId, setActivePinLocalId] = useState<string | null>(null);

  // Dragging pin & upload UI states
  const canvasRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const draggingPinIdRef = useRef<string | null>(null);
  const didDragRef = useRef(false);

  const [isDragOverFile, setIsDragOverFile] = useState(false);
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [productSearch, setProductSearch] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const cloudinaryCloud = process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME;
  const cloudinaryPreset = process.env.NEXT_PUBLIC_CLOUDINARY_UPLOAD_PRESET;

  const populateEditor = useCallback((look: AdminLookRecord) => {
    setEditingLookId(look.id);
    setTitle(look.title);
    setSubtitle(look.subtitle || "");
    setModelImage(look.modelImage);
    setBundleDiscountPercent(look.bundleDiscountPercent);
    setIsActive(look.isActive);
    const mapped = look.hotspots.map((h, i) => ({
      ...h,
      localId: `${look.id}-pin-${i}-${Date.now()}`,
      pinNumber: i + 1,
    }));
    setHotspots(mapped);
    setActivePinLocalId(mapped[0]?.localId ?? null);
    setError(null);
  }, []);

  const startNewLook = () => {
    setEditingLookId(null);
    setTitle(`Look ${String(looks.length + 1).padStart(2, "0")}`);
    setSubtitle("");
    setModelImage("");
    setBundleDiscountPercent(10);
    setIsActive(true);
    setHotspots([]);
    setActivePinLocalId(null);
    setError(null);
  };

  const loadProducts = useCallback(async () => {
    setRefreshingProducts(true);
    try {
      const res = await fetch("/api/admin/products");
      if (!res.ok) return;
      const data = await res.json();
      const rows = (data.products ?? []) as {
        id: string;
        name: string;
        brand: string | null;
        regularPrice: number;
        salePrice: number | null;
        images: unknown;
        variants: { stock: number }[];
      }[];

      setCatalogProducts(
        rows.map((p) => {
          const imgs = Array.isArray(p.images)
            ? p.images.filter((x): x is string => typeof x === "string")
            : [];
          return {
            id: p.id,
            name: p.name,
            brand: p.brand,
            price:
              p.salePrice !== null && p.salePrice < p.regularPrice
                ? p.salePrice
                : p.regularPrice,
            image: imgs[0] ?? "",
            stock: p.variants.reduce((s, v) => s + v.stock, 0),
          };
        })
      );
    } finally {
      setRefreshingProducts(false);
    }
  }, []);

  const loadLooks = useCallback(
    async (selectId?: string | null) => {
      const res = await fetch("/api/admin/lookbook");
      if (!res.ok) return;
      const data = await res.json();
      const loaded: AdminLookRecord[] = data.looks ?? [];
      setLooks(loaded);

      if (selectId) {
        const found = loaded.find((l) => l.id === selectId);
        if (found) populateEditor(found);
      } else if (loaded.length > 0 && !editingLookId && !title) {
        populateEditor(loaded[0]);
      }
    },
    [editingLookId, populateEditor, title]
  );

  useEffect(() => {
    const id = window.setTimeout(() => {
      void (async () => {
        setLoading(true);
        await Promise.all([loadLooks(), loadProducts()]);
        setLoading(false);
      })();
    }, 0);
    return () => window.clearTimeout(id);
    // Initial mount load
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handlePhotoUpload = async (file: File) => {
    if (!file.type.startsWith("image/")) {
      setError("Please choose an image file (PNG, JPG, or WebP).");
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      setError("Photo must be under 10MB.");
      return;
    }

    setError(null);
    setUploadingPhoto(true);
    try {
      if (cloudinaryCloud && cloudinaryPreset) {
        const fd = new FormData();
        fd.append("file", file);
        fd.append("upload_preset", cloudinaryPreset);
        const res = await fetch(
          `https://api.cloudinary.com/v1_1/${cloudinaryCloud}/image/upload`,
          { method: "POST", body: fd }
        );
        const data = await res.json();
        if (res.ok && data.secure_url) {
          setModelImage(data.secure_url);
          return;
        }
      }
      const compressed = await compressAvatarPhoto(file);
      setModelImage(compressed);
    } catch {
      setError("Could not upload photo. Please try again.");
    } finally {
      setUploadingPhoto(false);
    }
  };

  const handleFileDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragOverFile(false);
    const file = e.dataTransfer.files?.[0];
    if (file) void handlePhotoUpload(file);
  };

  const clampPct = (val: number) =>
    Number(Math.min(97, Math.max(3, val)).toFixed(1));

  // Click anywhere on avatar canvas -> drop next numbered pin
  const handleCanvasClick = (e: MouseEvent<HTMLDivElement>) => {
    if (didDragRef.current) {
      didDragRef.current = false;
      return;
    }
    if (!modelImage || !canvasRef.current) return;

    const rect = canvasRef.current.getBoundingClientRect();
    const xPercent = clampPct(((e.clientX - rect.left) / rect.width) * 100);
    const yPercent = clampPct(((e.clientY - rect.top) / rect.height) * 100);

    const newLocalId = `pin-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    const nextPin: AdminLookHotspot = {
      localId: newLocalId,
      pinNumber: hotspots.length + 1,
      xPercent,
      yPercent,
      productId: "",
      productName: "",
      productPrice: 0,
      productImage: "",
      productStock: 0,
    };

    setHotspots((prev) => [...prev, nextPin]);
    setActivePinLocalId(newLocalId);
    setProductSearch("");
  };

  // Drag existing pins smoothly across avatar photo
  const handlePinPointerDown = (
    e: ReactPointerEvent<HTMLButtonElement>,
    localId: string
  ) => {
    e.stopPropagation();
    draggingPinIdRef.current = localId;
    didDragRef.current = false;
    setActivePinLocalId(localId);
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const handlePinPointerMove = (e: ReactPointerEvent<HTMLButtonElement>) => {
    const pinId = draggingPinIdRef.current;
    if (!pinId || !canvasRef.current) return;

    didDragRef.current = true;
    const rect = canvasRef.current.getBoundingClientRect();
    const xPercent = clampPct(((e.clientX - rect.left) / rect.width) * 100);
    const yPercent = clampPct(((e.clientY - rect.top) / rect.height) * 100);

    setHotspots((prev) =>
      prev.map((h) =>
        h.localId === pinId ? { ...h, xPercent, yPercent } : h
      )
    );
  };

  const handlePinPointerUp = () => {
    draggingPinIdRef.current = null;
  };

  const removePin = (localId: string) => {
    setHotspots((prev) => {
      const next = prev
        .filter((h) => h.localId !== localId)
        .map((h, idx) => ({ ...h, pinNumber: idx + 1 }));
      if (activePinLocalId === localId) {
        setActivePinLocalId(next[0]?.localId ?? null);
      }
      return next;
    });
  };

  const attachProductToActivePin = (prod: CatalogPickerProduct) => {
    if (!activePinLocalId) return;
    setHotspots((prev) =>
      prev.map((h) =>
        h.localId === activePinLocalId
          ? {
              ...h,
              productId: prod.id,
              productName: prod.name,
              productPrice: prod.price,
              productImage: prod.image,
              productStock: prod.stock,
            }
          : h
      )
    );
  };

  const handleSaveLook = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!title.trim()) {
      setError("Please enter a Look Name.");
      return;
    }
    if (!modelImage.trim()) {
      setError("Please upload an avatar photo first.");
      return;
    }
    const unlinkedPin = hotspots.find((h) => !h.productId);
    if (unlinkedPin) {
      setActivePinLocalId(unlinkedPin.localId);
      setError(
        `Please pick a product for Pin ${unlinkedPin.pinNumber} (or remove that pin).`
      );
      return;
    }

    setSaving(true);
    try {
      const payload = {
        title: title.trim(),
        subtitle: subtitle.trim() || null,
        modelImage: modelImage.trim(),
        bundleDiscountPercent: Math.max(
          0,
          Math.min(50, Number(bundleDiscountPercent) || 0)
        ),
        isActive,
        hotspots: hotspots.map((h, idx) => ({
          pinNumber: idx + 1,
          xPercent: h.xPercent,
          yPercent: h.yPercent,
          productId: h.productId,
        })),
      };

      const url = editingLookId
        ? `/api/admin/lookbook/${editingLookId}`
        : "/api/admin/lookbook";
      const res = await fetch(url, {
        method: editingLookId ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Could not save look.");
        return;
      }

      const savedId = data.look?.id ?? editingLookId;
      await loadLooks(savedId);
      onSavedMessage?.("Look saved & live on homepage!");
    } catch {
      setError("Network error while saving look.");
    } finally {
      setSaving(false);
    }
  };

  const handleToggleLookStatus = async (look: AdminLookRecord) => {
    const res = await fetch(`/api/admin/lookbook/${look.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ isActive: !look.isActive }),
    });
    if (res.ok) {
      if (editingLookId === look.id) setIsActive(!look.isActive);
      await loadLooks(editingLookId);
      onSavedMessage?.(
        !look.isActive ? `"${look.title}" is now Live.` : `"${look.title}" hidden.`
      );
    }
  };

  const handleDeleteLook = async (look: AdminLookRecord) => {
    if (!window.confirm(`Delete "${look.title}" permanently?`)) return;
    const res = await fetch(`/api/admin/lookbook/${look.id}`, {
      method: "DELETE",
    });
    if (res.ok) {
      if (editingLookId === look.id) {
        startNewLook();
      }
      await loadLooks();
      onSavedMessage?.(`Deleted "${look.title}".`);
    }
  };

  const handleReorder = async (idx: number, dir: -1 | 1) => {
    const target = idx + dir;
    if (target < 0 || target >= looks.length) return;
    const reordered = [...looks];
    [reordered[idx], reordered[target]] = [reordered[target], reordered[idx]];
    setLooks(reordered);

    await fetch("/api/admin/lookbook/reorder", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ orderedIds: reordered.map((l) => l.id) }),
    });
    onSavedMessage?.("Look order updated on homepage!");
  };

  const filteredCatalog = useMemo(() => {
    const q = productSearch.trim().toLowerCase();
    if (!q) return catalogProducts.slice(0, 20);
    return catalogProducts
      .filter((p) =>
        `${p.name} ${p.brand ?? ""}`.toLowerCase().includes(q)
      )
      .slice(0, 20);
  }, [catalogProducts, productSearch]);

  const activePin =
    hotspots.find((h) => h.localId === activePinLocalId) ?? null;

  if (loading) {
    return (
      <div className="h-64 animate-pulse rounded-2xl border border-[#ECEEF2] bg-white" />
    );
  }

  return (
    <div className="space-y-5">
      {/* 1. 6-AVATAR OVERVIEW STRIP */}
      <div className="rounded-2xl border border-[#ECEEF2] bg-white p-4">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="font-sans text-sm font-bold text-[#111111]">
              Homepage Looks ({looks.filter((l) => l.isActive).length} Live ·
              Shows first 6 Live looks)
            </h3>
            <p className="font-sans text-xs text-[#6B7280]">
              Pick any look below to edit its photo, pins, or bundle discount —
              or reorder with the arrows.
            </p>
          </div>
          <button
            type="button"
            onClick={startNewLook}
            className="inline-flex h-9 items-center gap-1.5 rounded-full bg-[#E11D2E] px-4 font-sans text-xs font-semibold text-white transition-colors hover:bg-[#C81626]"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>Add New Look</span>
          </button>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {looks.map((look, idx) => {
            const isSelected = editingLookId === look.id;
            return (
              <div
                key={look.id}
                className={`flex items-center gap-3 rounded-2xl border p-2.5 transition-all ${
                  isSelected
                    ? "border-[#E11D2E] bg-[#FFF1F2]/50"
                    : "border-[#ECEEF2] bg-[#F6F7F9]/50 hover:border-[#111111]/30"
                }`}
              >
                {/* Avatar Thumb + Index */}
                <button
                  type="button"
                  onClick={() => populateEditor(look)}
                  className="relative h-16 w-12 shrink-0 overflow-hidden rounded-xl border border-[#ECEEF2] bg-white"
                >
                  {look.modelImage && (
                    /* eslint-disable-next-line @next/next/no-img-element */
                    <img
                      src={look.modelImage}
                      alt={look.title}
                      className="h-full w-full object-contain"
                    />
                  )}
                  <span className="absolute top-0.5 left-0.5 rounded-full bg-[#111111] px-1.5 py-0.2 font-mono text-[9px] font-bold text-white">
                    {String(idx + 1).padStart(2, "0")}
                  </span>
                </button>

                <div className="min-w-0 flex-1">
                  <button
                    type="button"
                    onClick={() => populateEditor(look)}
                    className="block truncate text-left font-sans text-xs font-bold text-[#111111] hover:text-[#E11D2E]"
                  >
                    {look.title}
                  </button>
                  <div className="mt-1 flex flex-wrap items-center gap-1.5">
                    <span className="font-mono text-[10px] text-[#6B7280]">
                      {look.hotspots.length} pieces
                    </span>
                    {look.bundleDiscountPercent > 0 && (
                      <span className="rounded-full bg-[#FFF1F2] px-2 py-0.5 font-mono text-[9px] font-bold text-[#E11D2E]">
                        {look.bundleDiscountPercent}% Bundle
                      </span>
                    )}
                  </div>

                  <div className="mt-2 flex flex-wrap items-center gap-1">
                    <button
                      type="button"
                      onClick={() => void handleToggleLookStatus(look)}
                      className={`rounded-full px-2 py-0.5 font-sans text-[10px] font-semibold ${
                        look.isActive
                          ? "bg-emerald-50 text-emerald-700"
                          : "bg-neutral-200 text-[#6B7280]"
                      }`}
                    >
                      {look.isActive ? "Live" : "Hidden"}
                    </button>
                    <button
                      type="button"
                      onClick={() => populateEditor(look)}
                      className="rounded-full border border-[#ECEEF2] bg-white px-2.5 py-0.5 font-sans text-[10px] font-semibold text-[#111111] hover:border-[#111111]"
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      disabled={idx === 0}
                      onClick={() => void handleReorder(idx, -1)}
                      title="Move up"
                      className="flex h-6 w-6 items-center justify-center rounded-full border border-[#ECEEF2] bg-white text-[#6B7280] hover:text-[#111111] disabled:opacity-30"
                    >
                      <ArrowUp className="h-3 w-3" />
                    </button>
                    <button
                      type="button"
                      disabled={idx === looks.length - 1}
                      onClick={() => void handleReorder(idx, 1)}
                      title="Move down"
                      className="flex h-6 w-6 items-center justify-center rounded-full border border-[#ECEEF2] bg-white text-[#6B7280] hover:text-[#111111] disabled:opacity-30"
                    >
                      <ArrowDown className="h-3 w-3" />
                    </button>
                    <button
                      type="button"
                      onClick={() => void handleDeleteLook(look)}
                      title="Delete look"
                      className="ml-auto flex h-6 w-6 items-center justify-center rounded-full bg-[#FFF1F2] text-[#E11D2E] hover:bg-[#E11D2E] hover:text-white"
                    >
                      <Trash2 className="h-3 w-3" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* 2. VISUAL CLICK-TO-PIN EDITOR + LIVE PRODUCT PICKER */}
      <form
        onSubmit={handleSaveLook}
        className="grid grid-cols-1 gap-5 lg:grid-cols-12"
      >
        {/* LEFT COLUMN (6 cols) — Avatar Photo Upload + Interactive Click-to-Pin Canvas */}
        <div className="space-y-4 rounded-2xl border border-[#ECEEF2] bg-white p-5 lg:col-span-6">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="font-sans text-sm font-bold text-[#111111]">
                1. Avatar Photo &amp; Pins
              </h3>
              <p className="font-sans text-[11px] text-[#6B7280]">
                Click anywhere on the outfit to drop a numbered pin. Drag any
                pin to adjust its spot.
              </p>
            </div>
            {modelImage && (
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="rounded-full border border-[#ECEEF2] bg-[#F6F7F9] px-3 py-1 font-sans text-[11px] font-semibold text-[#111111] hover:border-[#111111]"
              >
                Change Photo
              </button>
            )}
          </div>

          {/* Drag-and-Drop Avatar Upload Zone */}
          {!modelImage ? (
            <div
              onDragOver={(e) => {
                e.preventDefault();
                setIsDragOverFile(true);
              }}
              onDragLeave={() => setIsDragOverFile(false)}
              onDrop={handleFileDrop}
              onClick={() => fileInputRef.current?.click()}
              className={`flex aspect-[3/4] max-h-[480px] w-full cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed p-6 text-center transition-colors ${
                isDragOverFile
                  ? "border-[#E11D2E] bg-[#FFF1F2]"
                  : "border-[#ECEEF2] bg-[#F6F7F9] hover:border-[#111111]"
              }`}
            >
              <Upload className="h-8 w-8 text-[#E11D2E]" strokeWidth={1.8} />
              <p className="mt-3 font-sans text-sm font-bold text-[#111111]">
                {uploadingPhoto
                  ? "Uploading photo..."
                  : "Drop full-body avatar photo here, or click to browse"}
              </p>
              <p className="mt-1 max-w-xs font-sans text-xs text-[#6B7280]">
                Best results: Upload a full-body photo with a transparent (PNG)
                or pure white background.
              </p>
            </div>
          ) : (
            <div className="space-y-2">
              <div
                ref={canvasRef}
                onClick={handleCanvasClick}
                className="relative mx-auto aspect-[3/4] max-h-[500px] w-full max-w-[360px] cursor-crosshair overflow-hidden rounded-2xl border border-[#ECEEF2] bg-white shadow-inner select-none"
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={modelImage}
                  alt={title || "Avatar preview"}
                  draggable={false}
                  className="h-full w-full object-contain object-bottom"
                />

                {hotspots.map((h) => {
                  const isFocused = h.localId === activePinLocalId;
                  const isUnlinked = !h.productId;
                  return (
                    <div
                      key={h.localId}
                      style={{ left: `${h.xPercent}%`, top: `${h.yPercent}%` }}
                      className="absolute z-20 -translate-x-1/2 -translate-y-1/2"
                    >
                      <button
                        type="button"
                        onPointerDown={(e) => handlePinPointerDown(e, h.localId)}
                        onPointerMove={handlePinPointerMove}
                        onPointerUp={handlePinPointerUp}
                        onClick={(e) => {
                          e.stopPropagation();
                          setActivePinLocalId(h.localId);
                        }}
                        title={
                          h.productName
                            ? `Pin ${h.pinNumber}: ${h.productName} (Drag to move)`
                            : `Pin ${h.pinNumber}: Pick a product on the right`
                        }
                        className={`flex h-8 w-8 cursor-grab items-center justify-center rounded-full border-2 font-mono text-xs font-bold shadow-md active:cursor-grabbing ${
                          isFocused
                            ? "scale-110 border-[#E11D2E] bg-[#E11D2E] text-white"
                            : isUnlinked
                              ? "border-amber-500 bg-amber-100 text-amber-900"
                              : "border-[#111111] bg-white text-[#111111]"
                        }`}
                      >
                        {h.pinNumber}
                      </button>

                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          removePin(h.localId);
                        }}
                        aria-label={`Remove pin ${h.pinNumber}`}
                        className="absolute -top-1.5 -right-1.5 flex h-4.5 w-4.5 items-center justify-center rounded-full bg-[#111111] text-white hover:bg-[#E11D2E]"
                      >
                        <X className="h-2.5 w-2.5" strokeWidth={2.5} />
                      </button>
                    </div>
                  );
                })}
              </div>

              <p className="text-center font-sans text-[11px] text-[#6B7280]">
                Best results: Upload a full-body photo with a transparent (PNG)
                or pure white background.
              </p>
            </div>
          )}

          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            className="hidden"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) {
                void handlePhotoUpload(file);
                e.target.value = "";
              }
            }}
          />

          {/* Optional Direct Photo URL Paste */}
          <label className="block">
            <span className="mb-1 block font-sans text-[11px] font-medium text-[#6B7280]">
              Or paste photo link directly
            </span>
            <input
              type="text"
              value={modelImage}
              onChange={(e) => setModelImage(e.target.value)}
              placeholder="/images/looks/look-1.png or https://..."
              className="h-9 w-full rounded-full border border-[#ECEEF2] bg-[#F6F7F9] px-3.5 font-mono text-xs text-[#111111] focus:border-[#111111] focus:bg-white focus:outline-none"
            />
          </label>
        </div>

        {/* RIGHT COLUMN (6 cols) — Look Settings + Linked Pins + Live Product Search Picker */}
        <div className="space-y-4 rounded-2xl border border-[#ECEEF2] bg-white p-5 lg:col-span-6">
          <div className="flex items-center justify-between">
            <h3 className="font-sans text-sm font-bold text-[#111111]">
              2. Look Details &amp; Linked Products
            </h3>
            <span className="rounded-full bg-[#F6F7F9] px-2.5 py-0.5 font-mono text-[10px] font-bold text-[#6B7280]">
              {editingLookId ? "Editing Saved Look" : "Creating New Look"}
            </span>
          </div>

          {error && (
            <div className="rounded-2xl border border-[#E11D2E]/30 bg-[#FFF1F2] px-3.5 py-2.5 font-sans text-xs font-medium text-[#C81626]">
              {error}
            </div>
          )}

          {/* Core Look Fields */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <label className="block">
              <span className="mb-1 block font-sans text-xs font-semibold text-[#111111]">
                Look Name *
              </span>
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. The City Edit"
                className="h-10 w-full rounded-xl border border-[#ECEEF2] bg-[#F6F7F9] px-3.5 text-sm text-[#111111] focus:border-[#111111] focus:bg-white focus:outline-none"
              />
            </label>

            <label className="block">
              <span className="mb-1 block font-sans text-xs font-semibold text-[#111111]">
                Short Subtitle (Optional)
              </span>
              <input
                type="text"
                value={subtitle}
                onChange={(e) => setSubtitle(e.target.value)}
                placeholder="e.g. Heavyweight Street Layering"
                className="h-10 w-full rounded-xl border border-[#ECEEF2] bg-[#F6F7F9] px-3.5 text-sm text-[#111111] focus:border-[#111111] focus:bg-white focus:outline-none"
              />
            </label>
          </div>

          {/* Bundle Discount & Live Status */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <span className="mb-1 block font-sans text-xs font-semibold text-[#111111]">
                Bundle Discount (%)
              </span>
              <div className="flex items-center gap-1.5">
                <input
                  type="number"
                  min={0}
                  max={50}
                  value={bundleDiscountPercent}
                  onChange={(e) =>
                    setBundleDiscountPercent(
                      Math.max(0, Math.min(50, Number(e.target.value) || 0))
                    )
                  }
                  className="h-9 w-16 rounded-xl border border-[#ECEEF2] bg-[#F6F7F9] px-2.5 text-center font-mono text-xs font-bold text-[#111111]"
                />
                {[0, 5, 10, 15].map((pct) => (
                  <button
                    key={pct}
                    type="button"
                    onClick={() => setBundleDiscountPercent(pct)}
                    className={`h-9 rounded-full px-3 font-mono text-xs font-bold transition-colors ${
                      bundleDiscountPercent === pct
                        ? "bg-[#E11D2E] text-white"
                        : "bg-[#F6F7F9] text-[#6B7280] hover:text-[#111111]"
                    }`}
                  >
                    {pct}%
                  </button>
                ))}
              </div>
            </div>

            <label className="block">
              <span className="mb-1 block font-sans text-xs font-semibold text-[#111111]">
                Status
              </span>
              <select
                value={isActive ? "live" : "hidden"}
                onChange={(e) => setIsActive(e.target.value === "live")}
                className="h-9 w-full rounded-xl border border-[#ECEEF2] bg-[#F6F7F9] px-3 font-sans text-xs font-semibold text-[#111111]"
              >
                <option value="live">Live on Homepage</option>
                <option value="hidden">Hidden</option>
              </select>
            </label>
          </div>

          {/* Linked Pins List (Cleanly supports 5+ pieces per look) */}
          <div className="space-y-2 border-t border-[#ECEEF2] pt-3">
            <div className="flex items-center justify-between gap-2">
              <p className="font-sans text-xs font-bold text-[#111111]">
                Pins on this Outfit ({hotspots.length})
              </p>
              <span className="font-sans text-[10px] text-[#6B7280]">
                5+ pieces supported (Cap, Shades, Top, Pant, Bag, Shoes)
              </span>
            </div>
            {hotspots.length === 0 ? (
              <p className="rounded-xl border border-dashed border-[#ECEEF2] bg-[#F6F7F9]/60 p-3 text-center font-sans text-xs text-[#6B7280]">
                Click anywhere on the avatar photo on the left to drop Pin 1.
              </p>
            ) : (
              <div className="max-h-60 space-y-1.5 overflow-y-auto pr-1">
                {hotspots.map((h) => {
                  const isFocused = h.localId === activePinLocalId;
                  return (
                    <div
                      key={h.localId}
                      onClick={() => setActivePinLocalId(h.localId)}
                      className={`flex cursor-pointer items-center justify-between gap-2 rounded-xl border p-2 text-xs transition-colors ${
                        isFocused
                          ? "border-[#E11D2E] bg-[#FFF1F2]/50"
                          : "border-[#ECEEF2] bg-[#F6F7F9]/50 hover:border-[#111111]/30"
                      }`}
                    >
                      <div className="flex min-w-0 items-center gap-2.5">
                        <span
                          className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full font-mono text-[11px] font-bold ${
                            isFocused
                              ? "bg-[#E11D2E] text-white"
                              : "bg-[#111111] text-white"
                          }`}
                        >
                          {h.pinNumber}
                        </span>
                        {h.productImage && (
                          <div className="h-8 w-8 shrink-0 overflow-hidden rounded-lg bg-white">
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img
                              src={h.productImage}
                              alt=""
                              className="h-full w-full object-cover"
                            />
                          </div>
                        )}
                        <div className="min-w-0">
                          <p className="truncate font-semibold text-[#111111]">
                            {h.productName || "Click a product below to link →"}
                          </p>
                          <p className="font-mono text-[10px] text-[#6B7280]">
                            {h.productId
                              ? `${formatPrice(h.productPrice)} · ${h.productStock} in stock`
                              : `Spot: ${h.xPercent}%, ${h.yPercent}%`}
                          </p>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          removePin(h.localId);
                        }}
                        aria-label={`Remove pin ${h.pinNumber}`}
                        className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-[#6B7280] hover:bg-[#FFF1F2] hover:text-[#E11D2E]"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Live Existing Product Search Picker (for currently selected Pin) */}
          {activePin && (
            <div className="space-y-2.5 rounded-2xl border border-[#ECEEF2] bg-[#F6F7F9]/70 p-3.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="font-sans text-xs font-bold text-[#111111]">
                  Pick Existing Product for{" "}
                  <span className="text-[#E11D2E]">
                    Pin {activePin.pinNumber}
                  </span>
                </p>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => void loadProducts()}
                    className="inline-flex items-center gap-1 rounded-full border border-[#ECEEF2] bg-white px-2.5 py-1 font-sans text-[11px] font-semibold text-[#111111] hover:border-[#111111]"
                  >
                    <RefreshCw
                      className={`h-3 w-3 ${refreshingProducts ? "animate-spin" : ""}`}
                    />
                    <span>Refresh List</span>
                  </button>
                  <a
                    href="/admin/products/new"
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 rounded-full bg-[#111111] px-2.5 py-1 font-sans text-[11px] font-semibold text-white hover:bg-[#E11D2E]"
                  >
                    <span>+ Create New Product</span>
                    <ExternalLink className="h-3 w-3" />
                  </a>
                </div>
              </div>

              <div className="relative">
                <Search className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-[#6B7280]" />
                <input
                  type="search"
                  value={productSearch}
                  onChange={(e) => setProductSearch(e.target.value)}
                  placeholder="Search uploaded products by name or brand..."
                  className="h-9 w-full rounded-full border border-[#ECEEF2] bg-white pr-3 pl-9 text-xs focus:border-[#111111] focus:outline-none"
                />
              </div>

              <div className="max-h-52 space-y-1.5 overflow-y-auto pr-1">
                {filteredCatalog.map((prod) => {
                  const isAttached = activePin.productId === prod.id;
                  return (
                    <button
                      key={prod.id}
                      type="button"
                      onClick={() => attachProductToActivePin(prod)}
                      className={`flex w-full items-center gap-2.5 rounded-xl border p-2 text-left text-xs transition-colors ${
                        isAttached
                          ? "border-[#E11D2E] bg-[#FFF1F2]"
                          : "border-[#ECEEF2] bg-white hover:border-[#111111]"
                      }`}
                    >
                      <div className="h-10 w-10 shrink-0 overflow-hidden rounded-lg bg-[#F6F7F9]">
                        {prod.image && (
                          /* eslint-disable-next-line @next/next/no-img-element */
                          <img
                            src={prod.image}
                            alt={prod.name}
                            className="h-full w-full object-cover"
                          />
                        )}
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="truncate font-semibold text-[#111111]">
                          {prod.name}
                        </p>
                        <p className="font-mono text-[10px] text-[#6B7280]">
                          {formatPrice(prod.price)} · {prod.stock} in stock
                        </p>
                      </div>
                      {isAttached && (
                        <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#E11D2E] text-white">
                          <Check className="h-3.5 w-3.5" strokeWidth={2.5} />
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Save Look CTA */}
          <div className="flex items-center justify-end gap-2 border-t border-[#ECEEF2] pt-3">
            <button
              type="submit"
              disabled={saving || uploadingPhoto}
              className="h-11 rounded-full bg-[#E11D2E] px-7 font-sans text-xs font-bold text-white shadow-[0_10px_22px_-8px_rgba(225,29,46,0.7)] transition-colors hover:bg-[#C81626] disabled:opacity-50"
            >
              {saving ? "Saving Look..." : "Save Look"}
            </button>
          </div>
        </div>
      </form>
    </div>
  );
}
