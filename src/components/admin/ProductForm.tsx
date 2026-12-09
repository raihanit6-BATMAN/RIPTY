"use client";

import {
  useMemo,
  useRef,
  useState,
  type DragEvent,
  type FormEvent,
} from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  Barcode,
  Check,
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
  id?: string;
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
    key: "clothing",
    label: "Clothing (S–XXL)",
    opt1Name: "Color",
    opt2Name: "Size",
    opt1Values: "Black",
    opt2Values: "S, M, L, XL, XXL",
  },
  {
    key: "men-shoes",
    label: "Shoes (EU 40–45)",
    opt1Name: "Color",
    opt2Name: "EU Size",
    opt1Values: "Black",
    opt2Values: "EU 40, EU 41, EU 42, EU 43, EU 44, EU 45",
  },
  {
    key: "women-shoes",
    label: "Women's Shoes (EU 35–40)",
    opt1Name: "Color",
    opt2Name: "EU Size",
    opt1Values: "Ivory",
    opt2Values: "EU 35, EU 36, EU 37, EU 38, EU 39, EU 40",
  },
  {
    key: "belts",
    label: 'Belts (30"–38")',
    opt1Name: "Color",
    opt2Name: "Waist",
    opt1Values: "Black",
    opt2Values: '30", 32", 34", 36", 38"',
  },
  {
    key: "socks",
    label: "Socks (Single / Pack of 3)",
    opt1Name: "Color",
    opt2Name: "Pack",
    opt1Values: "White, Black",
    opt2Values: "Single, Pack of 3",
  },
  {
    key: "one-size",
    label: "One Size (Caps & Bags)",
    opt1Name: "Color",
    opt2Name: "Size",
    opt1Values: "Black",
    opt2Values: "One Size",
  },
] as const;

type PresetKey = (typeof OPTION_PRESETS)[number]["key"];

function detectSmartCategoryPreset(categoryName: string): {
  mode: "simple" | "multi";
  presetKey: PresetKey;
} {
  const lower = categoryName.toLowerCase();
  if (/women.*shoe|heel|flat|sandal/.test(lower)) {
    return { mode: "multi", presetKey: "women-shoes" };
  }
  if (/sneaker|shoe|boot|footwear|runner|slide/.test(lower)) {
    return { mode: "multi", presetKey: "men-shoes" };
  }
  if (/belt/.test(lower)) {
    return { mode: "multi", presetKey: "belts" };
  }
  if (/sock/.test(lower)) {
    return { mode: "multi", presetKey: "socks" };
  }
  if (/accessor|cap|hat|sunglass|bag|wallet|watch|perfume/.test(lower)) {
    return { mode: "simple", presetKey: "one-size" };
  }
  return { mode: "multi", presetKey: "clothing" };
}

function slugify(str: string) {
  return str
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

function generateSku(slugBase: string, opt1: string, opt2: string) {
  const p1 = (slugBase || "DRV")
    .replace(/[^a-z0-9]/gi, "")
    .slice(0, 5)
    .toUpperCase();
  const p2 = (opt1 || "STD")
    .replace(/[^a-z0-9]/gi, "")
    .slice(0, 3)
    .toUpperCase();
  const p3 = (opt2 || "OS")
    .replace(/[^a-z0-9]/gi, "")
    .slice(0, 4)
    .toUpperCase();
  const rand = Math.floor(100 + Math.random() * 900);
  return `DRV-${p1}-${p2}-${p3}-${rand}`;
}

/**
 * Generates compact 10-digit pure numeric Code-128C base barcodes.
 */
function generateNumericBarcode(seedOffset = 0) {
  const yy = String(new Date().getFullYear()).slice(-2);
  const rand = String(Math.floor(100000 + Math.random() * 899999));
  const tail = String((Date.now() + seedOffset) % 100).padStart(2, "0");
  return `${yy}${rand}${tail}`;
}

/**
 * Client-side serverless-safe image compressor (max 1200px wide, WebP/JPEG q=0.82).
 * Guarantees photo uploads work cleanly on Vercel even without Cloudinary env vars.
 */
async function compressImageToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error("Could not read selected photo."));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error("Selected file is not a valid image."));
      img.onload = () => {
        const maxDim = 1200;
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

export function ProductForm({
  categories,
  collections,
  initial,
}: {
  categories: AdminOption[];
  collections: AdminOption[];
  initial?: ProductFormInitial;
}) {
  const router = useRouter();
  const isEdit = Boolean(initial?.id);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const initialCategoryId = initial?.categoryId ?? categories[0]?.id ?? "";
  const initialCategoryName =
    categories.find((c) => c.id === initialCategoryId)?.name ?? "";
  const initialSmart = detectSmartCategoryPreset(initialCategoryName);
  const initialPreset =
    OPTION_PRESETS.find((p) => p.key === initialSmart.presetKey) ??
    OPTION_PRESETS[0];

  const [name, setName] = useState(initial?.name ?? "");
  const [slug, setSlug] = useState(initial?.slug ?? "");
  const [description, setDescription] = useState(initial?.description ?? "");
  const [brand, setBrand] = useState(initial?.brand ?? "DREEVV");
  const [gender, setGender] = useState<"MEN" | "WOMEN" | "UNISEX">(
    initial?.gender ?? "UNISEX"
  );
  const [categoryId, setCategoryId] = useState(initialCategoryId);
  const [collectionId, setCollectionId] = useState(initial?.collectionId ?? "");
  const [batchCode, setBatchCode] = useState(initial?.batchCode ?? "");

  const [costPrice, setCostPrice] = useState(
    initial?.costPrice ? String(initial.costPrice) : ""
  );
  const [regularPrice, setRegularPrice] = useState(
    initial ? String(initial.regularPrice) : ""
  );
  const [salePrice, setSalePrice] = useState(
    initial?.salePrice ? String(initial.salePrice) : ""
  );

  // Media gallery state
  const [images, setImages] = useState<string[]>(initial?.images ?? []);
  const [urlInput, setUrlInput] = useState("");
  const [isDragging, setIsDragging] = useState(false);
  const [uploadingCount, setUploadingCount] = useState(0);
  const [uploadError, setUploadError] = useState<string | null>(null);

  const [isNew, setIsNew] = useState(initial?.isNew ?? true);
  const [isFeatured, setIsFeatured] = useState(initial?.isFeatured ?? false);
  const [isActive, setIsActive] = useState(initial?.isActive ?? true);

  // Sizes & Stock state
  const [mode, setMode] = useState<"simple" | "multi">(
    initial
      ? initial.variants.length > 1
        ? "multi"
        : "simple"
      : initialSmart.mode
  );
  const [option1Name, setOption1Name] = useState(
    initial?.option1Name || initialPreset.opt1Name
  );
  const [option2Name, setOption2Name] = useState(
    initial?.option2Name || initialPreset.opt2Name
  );
  const [opt1ValuesInput, setOpt1ValuesInput] = useState<string>(
    initialPreset.opt1Values
  );
  const [opt2ValuesInput, setOpt2ValuesInput] = useState<string>(
    initialPreset.opt2Values
  );

  const [variants, setVariants] = useState<VariantRow[]>(
    initial?.variants?.length
      ? initial.variants
      : [
          {
            option1Value: "Black",
            option2Value:
              initialSmart.mode === "simple"
                ? "One Size"
                : initialPreset.opt2Values.split(",")[0]?.trim() || "M",
            colorHex: "",
            variantImage: "",
            sku: generateSku("DRV", "BLK", "STD"),
            barcode: generateNumericBarcode(0),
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

  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [savedProductId, setSavedProductId] = useState<string | null>(
    initial?.id ?? null
  );
  const [justCreated, setJustCreated] = useState(false);
  const [copiedBarcode, setCopiedBarcode] = useState<string | null>(null);

  const activeCategoryName = useMemo(
    () => categories.find((c) => c.id === categoryId)?.name ?? "",
    [categories, categoryId]
  );
  const recommendedPreset = useMemo(
    () => detectSmartCategoryPreset(activeCategoryName),
    [activeCategoryName]
  );

  // Live Profit Preview
  const numCost = Number(costPrice) || 0;
  const numRegular = Number(regularPrice) || 0;
  const numSale = Number(salePrice) || 0;
  const effectiveSell = numSale > 0 ? numSale : numRegular;
  const profit = effectiveSell - numCost;
  const marginPct =
    effectiveSell > 0 ? Math.round((profit / effectiveSell) * 100) : 0;

  const cloudinaryCloud = process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME;
  const cloudinaryPreset = process.env.NEXT_PUBLIC_CLOUDINARY_UPLOAD_PRESET;

  const updateVariant = (idx: number, patch: Partial<VariantRow>) => {
    setVariants((prev) =>
      prev.map((row, i) => (i === idx ? { ...row, ...patch } : row))
    );
  };

  // Smart Auto-Sizes when Category changes on new product
  const handleCategoryChange = (nextCategoryId: string) => {
    setCategoryId(nextCategoryId);
    if (isEdit) return;

    const catName =
      categories.find((c) => c.id === nextCategoryId)?.name ?? "";
    const smart = detectSmartCategoryPreset(catName);
    const preset =
      OPTION_PRESETS.find((p) => p.key === smart.presetKey) ?? OPTION_PRESETS[0];

    setOption1Name(preset.opt1Name);
    setOption2Name(preset.opt2Name);
    setOpt1ValuesInput(preset.opt1Values);
    setOpt2ValuesInput(preset.opt2Values);

    if (smart.mode === "simple") {
      setMode("simple");
      setVariants((prev) => {
        if (prev.length > 1) return prev;
        return [
          {
            ...(prev[0] ?? {
              colorHex: "",
              variantImage: images[0] ?? "",
              sku: generateSku(slug || name, "STD", "OS"),
              barcode: generateNumericBarcode(0),
              costPrice: "",
              regularPrice: "",
              salePrice: "",
              stock: 5,
              lowStockThreshold: 3,
              batchCode,
              isActive: true,
            }),
            option1Value: "Default",
            option2Value: "One Size",
          },
        ];
      });
    } else {
      setMode("multi");
    }
  };

  // Multi-photo upload (Cloudinary direct if configured, else Vercel-safe client-side compressed photo)
  const uploadFiles = async (fileList: FileList | File[]) => {
    const files = Array.from(fileList);
    if (files.length === 0) return;

    setUploadError(null);
    setUploadingCount((c) => c + files.length);

    for (const file of files) {
      try {
        if (!file.type.startsWith("image/")) {
          setUploadError(`"${file.name}" is not an image file.`);
          continue;
        }
        if (file.size > 10 * 1024 * 1024) {
          setUploadError(`"${file.name}" is larger than 10MB.`);
          continue;
        }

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
            const compressed = await compressImageToDataUrl(file);
            setImages((prev) => [...prev, compressed]);
          }
        } else {
          const compressed = await compressImageToDataUrl(file);
          setImages((prev) => [...prev, compressed]);
        }
      } catch {
        setUploadError(`Could not upload "${file.name}". Please try again.`);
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
    if (preset.key === "one-size") {
      switchToSimple();
      return;
    }
    setMode("multi");
    setOption1Name(preset.opt1Name);
    setOption2Name(preset.opt2Name);
    setOpt1ValuesInput(preset.opt1Values);
    setOpt2ValuesInput(preset.opt2Values);
  };

  const addSizesFromInputs = () => {
    const list1 = opt1ValuesInput
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);
    const list2 = opt2ValuesInput
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);

    const o1 = list1.length > 0 ? list1 : ["Default"];
    const o2 = list2.length > 0 ? list2 : ["One Size"];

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
        option2Value: "One Size",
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
        option1Value: prev[prev.length - 1]?.option1Value || "Black",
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

  const copyBarcode = (code: string) => {
    if (typeof navigator !== "undefined" && navigator.clipboard) {
      void navigator.clipboard.writeText(code);
      setCopiedBarcode(code);
      window.setTimeout(() => setCopiedBarcode(null), 1400);
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      setError("Please enter a Product Name.");
      return;
    }
    if (!regularPrice || Number(regularPrice) <= 0) {
      setError("Please enter a Main Price greater than 0.");
      return;
    }
    if (!categoryId) {
      setError("Please choose a Category.");
      return;
    }

    setError(null);
    setSaving(true);

    const payload = {
      name: name.trim(),
      slug: slug || slugify(name),
      description: description.trim() || null,
      brand: brand.trim() || "DREEVV",
      gender,
      categoryId,
      collectionId: collectionId || null,
      batchCode: batchCode.trim() || null,
      costPrice: Number(costPrice) || 0,
      regularPrice: Number(regularPrice),
      salePrice: salePrice.trim() ? Number(salePrice) : null,
      images,
      option1Name: mode === "multi" ? option1Name || "Color" : null,
      option2Name: mode === "multi" ? option2Name || "Size" : null,
      isNew,
      isFeatured,
      isActive,
      variants: variants.map((v) => ({
        id: v.id,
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
        setError(data.error || "Could not save product. Please try again.");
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
      setError("Network error while saving. Please check your connection.");
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-5 pb-16">
      {/* Top Sticky Action Bar */}
      <div className="sticky top-0 z-20 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#ECEEF2] bg-white/95 px-4 py-3 shadow-xs backdrop-blur-md">
        <div className="flex min-w-0 items-center gap-3">
          <Link
            href="/admin/products"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-[#ECEEF2] bg-[#F6F7F9] text-[#111111] transition-colors hover:border-[#111111] hover:bg-white"
            aria-label="Back to products"
          >
            <ArrowLeft className="h-4 w-4" strokeWidth={2} />
          </Link>
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <h2 className="truncate font-sans text-base font-bold text-[#111111]">
                {name || (isEdit ? "Edit Product" : "New Product")}
              </h2>
              <span
                className={`shrink-0 rounded-full px-2.5 py-0.5 font-sans text-[10px] font-semibold ${
                  isActive
                    ? "bg-emerald-50 text-emerald-700"
                    : "bg-[#F6F7F9] text-[#6B7280]"
                }`}
              >
                {isActive ? "Live" : "Hidden"}
              </span>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {savedProductId && (
            <Link
              href={`/admin/barcodes?productId=${savedProductId}`}
              className="inline-flex h-9 items-center gap-1.5 rounded-full border border-[#ECEEF2] bg-[#F6F7F9] px-3.5 font-sans text-xs font-semibold text-[#111111] hover:border-[#111111] hover:bg-white"
            >
              <Barcode className="h-3.5 w-3.5 text-[#E11D2E]" strokeWidth={2} />
              <span>Print Barcodes</span>
            </Link>
          )}
          <Link
            href="/admin/products"
            className="inline-flex h-9 items-center rounded-full border border-[#ECEEF2] bg-white px-4 font-sans text-xs font-semibold text-[#6B7280] hover:border-[#111111] hover:text-[#111111]"
          >
            Cancel
          </Link>
          <button
            type="submit"
            disabled={saving || uploadingCount > 0}
            className="h-9 rounded-full bg-[#E11D2E] px-5 font-sans text-xs font-semibold text-white transition-colors hover:bg-[#C81626] disabled:opacity-50"
          >
            {saving ? "Saving..." : "Save Product"}
          </button>
        </div>
      </div>

      {/* Post-Save Success Banner */}
      {justCreated && savedProductId && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-emerald-200 bg-emerald-50 p-4">
          <div className="flex items-center gap-2 font-sans text-sm font-semibold text-emerald-900">
            <Check className="h-4 w-4 text-emerald-700" strokeWidth={2.5} />
            <span>
              Product saved! Unique barcodes are ready for every piece in stock.
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Link
              href={`/admin/barcodes?productId=${savedProductId}`}
              className="rounded-full bg-[#E11D2E] px-4 py-2 font-sans text-xs font-semibold text-white hover:bg-[#C81626]"
            >
              Print Barcode Stickers →
            </Link>
            <button
              type="button"
              onClick={() => {
                router.push("/admin/products/new");
                router.refresh();
              }}
              className="rounded-full border border-emerald-700 bg-white px-4 py-2 font-sans text-xs font-semibold text-emerald-800 hover:bg-emerald-100"
            >
              + Add Another Product
            </button>
          </div>
        </div>
      )}

      {error && (
        <div className="rounded-2xl border border-[#E11D2E]/30 bg-[#FFF1F2] p-3.5 font-sans text-xs font-medium text-[#C81626]">
          {error}
        </div>
      )}

      {/* Balanced 2-Column Layout with Sticky Right Sidebar */}
      <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-12">
        {/* LEFT MAIN COLUMN (8 Cols) */}
        <div className="space-y-5 lg:col-span-8">
          {/* 1. Product Info Card (Name + Brand side-by-side, Description below) */}
          <section className="space-y-4 rounded-2xl border border-[#ECEEF2] bg-white p-5">
            <h3 className="font-sans text-sm font-bold text-[#111111]">
              Product Details
            </h3>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <label className="block sm:col-span-2">
                <span className="mb-1.5 block font-sans text-xs font-semibold text-[#111111]">
                  Product Name *
                </span>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => {
                    setName(e.target.value);
                    if (!isEdit) setSlug(slugify(e.target.value));
                  }}
                  placeholder="e.g. Nike Dunk Low Panda or Heavyweight Hoodie"
                  className="h-10 w-full rounded-xl border border-[#ECEEF2] bg-[#F6F7F9] px-3.5 text-sm text-[#111111] focus:border-[#111111] focus:bg-white focus:outline-none"
                />
              </label>

              <label className="block">
                <span className="mb-1.5 block font-sans text-xs font-semibold text-[#111111]">
                  Brand
                </span>
                <input
                  type="text"
                  value={brand}
                  onChange={(e) => setBrand(e.target.value)}
                  placeholder="Nike, Adidas, DREEVV"
                  className="h-10 w-full rounded-xl border border-[#ECEEF2] bg-[#F6F7F9] px-3.5 text-sm text-[#111111] focus:border-[#111111] focus:bg-white focus:outline-none"
                />
              </label>
            </div>

            <label className="block">
              <span className="mb-1.5 block font-sans text-xs font-semibold text-[#111111]">
                Description (Optional)
              </span>
              <textarea
                rows={3}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Write fabric details, fit notes, or special highlights..."
                className="w-full rounded-xl border border-[#ECEEF2] bg-[#F6F7F9] p-3.5 text-sm text-[#111111] focus:border-[#111111] focus:bg-white focus:outline-none"
              />
            </label>

            <label className="block">
              <span className="mb-1 block font-sans text-[11px] font-medium text-[#6B7280]">
                Website Link: /product/{slug || "auto-generated"}
              </span>
              <input
                type="text"
                value={slug}
                onChange={(e) => setSlug(slugify(e.target.value))}
                placeholder="auto-generated-from-name"
                className="h-9 w-full rounded-xl border border-[#ECEEF2] bg-[#F6F7F9] px-3 font-mono text-xs text-[#6B7280] focus:border-[#111111] focus:bg-white focus:text-[#111111] focus:outline-none"
              />
            </label>
          </section>

          {/* 2. Photos Card (Drag-and-Drop Multi-Photo Upload) */}
          <section className="space-y-4 rounded-2xl border border-[#ECEEF2] bg-white p-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="font-sans text-sm font-bold text-[#111111]">
                Product Photos
              </h3>
              <span className="rounded-full bg-[#F6F7F9] px-2.5 py-0.5 font-sans text-[10px] font-medium text-[#6B7280]">
                {cloudinaryCloud && cloudinaryPreset
                  ? "Fast Cloud Upload Ready"
                  : "Auto-Compressed Photo Upload Ready"}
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
              className={`flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed px-4 py-7 text-center transition-colors ${
                isDragging
                  ? "border-[#E11D2E] bg-[#FFF1F2]"
                  : "border-[#ECEEF2] bg-[#F6F7F9]/60 hover:border-[#111111]"
              }`}
            >
              <Upload className="h-6 w-6 text-[#6B7280]" strokeWidth={1.8} />
              <p className="mt-2 font-sans text-xs font-semibold text-[#111111]">
                {uploadingCount > 0
                  ? `Adding ${uploadingCount} photo(s)...`
                  : "Drop product photos here, or click to browse"}
              </p>
              <p className="mt-0.5 font-sans text-[11px] text-[#6B7280]">
                JPG, PNG, or WebP · First photo is used as the main Cover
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
              <p className="text-xs font-medium text-[#E11D2E]">{uploadError}</p>
            )}

            <div className="flex gap-2">
              <input
                type="url"
                value={urlInput}
                onChange={(e) => setUrlInput(e.target.value)}
                placeholder="Or paste a photo link (https://...)"
                className="h-9 flex-1 rounded-full border border-[#ECEEF2] bg-[#F6F7F9] px-4 font-mono text-xs focus:border-[#111111] focus:bg-white focus:outline-none"
              />
              <button
                type="button"
                onClick={addImageUrl}
                className="h-9 rounded-full border border-[#ECEEF2] bg-white px-4 font-sans text-xs font-semibold text-[#111111] hover:border-[#111111]"
              >
                + Add Link
              </button>
            </div>

            {images.length > 0 && (
              <div className="grid grid-cols-3 gap-3 sm:grid-cols-4">
                {images.map((src, idx) => (
                  <div
                    key={`${src.slice(0, 32)}-${idx}`}
                    className="group relative aspect-[3/4] overflow-hidden rounded-xl border border-[#ECEEF2] bg-[#F6F7F9]"
                  >
                    {idx === 0 && (
                      <span className="absolute top-1.5 left-1.5 z-10 rounded-full bg-[#111111] px-2 py-0.5 font-sans text-[9px] font-bold text-white">
                        Cover
                      </span>
                    )}
                    <button
                      type="button"
                      onClick={() =>
                        setImages((prev) => prev.filter((_, i) => i !== idx))
                      }
                      aria-label="Remove photo"
                      className="absolute top-1.5 right-1.5 z-10 flex h-6 w-6 items-center justify-center rounded-full bg-white/90 text-[#111111] shadow-xs hover:bg-[#E11D2E] hover:text-white"
                    >
                      <X className="h-3.5 w-3.5" strokeWidth={2.2} />
                    </button>

                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={src}
                      alt={`Product photo ${idx + 1}`}
                      className="h-full w-full object-cover object-center"
                    />

                    <div className="absolute inset-x-1.5 bottom-1.5 z-10 flex justify-between opacity-0 transition-opacity group-hover:opacity-100">
                      <button
                        type="button"
                        disabled={idx === 0}
                        onClick={() => moveImage(idx, -1)}
                        className="flex h-6 w-6 items-center justify-center rounded-full bg-white/90 text-[#111111] disabled:opacity-30"
                        aria-label="Move left"
                      >
                        <ChevronLeft className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        disabled={idx === images.length - 1}
                        onClick={() => moveImage(idx, 1)}
                        className="flex h-6 w-6 items-center justify-center rounded-full bg-white/90 text-[#111111] disabled:opacity-30"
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

          {/* 3. Pricing Card (All 3 Prices Clearly Visible Side-by-Side + Live Profit Below) */}
          <section className="space-y-4 rounded-2xl border border-[#ECEEF2] bg-white p-5">
            <h3 className="font-sans text-sm font-bold text-[#111111]">
              Pricing (BDT ৳)
            </h3>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <label className="block">
                <span className="mb-1.5 block font-sans text-xs font-semibold text-[#111111]">
                  Main Price (৳) *
                </span>
                <input
                  type="number"
                  min={1}
                  required
                  value={regularPrice}
                  onChange={(e) => setRegularPrice(e.target.value)}
                  placeholder="e.g. 2490"
                  className="h-10 w-full rounded-xl border border-[#ECEEF2] bg-[#F6F7F9] px-3.5 font-mono text-sm font-bold text-[#111111] focus:border-[#111111] focus:bg-white focus:outline-none"
                />
              </label>

              <label className="block">
                <span className="mb-1.5 block font-sans text-xs font-semibold text-[#111111]">
                  Offer / Sale Price (Optional)
                </span>
                <input
                  type="number"
                  min={1}
                  value={salePrice}
                  onChange={(e) => setSalePrice(e.target.value)}
                  placeholder="Leave empty if no offer"
                  className="h-10 w-full rounded-xl border border-[#ECEEF2] bg-[#F6F7F9] px-3.5 font-mono text-sm text-[#111111] focus:border-[#111111] focus:bg-white focus:outline-none"
                />
              </label>

              <label className="block">
                <span className="mb-1.5 block font-sans text-xs font-semibold text-[#111111]">
                  Buying Cost (Optional)
                </span>
                <input
                  type="number"
                  min={0}
                  value={costPrice}
                  onChange={(e) => setCostPrice(e.target.value)}
                  placeholder="e.g. 1200"
                  className="h-10 w-full rounded-xl border border-[#ECEEF2] bg-[#F6F7F9] px-3.5 font-mono text-sm text-[#111111] focus:border-[#111111] focus:bg-white focus:outline-none"
                />
              </label>
            </div>

            {effectiveSell > 0 && numCost > 0 && (
              <div
                className={`flex items-center justify-between rounded-xl px-4 py-2.5 font-sans text-xs font-semibold ${
                  profit >= 0
                    ? "bg-emerald-50 text-emerald-800"
                    : "bg-[#FFF1F2] text-[#C81626]"
                }`}
              >
                <span>Estimated Profit per Piece</span>
                <span className="font-mono text-sm font-bold tabular-nums">
                  {formatPrice(profit)} ({marginPct}%)
                </span>
              </div>
            )}
          </section>

          {/* 4. Super Easy Sizes & Stock Section */}
          <section className="space-y-4 rounded-2xl border border-[#ECEEF2] bg-white p-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="font-sans text-sm font-bold text-[#111111]">
                  Sizes &amp; Stock
                </h3>
                <p className="mt-0.5 font-sans text-[11px] text-[#6B7280]">
                  Every piece in stock automatically gets its own unique barcode
                  sticker when saved.
                </p>
              </div>

              <div className="inline-flex rounded-full bg-[#F6F7F9] p-1">
                <button
                  type="button"
                  onClick={switchToSimple}
                  className={`rounded-full px-3.5 py-1.5 font-sans text-xs font-semibold transition-colors ${
                    mode === "simple"
                      ? "bg-[#111111] text-white"
                      : "text-[#6B7280] hover:text-[#111111]"
                  }`}
                >
                  Single Size (One Size)
                </button>
                <button
                  type="button"
                  onClick={() => setMode("multi")}
                  className={`rounded-full px-3.5 py-1.5 font-sans text-xs font-semibold transition-colors ${
                    mode === "multi"
                      ? "bg-[#111111] text-white"
                      : "text-[#6B7280] hover:text-[#111111]"
                  }`}
                >
                  Multiple Sizes / Colors
                </button>
              </div>
            </div>

            {mode === "multi" && (
              <div className="space-y-3 rounded-2xl border border-[#ECEEF2] bg-[#F6F7F9]/70 p-4">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="mr-1 font-sans text-[11px] font-semibold text-[#6B7280]">
                    Quick Size Presets:
                  </span>
                  {OPTION_PRESETS.map((preset) => {
                    const isRecommended =
                      preset.key === recommendedPreset.presetKey;
                    return (
                      <button
                        key={preset.key}
                        type="button"
                        onClick={() => applyPreset(preset)}
                        className={`rounded-full border px-3 py-1 font-sans text-[11px] font-semibold transition-colors ${
                          isRecommended
                            ? "border-[#E11D2E] bg-[#FFF1F2] text-[#E11D2E]"
                            : "border-[#ECEEF2] bg-white text-[#111111] hover:border-[#111111]"
                        }`}
                      >
                        {preset.label}
                        {isRecommended ? " ★" : ""}
                      </button>
                    );
                  })}
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <label className="block">
                    <span className="mb-1 block font-sans text-xs font-semibold text-[#111111]">
                      Colors (comma separated)
                    </span>
                    <input
                      type="text"
                      value={opt1ValuesInput}
                      onChange={(e) => setOpt1ValuesInput(e.target.value)}
                      placeholder="e.g. Black, White"
                      className="h-10 w-full rounded-xl border border-[#ECEEF2] bg-white px-3.5 text-sm text-[#111111]"
                    />
                  </label>
                  <label className="block">
                    <span className="mb-1 block font-sans text-xs font-semibold text-[#111111]">
                      Sizes (comma separated)
                    </span>
                    <input
                      type="text"
                      value={opt2ValuesInput}
                      onChange={(e) => setOpt2ValuesInput(e.target.value)}
                      placeholder={
                        recommendedPreset.presetKey.includes("shoes")
                          ? "e.g. EU 40, EU 41, EU 42, EU 43, EU 44"
                          : "e.g. S, M, L, XL, XXL"
                      }
                      className="h-10 w-full rounded-xl border border-[#ECEEF2] bg-white px-3.5 text-sm text-[#111111]"
                    />
                  </label>
                </div>

                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={addSizesFromInputs}
                    className="inline-flex h-9 items-center gap-1.5 rounded-full bg-[#E11D2E] px-4 font-sans text-xs font-semibold text-white transition-colors hover:bg-[#C81626]"
                  >
                    <Sparkles className="h-3.5 w-3.5" strokeWidth={2} />
                    <span>+ Add Sizes</span>
                  </button>
                  <button
                    type="button"
                    onClick={addManualVariant}
                    className="inline-flex h-9 items-center gap-1 rounded-full border border-[#ECEEF2] bg-white px-4 font-sans text-xs font-semibold text-[#111111] hover:border-[#111111]"
                  >
                    <Plus className="h-3.5 w-3.5" strokeWidth={2} />
                    <span>+ Add 1 Row</span>
                  </button>
                </div>
              </div>
            )}

            {/* Friendly Price Hint + Bigger Readable Variant Table */}
            <div className="space-y-2.5">
              <p className="font-sans text-[11px] text-[#6B7280]">
                Leave <strong>Special Price</strong> empty to use the Main Price.
              </p>

              <div className="hidden grid-cols-12 gap-2.5 px-3 font-sans text-[11px] font-semibold text-[#6B7280] md:grid">
                <span className="col-span-1">Photo</span>
                <span className="col-span-3">Color</span>
                <span className="col-span-2">Size</span>
                <span className="col-span-2">Stock (Qty)</span>
                <span className="col-span-2">Special Price (Opt)</span>
                <span className="col-span-2 text-right">Code / Del</span>
              </div>

              {variants.map((v, idx) => (
                <div
                  key={v.id ?? idx}
                  className="grid grid-cols-2 items-center gap-2.5 rounded-2xl border border-[#ECEEF2] bg-[#F6F7F9]/60 p-3 md:grid-cols-12"
                >
                  {/* Variant Photo Picker */}
                  <div className="md:col-span-1">
                    {images.length > 0 ? (
                      <button
                        type="button"
                        title="Click to switch photo for this color"
                        onClick={() => {
                          const curIdx = images.indexOf(v.variantImage);
                          const nextImg = images[(curIdx + 1) % images.length];
                          updateVariant(idx, { variantImage: nextImg });
                        }}
                        className="relative h-10 w-10 overflow-hidden rounded-xl border border-[#ECEEF2] bg-white"
                      >
                        {v.variantImage ? (
                          /* eslint-disable-next-line @next/next/no-img-element */
                          <img
                            src={v.variantImage}
                            alt=""
                            className="h-full w-full object-cover"
                          />
                        ) : (
                          <ImagePlus className="mx-auto h-4 w-4 text-[#6B7280]" />
                        )}
                      </button>
                    ) : (
                      <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#ECEEF2] bg-white text-neutral-300">
                        <ImagePlus className="h-4 w-4" />
                      </div>
                    )}
                  </div>

                  {/* Wider Color Input */}
                  <input
                    type="text"
                    placeholder="Color (e.g. Black)"
                    value={v.option1Value}
                    onChange={(e) =>
                      updateVariant(idx, { option1Value: e.target.value })
                    }
                    className="h-10 rounded-xl border border-[#ECEEF2] bg-white px-3 text-sm font-medium text-[#111111] focus:border-[#111111] focus:outline-none md:col-span-3"
                  />

                  {/* Wider Size Input */}
                  <input
                    type="text"
                    placeholder="Size (e.g. L / EU 42)"
                    value={v.option2Value}
                    onChange={(e) =>
                      updateVariant(idx, { option2Value: e.target.value })
                    }
                    className="h-10 rounded-xl border border-[#ECEEF2] bg-white px-3 font-mono text-sm font-semibold text-[#111111] focus:border-[#111111] focus:outline-none md:col-span-2"
                  />

                  {/* Bigger Stock (Qty) Input */}
                  <input
                    type="number"
                    min={0}
                    required
                    placeholder="Qty"
                    value={v.stock}
                    onChange={(e) =>
                      updateVariant(idx, { stock: Number(e.target.value) || 0 })
                    }
                    className="h-10 rounded-xl border border-[#ECEEF2] bg-white px-3 font-mono text-sm font-bold text-[#111111] focus:border-[#111111] focus:outline-none md:col-span-2"
                  />

                  {/* Special Price (Opt) */}
                  <input
                    type="number"
                    min={1}
                    placeholder="Same as Main"
                    value={v.regularPrice}
                    onChange={(e) =>
                      updateVariant(idx, { regularPrice: e.target.value })
                    }
                    className="h-10 rounded-xl border border-[#ECEEF2] bg-white px-3 font-mono text-xs text-[#111111] placeholder:text-[#9CA3AF] focus:border-[#111111] focus:outline-none md:col-span-2"
                  />

                  {/* Copy Base Code & Delete */}
                  <div className="flex items-center justify-end gap-1.5 md:col-span-2">
                    <button
                      type="button"
                      onClick={() => copyBarcode(v.barcode)}
                      title={`Copy code: ${v.barcode}`}
                      className="flex h-10 w-9 items-center justify-center rounded-xl border border-[#ECEEF2] bg-white text-[#6B7280] hover:border-[#111111] hover:text-[#111111]"
                    >
                      {copiedBarcode === v.barcode ? (
                        <Check className="h-3.5 w-3.5 text-emerald-600" />
                      ) : (
                        <Copy className="h-3.5 w-3.5" />
                      )}
                    </button>
                    <button
                      type="button"
                      disabled={variants.length <= 1}
                      onClick={() =>
                        setVariants((prev) => prev.filter((_, i) => i !== idx))
                      }
                      className="flex h-10 w-9 items-center justify-center rounded-xl bg-[#FFF1F2] text-[#E11D2E] hover:bg-[#E11D2E] hover:text-white disabled:opacity-30"
                      aria-label="Remove size row"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </section>
        </div>

        {/* STICKY RIGHT SIDEBAR COLUMN (4 Cols — Zero Empty White Gap, Single Batch Field) */}
        <div className="space-y-5 lg:sticky lg:top-6 lg:col-span-4 lg:self-start">
          {/* 1. Visibility Card */}
          <section className="space-y-4 rounded-2xl border border-[#ECEEF2] bg-white p-5">
            <h3 className="font-sans text-sm font-bold text-[#111111]">
              Visibility
            </h3>

            <select
              value={isActive ? "active" : "draft"}
              onChange={(e) => setIsActive(e.target.value === "active")}
              className="h-10 w-full rounded-xl border border-[#ECEEF2] bg-[#F6F7F9] px-3.5 font-sans text-sm font-semibold text-[#111111] focus:border-[#111111] focus:bg-white focus:outline-none"
            >
              <option value="active">Live (Website &amp; POS)</option>
              <option value="draft">Hidden (Not on Website)</option>
            </select>

            <div className="space-y-2.5 pt-1 font-sans text-xs font-medium text-[#111111]">
              <label className="flex cursor-pointer items-center gap-2.5">
                <input
                  type="checkbox"
                  checked={isNew}
                  onChange={(e) => setIsNew(e.target.checked)}
                  className="h-4 w-4 accent-[#E11D2E]"
                />
                <span>New Arrival</span>
              </label>
              <label className="flex cursor-pointer items-center gap-2.5">
                <input
                  type="checkbox"
                  checked={isFeatured}
                  onChange={(e) => setIsFeatured(e.target.checked)}
                  className="h-4 w-4 accent-[#E11D2E]"
                />
                <span>Featured</span>
              </label>
            </div>
          </section>

          {/* 2. Category & Group Card */}
          <section className="space-y-4 rounded-2xl border border-[#ECEEF2] bg-white p-5">
            <h3 className="font-sans text-sm font-bold text-[#111111]">
              Category &amp; Group
            </h3>

            <div>
              <span className="mb-1.5 block font-sans text-xs font-semibold text-[#111111]">
                For
              </span>
              <div className="grid grid-cols-3 gap-1 rounded-full bg-[#F6F7F9] p-1">
                {(
                  [
                    { value: "MEN", label: "Men" },
                    { value: "WOMEN", label: "Women" },
                    { value: "UNISEX", label: "Unisex" },
                  ] as const
                ).map((g) => (
                  <button
                    key={g.value}
                    type="button"
                    onClick={() => setGender(g.value)}
                    className={`h-8 rounded-full font-sans text-xs font-semibold transition-colors ${
                      gender === g.value
                        ? "bg-[#111111] text-white"
                        : "text-[#6B7280] hover:text-[#111111]"
                    }`}
                  >
                    {g.label}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <div className="mb-1.5 flex items-center justify-between">
                <span className="font-sans text-xs font-semibold text-[#111111]">
                  Category *
                </span>
                <Link
                  href="/admin/categories"
                  className="font-sans text-[11px] font-semibold text-[#E11D2E] hover:underline"
                >
                  + Add Category
                </Link>
              </div>
              <select
                required
                value={categoryId}
                onChange={(e) => handleCategoryChange(e.target.value)}
                className="h-10 w-full rounded-xl border border-[#ECEEF2] bg-[#F6F7F9] px-3.5 text-sm font-medium text-[#111111] focus:border-[#111111] focus:bg-white focus:outline-none"
              >
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>

            <label className="block">
              <span className="mb-1.5 block font-sans text-xs font-semibold text-[#111111]">
                Collection (Optional)
              </span>
              <select
                value={collectionId}
                onChange={(e) => setCollectionId(e.target.value)}
                className="h-10 w-full rounded-xl border border-[#ECEEF2] bg-[#F6F7F9] px-3.5 text-sm text-[#111111] focus:border-[#111111] focus:bg-white focus:outline-none"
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
              <span className="mb-1.5 block font-sans text-xs font-semibold text-[#111111]">
                Batch / Lot Code (Optional)
              </span>
              <input
                type="text"
                value={batchCode}
                onChange={(e) => setBatchCode(e.target.value)}
                placeholder="e.g. CN-DEC-01"
                className="h-10 w-full rounded-xl border border-[#ECEEF2] bg-[#F6F7F9] px-3.5 font-mono text-xs uppercase text-[#111111] focus:border-[#111111] focus:bg-white focus:outline-none"
              />
            </label>
          </section>
        </div>
      </div>
    </form>
  );
}
