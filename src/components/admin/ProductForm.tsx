"use client";

import { useRef, useState, type DragEvent, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  Barcode,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Copy,
  ImagePlus,
  Plus,
  Sparkles,
  Trash2,
  Upload,
  X,
} from "lucide-react";
import { formatPrice } from "@/src/config/store";

export interface AdminOption {
  id: string;
  name: string;
}

export interface VariantRow {
  option1Value: string;
  option2Value: string;
  colorHex: string;
  variantImage: string;
  sku: string;
  barcode: string;
  costPrice: string;
  regularPrice: string;
  salePrice: string;
  stock: number;
  lowStockThreshold: number;
  batchCode: string;
  isActive: boolean;
}

export interface ProductFormInitial {
  id?: string;
  name: string;
  slug: string;
  description: string;
  brand: string;
  gender: "MEN" | "WOMEN" | "UNISEX";
  categoryId: string;
  collectionId: string;
  batchCode: string;
  costPrice: number;
  regularPrice: number;
  salePrice: number | null;
  images: string[];
  option1Name: string;
  option2Name: string;
  isNew: boolean;
  isFeatured: boolean;
  isActive: boolean;
  variants: VariantRow[];
}

const OPTION_PRESETS = [
  {
    label: "Apparel (S–XXL)",
    opt1Name: "Color",
    opt2Name: "Size",
    opt1Values: "Black",
    opt2Values: "S, M, L, XL, XXL",
  },
  {
    label: "Men's Sneakers (EU 40–45)",
    opt1Name: "Colorway",
    opt2Name: "EU Size",
    opt1Values: "Core Black",
    opt2Values: "EU 40, EU 41, EU 42, EU 43, EU 44, EU 45",
  },
  {
    label: "Women's Shoes (EU 35–40)",
    opt1Name: "Colorway",
    opt2Name: "EU Size",
    opt1Values: "Ivory",
    opt2Values: "EU 35, EU 36, EU 37, EU 38, EU 39, EU 40",
  },
  {
    label: 'Belts (30"–38")',
    opt1Name: "Color",
    opt2Name: "Waist",
    opt1Values: "Black",
    opt2Values: '30", 32", 34", 36", 38"',
  },
  {
    label: "Socks (Single / Pack of 3)",
    opt1Name: "Color",
    opt2Name: "Pack",
    opt1Values: "White, Black",
    opt2Values: "Single, Pack of 3",
  },
  {
    label: "Caps & Bags (Free Size)",
    opt1Name: "Color",
    opt2Name: "Size",
    opt1Values: "Black",
    opt2Values: "Free Size",
  },
] as const;

function slugify(str: string) {
  return str
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

async function compressImageClientSide(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error("Failed to read file"));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error("Invalid image file"));
      img.onload = () => {
        const MAX_W = 1200;
        const scale = img.width > MAX_W ? MAX_W / img.width : 1;
        const w = Math.max(1, Math.round(img.width * scale));
        const h = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement("canvas");
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext("2d");
        if (!ctx) {
          reject(new Error("Canvas unavailable"));
          return;
        }
        ctx.drawImage(img, 0, 0, w, h);
        const webp = canvas.toDataURL("image/webp", 0.82);
        if (webp.startsWith("data:image/webp")) {
          resolve(webp);
        } else {
          resolve(canvas.toDataURL("image/jpeg", 0.82));
        }
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}

function generateNumericBarcode(seedIdx = 0) {
  const yy = String(new Date().getFullYear()).slice(-2);
  const ts = String(Date.now()).slice(-6);
  const suffix = String((Math.floor(Math.random() * 89) + 10 + seedIdx) % 100).padStart(
    2,
    "0"
  );
  return `${yy}${ts}${suffix}`;
}

function generateSku(slug: string, opt1: string, opt2: string) {
  const base = (slug || "item")
    .replace(/[^a-z0-9]/gi, "")
    .slice(0, 6)
    .toUpperCase();
  const c1 =
    (opt1 || "DEF")
      .replace(/[^a-z0-9]/gi, "")
      .slice(0, 3)
      .toUpperCase() || "DEF";
  const c2 = (opt2 || "OS").replace(/[^a-z0-9]/gi, "").toUpperCase() || "OS";
  return `DRV-${base}-${c1}-${c2}`;
}

export function ProductForm({
  initial,
  categories,
  collections,
}: {
  initial?: ProductFormInitial;
  categories: AdminOption[];
  collections: AdminOption[];
}) {
  const router = useRouter();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const isEdit = Boolean(initial?.id);

  const [name, setName] = useState(initial?.name ?? "");
  const [slug, setSlug] = useState(initial?.slug ?? "");
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [description, setDescription] = useState(initial?.description ?? "");
  const [brand, setBrand] = useState(initial?.brand ?? "DREEVV");
  const [gender, setGender] = useState<"MEN" | "WOMEN" | "UNISEX">(
    initial?.gender ?? "UNISEX"
  );
  const [categoryId, setCategoryId] = useState(
    initial?.categoryId ?? categories[0]?.id ?? ""
  );
  const [collectionId, setCollectionId] = useState(initial?.collectionId ?? "");
  const [batchCode, setBatchCode] = useState(initial?.batchCode ?? "");
  const [costPrice, setCostPrice] = useState(String(initial?.costPrice ?? 0));
  const [regularPrice, setRegularPrice] = useState(
    String(initial?.regularPrice ?? "")
  );
  const [salePrice, setSalePrice] = useState(
    initial?.salePrice ? String(initial.salePrice) : ""
  );

  // Media state
  const [images, setImages] = useState<string[]>(initial?.images ?? []);
  const [urlInput, setUrlInput] = useState("");
  const [isDragging, setIsDragging] = useState(false);
  const [uploadingCount, setUploadingCount] = useState(0);
  const [uploadError, setUploadError] = useState<string | null>(null);

  const [isNew, setIsNew] = useState(initial?.isNew ?? false);
  const [isFeatured, setIsFeatured] = useState(initial?.isFeatured ?? false);
  const [isActive, setIsActive] = useState(initial?.isActive ?? true);

  // Variant mode & options
  const [mode, setMode] = useState<"simple" | "multi">(
    initial && initial.variants.length <= 1 ? "simple" : "multi"
  );
  const [option1Name, setOption1Name] = useState(
    initial?.option1Name ?? "Color"
  );
  const [option2Name, setOption2Name] = useState(
    initial?.option2Name ?? "Size"
  );
  const [opt1ValuesInput, setOpt1ValuesInput] = useState("Black");
  const [opt2ValuesInput, setOpt2ValuesInput] = useState("S, M, L, XL");

  const [variants, setVariants] = useState<VariantRow[]>(
    initial?.variants?.length
      ? initial.variants
      : [
          {
            option1Value: "Black",
            option2Value: "Free Size",
            colorHex: "#111111",
            variantImage: "",
            sku: "DRV-NEW-BLK-FS",
            barcode: "2600010001",
            costPrice: "",
            regularPrice: "",
            salePrice: "",
            stock: 5,
            lowStockThreshold: 3,
            batchCode: "",
            isActive: true,
          },
        ]
  );

  const [copiedBarcode, setCopiedBarcode] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [savedProductId, setSavedProductId] = useState<string | null>(
    initial?.id ?? null
  );
  const [justCreated, setJustCreated] = useState(false);

  const cloudinaryCloud = process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME;
  const cloudinaryPreset = process.env.NEXT_PUBLIC_CLOUDINARY_UPLOAD_PRESET;

  // Live Profit & Margin Calculation
  const numCost = Number(costPrice) || 0;
  const effectiveSell = salePrice.trim()
    ? Number(salePrice) || 0
    : Number(regularPrice) || 0;
  const profit = effectiveSell - numCost;
  const marginPct =
    effectiveSell > 0 ? Math.round((profit / effectiveSell) * 100) : 0;

  // Upload files (Cloudinary unsigned if configured, else `/api/admin/upload`)
  const uploadFiles = async (fileList: FileList | File[]) => {
    const files = Array.from(fileList).filter((f) =>
      f.type.startsWith("image/")
    );
    if (files.length === 0) return;

    setUploadError(null);
    setUploadingCount((c) => c + files.length);

    for (const file of files) {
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
            setImages((prev) => [...prev, data.secure_url]);
          } else {
            setUploadError(data.error?.message || "Cloudinary upload failed");
          }
        } else {
          // Vercel-safe serverless fallback: resize/compress client-side (max 1200px, WebP/JPEG 0.82)
          const compressedUrl = await compressImageClientSide(file);
          setImages((prev) => [...prev, compressedUrl]);
        }
      } catch {
        setUploadError("Network error while uploading image");
      } finally {
        setUploadingCount((c) => Math.max(0, c - 1));
      }
    }
  };

  const handleDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
    if (e.dataTransfer.files?.length) {
      void uploadFiles(e.dataTransfer.files);
    }
  };

  const addImageUrl = () => {
    const clean = urlInput.trim();
    if (!clean) return;
    setImages((prev) => [...prev, clean]);
    setUrlInput("");
  };

  const moveImage = (idx: number, dir: -1 | 1) => {
    setImages((prev) => {
      const target = idx + dir;
      if (target < 0 || target >= prev.length) return prev;
      const copy = [...prev];
      [copy[idx], copy[target]] = [copy[target], copy[idx]];
      return copy;
    });
  };

  const applyPreset = (preset: (typeof OPTION_PRESETS)[number]) => {
    setMode("multi");
    setOption1Name(preset.opt1Name);
    setOption2Name(preset.opt2Name);
    setOpt1ValuesInput(preset.opt1Values);
    setOpt2ValuesInput(preset.opt2Values);
  };

  const generateMatrix = () => {
    const list1 = opt1ValuesInput
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);
    const list2 = opt2ValuesInput
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);

    const o1 = list1.length > 0 ? list1 : ["Default"];
    const o2 = list2.length > 0 ? list2 : ["Free Size"];

    const nextRows: VariantRow[] = [];
    let idxCounter = 0;
    for (const v1 of o1) {
      for (const v2 of o2) {
        const sku = generateSku(slug || name, v1, v2);
        const barcode = generateNumericBarcode(idxCounter++);
        nextRows.push({
          option1Value: v1,
          option2Value: v2,
          colorHex: "",
          variantImage: images[0] ?? "",
          sku,
          barcode,
          costPrice: "",
          regularPrice: "",
          salePrice: "",
          stock: 5,
          lowStockThreshold: 3,
          batchCode,
          isActive: true,
        });
      }
    }
    setVariants(nextRows);
  };

  const switchToSimple = () => {
    setMode("simple");
    const sku = generateSku(slug || name, "STD", "OS");
    setVariants([
      {
        option1Value: "Default",
        option2Value: "Free Size",
        colorHex: "",
        variantImage: images[0] ?? "",
        sku,
        barcode: generateNumericBarcode(0),
        costPrice: "",
        regularPrice: "",
        salePrice: "",
        stock: variants[0]?.stock ?? 5,
        lowStockThreshold: 3,
        batchCode,
        isActive: true,
      },
    ]);
  };

  const addManualVariant = () => {
    const sku = generateSku(
      slug || name,
      "VAR",
      String(variants.length + 1)
    );
    setVariants((prev) => [
      ...prev,
      {
        option1Value: "",
        option2Value: "",
        colorHex: "",
        variantImage: images[0] ?? "",
        sku,
        barcode: generateNumericBarcode(variants.length + 1),
        costPrice: "",
        regularPrice: "",
        salePrice: "",
        stock: 5,
        lowStockThreshold: 3,
        batchCode,
        isActive: true,
      },
    ]);
  };

  const updateVariant = (idx: number, patch: Partial<VariantRow>) => {
    setVariants((prev) =>
      prev.map((row, i) => (i === idx ? { ...row, ...patch } : row))
    );
  };

  const copyBarcode = (code: string) => {
    void navigator.clipboard?.writeText(code);
    setCopiedBarcode(code);
    window.setTimeout(() => setCopiedBarcode(null), 1200);
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setSaving(true);

    const payload = {
      name,
      slug: slug || slugify(name),
      description: description || null,
      brand: brand || null,
      gender,
      categoryId,
      collectionId: collectionId || null,
      batchCode: batchCode || null,
      costPrice: Number(costPrice) || 0,
      regularPrice: Number(regularPrice),
      salePrice: salePrice.trim() ? Number(salePrice) : null,
      images,
      option1Name: mode === "multi" ? option1Name || null : null,
      option2Name: mode === "multi" ? option2Name || null : null,
      isNew,
      isFeatured,
      isActive,
      variants: variants.map((v) => ({
        option1Value: v.option1Value || null,
        option2Value: v.option2Value || null,
        colorHex: v.colorHex || null,
        variantImage: v.variantImage || null,
        sku: v.sku,
        barcode: v.barcode,
        costPrice: v.costPrice.trim() ? Number(v.costPrice) : null,
        regularPrice: v.regularPrice.trim() ? Number(v.regularPrice) : null,
        salePrice: v.salePrice.trim() ? Number(v.salePrice) : null,
        stock: Number(v.stock) || 0,
        lowStockThreshold: Number(v.lowStockThreshold) || 3,
        batchCode: v.batchCode || batchCode || null,
        isActive: v.isActive,
      })),
    };

    try {
      const targetId = savedProductId;
      const url = targetId
        ? `/api/admin/products/${targetId}`
        : "/api/admin/products";
      const res = await fetch(url, {
        method: targetId ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Failed to save product");
        setSaving(false);
        return;
      }

      const newId: string | undefined = data.product?.id;
      if (newId) setSavedProductId(newId);

      if (!isEdit) {
        setJustCreated(true);
        setSaving(false);
        router.refresh();
      } else {
        router.push("/admin/products");
        router.refresh();
      }
    } catch {
      setError("Network error while saving product");
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-5 pb-16">
      {/* Top Sticky Action Bar */}
      <div className="sticky top-0 z-20 -mx-5 flex flex-wrap items-center justify-between gap-3 border-b border-neutral-200 bg-[#F7F7F7]/95 px-5 py-3 backdrop-blur-md md:-mx-8 md:px-8">
        <div className="flex min-w-0 items-center gap-3">
          <Link
            href="/admin/products"
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md border border-neutral-300 bg-white text-neutral-700 hover:border-[#0A0A0A]"
            aria-label="Back to products"
          >
            <ArrowLeft className="h-4 w-4" strokeWidth={2} />
          </Link>
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <h1 className="truncate font-display text-2xl leading-none font-black uppercase">
                {name || (isEdit ? "Edit Product" : "Add Product")}
              </h1>
              <span
                className={`shrink-0 rounded-full px-2 py-0.5 font-mono text-[9px] font-bold uppercase ${
                  isActive
                    ? "bg-emerald-100 text-emerald-800"
                    : "bg-neutral-200 text-neutral-600"
                }`}
              >
                {isActive ? "Active" : "Draft"}
              </span>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {savedProductId && (
            <Link
              href={`/admin/barcodes?productId=${savedProductId}`}
              className="inline-flex h-9 items-center gap-1.5 rounded-md border border-neutral-300 bg-white px-3 font-mono text-[11px] font-bold text-[#0A0A0A] uppercase hover:border-[#0A0A0A]"
            >
              <Barcode className="h-3.5 w-3.5" strokeWidth={2} />
              <span>Print Barcode Stickers</span>
            </Link>
          )}
          <Link
            href="/admin/products"
            className="inline-flex h-9 items-center rounded-md border border-neutral-300 bg-white px-3 font-mono text-[11px] font-bold text-neutral-600 uppercase hover:border-[#0A0A0A]"
          >
            Discard
          </Link>
          <button
            type="submit"
            disabled={saving || uploadingCount > 0}
            className="h-9 rounded-md bg-[#0A0A0A] px-4 font-mono text-[11px] font-bold tracking-[0.12em] text-white uppercase transition-colors hover:bg-[#E11D2E] disabled:opacity-50"
          >
            {saving ? "Saving..." : "Save Product"}
          </button>
        </div>
      </div>

      {/* Post-Save Success Banner */}
      {justCreated && savedProductId && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-emerald-300 bg-emerald-50 p-4">
          <div className="flex items-center gap-2 font-sans text-sm font-semibold text-emerald-900">
            <Check className="h-4 w-4 text-emerald-700" strokeWidth={2.5} />
            <span>Product created &amp; Code-128 barcodes generated!</span>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Link
              href={`/admin/barcodes?productId=${savedProductId}`}
              className="rounded-md bg-[#0A0A0A] px-3.5 py-2 font-mono text-[11px] font-bold text-white uppercase hover:bg-[#E11D2E]"
            >
              Print Barcode Stickers Now →
            </Link>
            <button
              type="button"
              onClick={() => {
                window.location.href = "/admin/products/new";
              }}
              className="rounded-md border border-emerald-700 bg-white px-3.5 py-2 font-mono text-[11px] font-bold text-emerald-800 uppercase hover:bg-emerald-100"
            >
              + Add Another Product
            </button>
          </div>
        </div>
      )}

      {error && (
        <div className="rounded-md border border-[#E11D2E]/40 bg-[#FFF5F6] p-3 font-sans text-xs text-[#C8102E]">
          {error}
        </div>
      )}

      {/* Shopify 2-Column Layout */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        {/* LEFT MAIN COLUMN (8 Cols) */}
        <div className="space-y-5 lg:col-span-8">
          {/* 1. Title & Description Card */}
          <section className="space-y-4 rounded-lg border border-neutral-200 bg-white p-5 shadow-2xs">
            <label className="block">
              <span className="mb-1.5 block font-sans text-xs font-semibold text-[#0A0A0A]">
                Title
              </span>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => {
                  setName(e.target.value);
                  if (!isEdit) setSlug(slugify(e.target.value));
                }}
                placeholder="e.g. Dreevv 480GSM Heavyweight Boxy Hoodie"
                className="h-10 w-full rounded-md border border-neutral-300 px-3 text-sm focus:border-[#0A0A0A] focus:outline-none"
              />
            </label>

            <label className="block">
              <span className="mb-1.5 block font-sans text-xs font-semibold text-[#0A0A0A]">
                Description
              </span>
              <textarea
                rows={3}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Fabric weight, fit details, QC notes..."
                className="w-full rounded-md border border-neutral-300 p-3 text-sm focus:border-[#0A0A0A] focus:outline-none"
              />
            </label>
          </section>

          {/* 2. Media Card (Drag-and-Drop Multi-Photo Upload) */}
          <section className="space-y-4 rounded-lg border border-neutral-200 bg-white p-5 shadow-2xs">
            <div className="flex items-center justify-between">
              <h2 className="font-sans text-sm font-bold text-[#0A0A0A]">
                Media
              </h2>
              <span className="font-mono text-[10px] text-neutral-500">
                {cloudinaryCloud && cloudinaryPreset
                  ? "Cloudinary Direct Upload Active"
                  : "Local Upload (≤4MB) · Set NEXT_PUBLIC_CLOUDINARY_* for CDN"}
              </span>
            </div>

            <div
              onDragOver={(e) => {
                e.preventDefault();
                setIsDragging(true);
              }}
              onDragLeave={() => setIsDragging(false)}
              onDrop={handleDrop}
              onClick={() => fileInputRef.current?.click()}
              className={`flex cursor-pointer flex-col items-center justify-center rounded-lg border-2 border-dashed px-4 py-7 text-center transition-colors ${
                isDragging
                  ? "border-[#E11D2E] bg-[#FFF5F6]"
                  : "border-neutral-300 bg-neutral-50/70 hover:border-[#0A0A0A]"
              }`}
            >
              <Upload className="h-6 w-6 text-neutral-500" strokeWidth={1.8} />
              <p className="mt-2 font-sans text-xs font-semibold text-[#0A0A0A]">
                {uploadingCount > 0
                  ? `Uploading ${uploadingCount} photo(s)...`
                  : "Drag & drop product photos here, or click to browse"}
              </p>
              <p className="mt-0.5 font-mono text-[10px] text-neutral-500">
                JPG, PNG, WebP, AVIF up to 4MB each
              </p>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                multiple
                className="hidden"
                onChange={(e) => {
                  if (e.target.files?.length) {
                    void uploadFiles(e.target.files);
                    e.target.value = "";
                  }
                }}
              />
            </div>

            {uploadError && (
              <p className="text-xs text-[#E11D2E]">{uploadError}</p>
            )}

            {/* Add by URL fallback */}
            <div className="flex gap-2">
              <input
                type="url"
                value={urlInput}
                onChange={(e) => setUrlInput(e.target.value)}
                placeholder="Or paste an image URL (https://...)"
                className="h-9 flex-1 rounded-md border border-neutral-300 px-3 font-mono text-xs"
              />
              <button
                type="button"
                onClick={addImageUrl}
                className="h-9 rounded-md border border-neutral-300 bg-white px-3 font-mono text-[10px] font-bold uppercase hover:border-[#0A0A0A]"
              >
                + Add URL
              </button>
            </div>

            {/* Media Gallery Grid */}
            {images.length > 0 && (
              <div className="grid grid-cols-3 gap-3 sm:grid-cols-4">
                {images.map((src, idx) => (
                  <div
                    key={`${src.slice(0, 32)}-${idx}`}
                    className="group relative aspect-[3/4] overflow-hidden rounded-md border border-neutral-200 bg-neutral-100"
                  >
                    {idx === 0 && (
                      <span className="absolute top-1.5 left-1.5 z-10 rounded-xs bg-[#0A0A0A] px-1.5 py-0.5 font-mono text-[9px] font-bold text-white uppercase">
                        Cover
                      </span>
                    )}
                    <button
                      type="button"
                      onClick={() =>
                        setImages((prev) => prev.filter((_, i) => i !== idx))
                      }
                      aria-label="Remove image"
                      className="absolute top-1.5 right-1.5 z-10 flex h-6 w-6 items-center justify-center rounded-full bg-white/90 text-[#0A0A0A] shadow-xs hover:bg-[#E11D2E] hover:text-white"
                    >
                      <X className="h-3.5 w-3.5" strokeWidth={2.2} />
                    </button>

                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={src}
                      alt={`Product media ${idx + 1}`}
                      className="h-full w-full object-cover object-center"
                    />

                    {/* Reorder Arrows */}
                    <div className="absolute inset-x-1.5 bottom-1.5 z-10 flex justify-between opacity-0 transition-opacity group-hover:opacity-100">
                      <button
                        type="button"
                        disabled={idx === 0}
                        onClick={() => moveImage(idx, -1)}
                        className="flex h-6 w-6 items-center justify-center rounded-full bg-white/90 text-[#0A0A0A] disabled:opacity-30"
                        aria-label="Move left"
                      >
                        <ChevronLeft className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        disabled={idx === images.length - 1}
                        onClick={() => moveImage(idx, 1)}
                        className="flex h-6 w-6 items-center justify-center rounded-full bg-white/90 text-[#0A0A0A] disabled:opacity-30"
                        aria-label="Move right"
                      >
                        <ChevronRight className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* 3. Selling Price (Essential) + Collapsible Optional / Advanced Details */}
          <section className="space-y-4 rounded-lg border border-neutral-200 bg-white p-5 shadow-2xs">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-sans text-sm font-bold text-[#0A0A0A]">
                Selling Price / MRP (BDT ৳)
              </h2>
              {effectiveSell > 0 && numCost > 0 && (
                <span
                  className={`rounded-xs px-2.5 py-1 font-mono text-[11px] font-bold tabular-nums ${
                    profit >= 0
                      ? "bg-emerald-50 text-emerald-700"
                      : "bg-[#FFF5F6] text-[#C8102E]"
                  }`}
                >
                  Profit: {formatPrice(profit)} ({marginPct}%)
                </span>
              )}
            </div>

            <label className="block">
              <span className="mb-1 block font-sans text-xs font-medium text-neutral-600">
                Selling Price / MRP (৳) *
              </span>
              <input
                type="number"
                min={1}
                required
                value={regularPrice}
                onChange={(e) => setRegularPrice(e.target.value)}
                placeholder="e.g. 2490"
                className="h-10 w-full rounded-md border border-neutral-300 px-3 font-mono text-sm font-bold"
              />
            </label>

            {/* Collapsible Optional / Advanced Details */}
            <div className="border-t border-neutral-100 pt-3">
              <button
                type="button"
                onClick={() => setShowAdvanced((prev) => !prev)}
                className="flex w-full items-center justify-between font-mono text-[11px] font-bold tracking-[0.1em] text-neutral-600 uppercase hover:text-[#0A0A0A]"
              >
                <span>
                  Optional / Advanced Details (Sale Price, Cost, Slug, Brand,
                  Batch)
                </span>
                <ChevronDown
                  className={`h-4 w-4 transition-transform ${
                    showAdvanced ? "rotate-180" : ""
                  }`}
                />
              </button>

              {showAdvanced && (
                <div className="mt-4 grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                  <label className="block">
                    <span className="mb-1 block font-sans text-xs font-medium text-neutral-600">
                      Sale Price (৳, Optional)
                    </span>
                    <input
                      type="number"
                      min={1}
                      value={salePrice}
                      onChange={(e) => setSalePrice(e.target.value)}
                      placeholder="Leave empty if not on sale"
                      className="h-10 w-full rounded-md border border-neutral-300 px-3 font-mono text-sm"
                    />
                  </label>

                  <label className="block">
                    <span className="mb-1 block font-sans text-xs font-medium text-neutral-600">
                      Cost / Landed Cost (৳)
                    </span>
                    <input
                      type="number"
                      min={0}
                      value={costPrice}
                      onChange={(e) => setCostPrice(e.target.value)}
                      className="h-10 w-full rounded-md border border-neutral-300 px-3 font-mono text-sm"
                    />
                  </label>

                  <label className="block">
                    <span className="mb-1 block font-sans text-xs font-medium text-neutral-600">
                      Brand
                    </span>
                    <input
                      type="text"
                      value={brand}
                      onChange={(e) => setBrand(e.target.value)}
                      className="h-10 w-full rounded-md border border-neutral-300 px-3 text-sm"
                    />
                  </label>

                  <label className="block">
                    <span className="mb-1 block font-sans text-xs font-medium text-neutral-600">
                      China Batch / Lot Code
                    </span>
                    <input
                      type="text"
                      value={batchCode}
                      onChange={(e) => setBatchCode(e.target.value)}
                      placeholder="e.g. CN-DEC-01"
                      className="h-10 w-full rounded-md border border-neutral-300 px-3 font-mono text-xs uppercase"
                    />
                  </label>

                  <label className="block sm:col-span-2">
                    <span className="mb-1 block font-sans text-xs font-medium text-neutral-600">
                      URL Slug (/product/{slug || "auto-slug"})
                    </span>
                    <input
                      type="text"
                      value={slug}
                      onChange={(e) => setSlug(slugify(e.target.value))}
                      className="h-9 w-full rounded-md border border-neutral-300 px-3 font-mono text-xs"
                    />
                  </label>
                </div>
              )}
            </div>
          </section>

          {/* 4. Flexible Variants & Auto-Barcode Card */}
          <section className="space-y-4 rounded-lg border border-neutral-200 bg-white p-5 shadow-2xs">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="font-sans text-sm font-bold text-[#0A0A0A]">
                Variants &amp; Auto-Barcodes
              </h2>

              <div className="inline-flex rounded-md border border-neutral-300 bg-neutral-50 p-0.5">
                <button
                  type="button"
                  onClick={switchToSimple}
                  className={`rounded-xs px-3 py-1 font-mono text-[10px] font-bold uppercase ${
                    mode === "simple"
                      ? "bg-[#0A0A0A] text-white"
                      : "text-neutral-600"
                  }`}
                >
                  Single Variant
                </button>
                <button
                  type="button"
                  onClick={() => setMode("multi")}
                  className={`rounded-xs px-3 py-1 font-mono text-[10px] font-bold uppercase ${
                    mode === "multi"
                      ? "bg-[#0A0A0A] text-white"
                      : "text-neutral-600"
                  }`}
                >
                  Multiple Variants
                </button>
              </div>
            </div>

            {mode === "multi" && (
              <div className="space-y-3 rounded-md border border-neutral-200 bg-neutral-50 p-4">
                <div className="flex flex-wrap gap-1.5">
                  {OPTION_PRESETS.map((preset) => (
                    <button
                      key={preset.label}
                      type="button"
                      onClick={() => applyPreset(preset)}
                      className="rounded-full border border-neutral-300 bg-white px-2.5 py-1 font-mono text-[10px] font-semibold text-[#0A0A0A] hover:border-[#E11D2E] hover:text-[#E11D2E]"
                    >
                      {preset.label}
                    </button>
                  ))}
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div className="space-y-1.5">
                    <input
                      type="text"
                      value={option1Name}
                      onChange={(e) => setOption1Name(e.target.value)}
                      placeholder="Option 1 Name (Color / Design)"
                      className="h-9 w-full rounded-md border border-neutral-300 bg-white px-2.5 font-mono text-xs font-bold"
                    />
                    <input
                      type="text"
                      value={opt1ValuesInput}
                      onChange={(e) => setOpt1ValuesInput(e.target.value)}
                      placeholder="Black, White"
                      className="h-9 w-full rounded-md border border-neutral-300 bg-white px-2.5 text-xs"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <input
                      type="text"
                      value={option2Name}
                      onChange={(e) => setOption2Name(e.target.value)}
                      placeholder="Option 2 Name (Size / EU Size / Waist)"
                      className="h-9 w-full rounded-md border border-neutral-300 bg-white px-2.5 font-mono text-xs font-bold"
                    />
                    <input
                      type="text"
                      value={opt2ValuesInput}
                      onChange={(e) => setOpt2ValuesInput(e.target.value)}
                      placeholder="S, M, L, XL"
                      className="h-9 w-full rounded-md border border-neutral-300 bg-white px-2.5 text-xs"
                    />
                  </div>
                </div>

                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={generateMatrix}
                    className="inline-flex items-center gap-1.5 rounded-md bg-[#E11D2E] px-3.5 py-1.5 font-mono text-[11px] font-bold text-white uppercase hover:bg-[#0A0A0A]"
                  >
                    <Sparkles className="h-3.5 w-3.5" strokeWidth={2} />
                    <span>Generate Matrix</span>
                  </button>
                  <button
                    type="button"
                    onClick={addManualVariant}
                    className="inline-flex items-center gap-1 rounded-md border border-neutral-300 bg-white px-3 py-1.5 font-mono text-[11px] font-bold uppercase hover:border-[#0A0A0A]"
                  >
                    <Plus className="h-3.5 w-3.5" strokeWidth={2} />
                    <span>Add Row</span>
                  </button>
                </div>
              </div>
            )}

            {/* Editable Variant Matrix with Clear Column Headers */}
            <div className="space-y-2">
              <div className="hidden grid-cols-12 gap-2 px-2.5 font-mono text-[10px] font-bold tracking-[0.1em] text-neutral-500 uppercase md:grid">
                <span className="col-span-1">Photo</span>
                <span className="col-span-2">{option1Name || "Color"}</span>
                <span className="col-span-2">{option2Name || "Size"}</span>
                <span className="col-span-1">Stock Qty</span>
                <span className="col-span-2">Custom Price (Opt)</span>
                <span className="col-span-3">Barcode (Auto)</span>
                <span className="col-span-1 text-right">Del</span>
              </div>
              {variants.map((v, idx) => (
                <div
                  key={idx}
                  className="grid grid-cols-2 items-center gap-2 rounded-md border border-neutral-200 bg-neutral-50/70 p-2.5 md:grid-cols-12"
                >
                  {/* Variant Thumbnail Picker */}
                  <div className="md:col-span-1">
                    {images.length > 0 ? (
                      <button
                        type="button"
                        title="Cycle variant photo"
                        onClick={() => {
                          const curIdx = images.indexOf(v.variantImage);
                          const nextImg = images[(curIdx + 1) % images.length];
                          updateVariant(idx, { variantImage: nextImg });
                        }}
                        className="relative h-9 w-9 overflow-hidden rounded-md border border-neutral-300 bg-white"
                      >
                        {v.variantImage ? (
                          /* eslint-disable-next-line @next/next/no-img-element */
                          <img
                            src={v.variantImage}
                            alt=""
                            className="h-full w-full object-cover"
                          />
                        ) : (
                          <ImagePlus className="mx-auto h-4 w-4 text-neutral-400" />
                        )}
                      </button>
                    ) : (
                      <div className="flex h-9 w-9 items-center justify-center rounded-md border border-neutral-200 bg-white text-neutral-300">
                        <ImagePlus className="h-4 w-4" />
                      </div>
                    )}
                  </div>

                  <input
                    type="text"
                    placeholder={option1Name || "Opt 1"}
                    value={v.option1Value}
                    onChange={(e) =>
                      updateVariant(idx, { option1Value: e.target.value })
                    }
                    className="h-9 rounded-md border border-neutral-300 bg-white px-2 text-xs md:col-span-2"
                  />
                  <input
                    type="text"
                    placeholder={option2Name || "Opt 2"}
                    value={v.option2Value}
                    onChange={(e) =>
                      updateVariant(idx, { option2Value: e.target.value })
                    }
                    className="h-9 rounded-md border border-neutral-300 bg-white px-2 font-mono text-xs md:col-span-2"
                  />
                  <input
                    type="number"
                    min={0}
                    required
                    placeholder="Stock"
                    value={v.stock}
                    onChange={(e) =>
                      updateVariant(idx, { stock: Number(e.target.value) || 0 })
                    }
                    className="h-9 rounded-md border border-neutral-300 bg-white px-2 font-mono text-xs md:col-span-1"
                  />
                  <input
                    type="number"
                    min={1}
                    placeholder="Price ৳"
                    value={v.regularPrice}
                    onChange={(e) =>
                      updateVariant(idx, { regularPrice: e.target.value })
                    }
                    className="h-9 rounded-md border border-neutral-300 bg-white px-2 font-mono text-xs md:col-span-2"
                  />
                  <div className="flex items-center gap-1 md:col-span-3">
                    <input
                      type="text"
                      required
                      placeholder="Code-128 Barcode"
                      value={v.barcode}
                      onChange={(e) =>
                        updateVariant(idx, {
                          barcode: e.target.value,
                        })
                      }
                      className="h-9 min-w-0 flex-1 rounded-md border border-neutral-300 bg-white px-2 font-mono text-[10px]"
                    />
                    <button
                      type="button"
                      onClick={() => copyBarcode(v.barcode)}
                      title="Copy barcode"
                      className="flex h-9 w-8 shrink-0 items-center justify-center rounded-md border border-neutral-300 bg-white text-neutral-500 hover:border-[#0A0A0A] hover:text-[#0A0A0A]"
                    >
                      {copiedBarcode === v.barcode ? (
                        <Check className="h-3.5 w-3.5 text-emerald-600" />
                      ) : (
                        <Copy className="h-3.5 w-3.5" />
                      )}
                    </button>
                  </div>

                  <div className="flex justify-end md:col-span-1">
                    <button
                      type="button"
                      disabled={variants.length <= 1}
                      onClick={() =>
                        setVariants((prev) => prev.filter((_, i) => i !== idx))
                      }
                      className="flex h-9 w-8 items-center justify-center rounded-md border border-neutral-300 bg-white text-neutral-400 hover:border-[#E11D2E] hover:text-[#E11D2E] disabled:opacity-30"
                      aria-label="Remove variant"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </section>
        </div>

        {/* RIGHT SIDEBAR COLUMN (4 Cols) */}
        <div className="space-y-5 lg:col-span-4">
          {/* 1. Status & Visibility Card */}
          <section className="space-y-4 rounded-lg border border-neutral-200 bg-white p-5 shadow-2xs">
            <h2 className="font-sans text-sm font-bold text-[#0A0A0A]">
              Status &amp; Visibility
            </h2>

            <select
              value={isActive ? "active" : "draft"}
              onChange={(e) => setIsActive(e.target.value === "active")}
              className="h-10 w-full rounded-md border border-neutral-300 bg-white px-3 text-sm font-medium"
            >
              <option value="active">Active (Visible on Store &amp; POS)</option>
              <option value="draft">Draft (Hidden from Store)</option>
            </select>

            <div className="space-y-2.5 pt-1 font-sans text-xs font-medium text-neutral-700">
              <label className="flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={isNew}
                  onChange={(e) => setIsNew(e.target.checked)}
                  className="h-4 w-4 accent-[#E11D2E]"
                />
                <span>Mark as New Arrival</span>
              </label>
              <label className="flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={isFeatured}
                  onChange={(e) => setIsFeatured(e.target.checked)}
                  className="h-4 w-4 accent-[#E11D2E]"
                />
                <span>Featured on Homepage</span>
              </label>
            </div>
          </section>

          {/* 2. Product Organization Card */}
          <section className="space-y-4 rounded-lg border border-neutral-200 bg-white p-5 shadow-2xs">
            <h2 className="font-sans text-sm font-bold text-[#0A0A0A]">
              Product Organization
            </h2>

            {/* Segmented Gender Selector */}
            <div>
              <span className="mb-1.5 block font-sans text-xs font-medium text-neutral-600">
                Gender
              </span>
              <div className="grid grid-cols-3 gap-1 rounded-md border border-neutral-300 bg-neutral-50 p-1">
                {(["MEN", "WOMEN", "UNISEX"] as const).map((g) => (
                  <button
                    key={g}
                    type="button"
                    onClick={() => setGender(g)}
                    className={`h-8 rounded-xs font-mono text-[10px] font-bold uppercase transition-colors ${
                      gender === g
                        ? "bg-[#0A0A0A] text-white"
                        : "text-neutral-600 hover:text-[#0A0A0A]"
                    }`}
                  >
                    {g}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <div className="mb-1.5 flex items-center justify-between">
                <span className="font-sans text-xs font-medium text-neutral-600">
                  Category
                </span>
                <Link
                  href="/admin/categories"
                  className="font-mono text-[10px] font-bold text-[#E11D2E] uppercase hover:underline"
                >
                  + Add Category
                </Link>
              </div>
              <select
                required
                value={categoryId}
                onChange={(e) => setCategoryId(e.target.value)}
                className="h-10 w-full rounded-md border border-neutral-300 bg-white px-3 text-sm"
              >
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>

            <label className="block">
              <span className="mb-1.5 block font-sans text-xs font-medium text-neutral-600">
                Seasonal Collection
              </span>
              <select
                value={collectionId}
                onChange={(e) => setCollectionId(e.target.value)}
                className="h-10 w-full rounded-md border border-neutral-300 bg-white px-3 text-sm"
              >
                <option value="">None</option>
                {collections.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </label>

            <label className="block">
              <span className="mb-1.5 block font-sans text-xs font-medium text-neutral-600">
                China Batch / Lot Code
              </span>
              <input
                type="text"
                value={batchCode}
                onChange={(e) => setBatchCode(e.target.value)}
                placeholder="e.g. CN-DEC-01"
                className="h-10 w-full rounded-md border border-neutral-300 px-3 font-mono text-xs uppercase"
              />
            </label>
          </section>
        </div>
      </div>
    </form>
  );
}
