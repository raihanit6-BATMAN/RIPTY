"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { Plus, Sparkles, Trash2 } from "lucide-react";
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
  const isEdit = Boolean(initial?.id);

  const [name, setName] = useState(initial?.name ?? "");
  const [slug, setSlug] = useState(initial?.slug ?? "");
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
  const [imagesText, setImagesText] = useState(
    (initial?.images ?? []).join("\n")
  );
  const [isNew, setIsNew] = useState(initial?.isNew ?? false);
  const [isFeatured, setIsFeatured] = useState(initial?.isFeatured ?? false);
  const [isActive, setIsActive] = useState(initial?.isActive ?? true);

  // Simple vs Multi-Variant mode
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
            barcode: "DRV-NEW-BLK-FS",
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

  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  // Live Profit & Margin Preview
  const numCost = Number(costPrice) || 0;
  const effectiveSell = salePrice.trim()
    ? Number(salePrice) || 0
    : Number(regularPrice) || 0;
  const profit = effectiveSell - numCost;
  const marginPct =
    effectiveSell > 0 ? Math.round((profit / effectiveSell) * 100) : 0;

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
    for (const v1 of o1) {
      for (const v2 of o2) {
        const code = generateSku(slug || name, v1, v2);
        nextRows.push({
          option1Value: v1,
          option2Value: v2,
          colorHex: "",
          variantImage: "",
          sku: code,
          barcode: code,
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
    const code = generateSku(slug || name, "STD", "OS");
    setVariants([
      {
        option1Value: "Default",
        option2Value: "Free Size",
        colorHex: "",
        variantImage: "",
        sku: code,
        barcode: code,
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
    const code = generateSku(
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
        variantImage: "",
        sku: code,
        barcode: code,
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
      images: imagesText
        .split("\n")
        .map((line) => line.trim())
        .filter(Boolean),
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
      const url = isEdit
        ? `/api/admin/products/${initial!.id}`
        : "/api/admin/products";
      const res = await fetch(url, {
        method: isEdit ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Failed to save product");
        setSaving(false);
        return;
      }

      router.push("/admin/products");
      router.refresh();
    } catch {
      setError("Network error while saving product");
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      {error && (
        <div className="border border-[#E11D2E]/40 bg-[#FFF5F6] p-3 font-sans text-xs text-[#C8102E]">
          {error}
        </div>
      )}

      {/* Basic Details */}
      <div className="grid grid-cols-1 gap-4 border border-neutral-200 bg-white p-5 md:grid-cols-2">
        <label className="block">
          <span className="mb-1 block font-mono text-[10px] font-bold tracking-[0.12em] text-neutral-500 uppercase">
            Product Name
          </span>
          <input
            type="text"
            required
            value={name}
            onChange={(e) => {
              setName(e.target.value);
              if (!isEdit) setSlug(slugify(e.target.value));
            }}
            className="h-10 w-full border border-neutral-300 px-3 text-sm focus:border-[#0A0A0A] focus:outline-none"
          />
        </label>

        <label className="block">
          <span className="mb-1 block font-mono text-[10px] font-bold tracking-[0.12em] text-neutral-500 uppercase">
            Slug
          </span>
          <input
            type="text"
            required
            value={slug}
            onChange={(e) => setSlug(slugify(e.target.value))}
            className="h-10 w-full border border-neutral-300 px-3 font-mono text-xs focus:border-[#0A0A0A] focus:outline-none"
          />
        </label>

        <label className="block">
          <span className="mb-1 block font-mono text-[10px] font-bold tracking-[0.12em] text-neutral-500 uppercase">
            Brand
          </span>
          <input
            type="text"
            value={brand}
            onChange={(e) => setBrand(e.target.value)}
            className="h-10 w-full border border-neutral-300 px-3 text-sm focus:border-[#0A0A0A] focus:outline-none"
          />
        </label>

        <label className="block">
          <span className="mb-1 block font-mono text-[10px] font-bold tracking-[0.12em] text-neutral-500 uppercase">
            Batch / Lot Code (e.g. CN-DEC-01)
          </span>
          <input
            type="text"
            value={batchCode}
            onChange={(e) => setBatchCode(e.target.value)}
            placeholder="CN-DEC-01"
            className="h-10 w-full border border-neutral-300 px-3 font-mono text-xs uppercase focus:border-[#0A0A0A] focus:outline-none"
          />
        </label>

        <label className="block">
          <span className="mb-1 block font-mono text-[10px] font-bold tracking-[0.12em] text-neutral-500 uppercase">
            Gender
          </span>
          <select
            value={gender}
            onChange={(e) =>
              setGender(e.target.value as "MEN" | "WOMEN" | "UNISEX")
            }
            className="h-10 w-full border border-neutral-300 bg-white px-3 text-sm"
          >
            <option value="UNISEX">Unisex</option>
            <option value="MEN">Men</option>
            <option value="WOMEN">Women</option>
          </select>
        </label>

        <div className="grid grid-cols-2 gap-3">
          <label className="block">
            <span className="mb-1 block font-mono text-[10px] font-bold tracking-[0.12em] text-neutral-500 uppercase">
              Category
            </span>
            <select
              required
              value={categoryId}
              onChange={(e) => setCategoryId(e.target.value)}
              className="h-10 w-full border border-neutral-300 bg-white px-2.5 text-xs"
            >
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </label>

          <label className="block">
            <span className="mb-1 block font-mono text-[10px] font-bold tracking-[0.12em] text-neutral-500 uppercase">
              Collection
            </span>
            <select
              value={collectionId}
              onChange={(e) => setCollectionId(e.target.value)}
              className="h-10 w-full border border-neutral-300 bg-white px-2.5 text-xs"
            >
              <option value="">None</option>
              {collections.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </label>
        </div>

        <label className="block md:col-span-2">
          <span className="mb-1 block font-mono text-[10px] font-bold tracking-[0.12em] text-neutral-500 uppercase">
            Description
          </span>
          <textarea
            rows={2}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            className="w-full border border-neutral-300 p-3 text-sm focus:border-[#0A0A0A] focus:outline-none"
          />
        </label>
      </div>

      {/* Pricing + Live Profit Preview */}
      <div className="space-y-4 border border-neutral-200 bg-white p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-mono text-xs font-bold tracking-[0.14em] uppercase">
            Pricing &amp; Landed Cost (BDT)
          </h2>
          {effectiveSell > 0 && (
            <div
              className={`rounded-xs px-2.5 py-1 font-mono text-xs font-bold tabular-nums ${
                profit >= 0
                  ? "bg-emerald-50 text-emerald-700"
                  : "bg-[#FFF0F2] text-[#E11D2E]"
              }`}
            >
              Profit: {formatPrice(profit)} · Margin: {marginPct}%
            </div>
          )}
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          <label className="block">
            <span className="mb-1 block font-mono text-[10px] font-bold tracking-[0.12em] text-neutral-500 uppercase">
              Cost Price / Landed Cost (৳)
            </span>
            <input
              type="number"
              min={0}
              required
              value={costPrice}
              onChange={(e) => setCostPrice(e.target.value)}
              className="h-10 w-full border border-neutral-300 px-3 font-mono text-sm"
            />
          </label>

          <label className="block">
            <span className="mb-1 block font-mono text-[10px] font-bold tracking-[0.12em] text-neutral-500 uppercase">
              Regular Price / MRP (৳)
            </span>
            <input
              type="number"
              min={1}
              required
              value={regularPrice}
              onChange={(e) => setRegularPrice(e.target.value)}
              className="h-10 w-full border border-neutral-300 px-3 font-mono text-sm"
            />
          </label>

          <label className="block">
            <span className="mb-1 block font-mono text-[10px] font-bold tracking-[0.12em] text-neutral-500 uppercase">
              Sale Price (৳, Optional)
            </span>
            <input
              type="number"
              min={1}
              value={salePrice}
              onChange={(e) => setSalePrice(e.target.value)}
              placeholder="Optional"
              className="h-10 w-full border border-neutral-300 px-3 font-mono text-sm"
            />
          </label>
        </div>

        <label className="block">
          <span className="mb-1 block font-mono text-[10px] font-bold tracking-[0.12em] text-neutral-500 uppercase">
            Product Image URLs (One per line)
          </span>
          <textarea
            rows={2}
            value={imagesText}
            onChange={(e) => setImagesText(e.target.value)}
            placeholder="https://..."
            className="w-full border border-neutral-300 p-3 font-mono text-xs"
          />
        </label>
      </div>

      {/* Flexible Option & Variant Matrix Generator */}
      <div className="space-y-4 border border-neutral-200 bg-white p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="font-mono text-xs font-bold tracking-[0.14em] uppercase">
            Flexible Variant Matrix &amp; Code-128 Barcodes
          </h2>

          <div className="inline-flex border border-neutral-300 bg-neutral-50 p-0.5">
            <button
              type="button"
              onClick={switchToSimple}
              className={`px-3 py-1 font-mono text-[10px] font-bold uppercase ${
                mode === "simple"
                  ? "bg-[#0A0A0A] text-white"
                  : "text-neutral-600"
              }`}
            >
              Simple Product
            </button>
            <button
              type="button"
              onClick={() => setMode("multi")}
              className={`px-3 py-1 font-mono text-[10px] font-bold uppercase ${
                mode === "multi"
                  ? "bg-[#0A0A0A] text-white"
                  : "text-neutral-600"
              }`}
            >
              Multi-Variant
            </button>
          </div>
        </div>

        {mode === "multi" && (
          <div className="space-y-3 border border-neutral-200 bg-neutral-50 p-4">
            {/* 1-Click Presets */}
            <div>
              <p className="mb-2 font-mono text-[10px] font-bold tracking-[0.12em] text-neutral-500 uppercase">
                1-Click Option Presets
              </p>
              <div className="flex flex-wrap gap-1.5">
                {OPTION_PRESETS.map((preset) => (
                  <button
                    key={preset.label}
                    type="button"
                    onClick={() => applyPreset(preset)}
                    className="border border-neutral-300 bg-white px-2.5 py-1 font-mono text-[10px] font-semibold text-[#0A0A0A] hover:border-[#E11D2E] hover:text-[#E11D2E]"
                  >
                    {preset.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <input
                  type="text"
                  value={option1Name}
                  onChange={(e) => setOption1Name(e.target.value)}
                  placeholder="Option 1 Name (e.g. Color, Design)"
                  className="h-9 w-full border border-neutral-300 bg-white px-2.5 font-mono text-xs font-bold"
                />
                <input
                  type="text"
                  value={opt1ValuesInput}
                  onChange={(e) => setOpt1ValuesInput(e.target.value)}
                  placeholder="Values comma-separated (e.g. Black, White)"
                  className="h-9 w-full border border-neutral-300 bg-white px-2.5 text-xs"
                />
              </div>

              <div className="space-y-1.5">
                <input
                  type="text"
                  value={option2Name}
                  onChange={(e) => setOption2Name(e.target.value)}
                  placeholder="Option 2 Name (e.g. Size, EU Size, Waist, Pack)"
                  className="h-9 w-full border border-neutral-300 bg-white px-2.5 font-mono text-xs font-bold"
                />
                <input
                  type="text"
                  value={opt2ValuesInput}
                  onChange={(e) => setOpt2ValuesInput(e.target.value)}
                  placeholder="Values comma-separated (e.g. S, M, L, XL)"
                  className="h-9 w-full border border-neutral-300 bg-white px-2.5 text-xs"
                />
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={generateMatrix}
                className="inline-flex items-center gap-1.5 bg-[#E11D2E] px-4 py-2 font-mono text-[11px] font-bold tracking-[0.1em] text-white uppercase hover:bg-[#0A0A0A]"
              >
                <Sparkles className="h-3.5 w-3.5" strokeWidth={2} />
                <span>Generate Matrix</span>
              </button>
              <button
                type="button"
                onClick={addManualVariant}
                className="inline-flex items-center gap-1 border border-neutral-300 bg-white px-3 py-2 font-mono text-[11px] font-bold uppercase hover:border-[#0A0A0A]"
              >
                <Plus className="h-3.5 w-3.5" strokeWidth={2} />
                <span>Add Row</span>
              </button>
            </div>
          </div>
        )}

        {/* Variant Rows */}
        <div className="space-y-2">
          {variants.map((v, idx) => (
            <div
              key={idx}
              className="grid grid-cols-2 gap-2 border border-neutral-200 bg-neutral-50 p-3 md:grid-cols-8"
            >
              <input
                type="text"
                placeholder={option1Name || "Option 1"}
                value={v.option1Value}
                onChange={(e) =>
                  updateVariant(idx, { option1Value: e.target.value })
                }
                className="h-9 border border-neutral-300 bg-white px-2 text-xs"
              />
              <input
                type="text"
                placeholder={option2Name || "Option 2"}
                value={v.option2Value}
                onChange={(e) =>
                  updateVariant(idx, { option2Value: e.target.value })
                }
                className="h-9 border border-neutral-300 bg-white px-2 font-mono text-xs"
              />
              <input
                type="text"
                required
                placeholder="SKU"
                value={v.sku}
                onChange={(e) => updateVariant(idx, { sku: e.target.value })}
                className="h-9 border border-neutral-300 bg-white px-2 font-mono text-[11px]"
              />
              <input
                type="text"
                required
                placeholder="Barcode"
                value={v.barcode}
                onChange={(e) =>
                  updateVariant(idx, { barcode: e.target.value })
                }
                className="h-9 border border-neutral-300 bg-white px-2 font-mono text-[11px]"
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
                className="h-9 border border-neutral-300 bg-white px-2 font-mono text-xs"
              />
              <input
                type="text"
                placeholder="#Hex"
                value={v.colorHex}
                onChange={(e) =>
                  updateVariant(idx, { colorHex: e.target.value })
                }
                className="h-9 border border-neutral-300 bg-white px-2 font-mono text-[11px]"
              />
              <input
                type="number"
                min={1}
                placeholder="Price Override"
                value={v.regularPrice}
                onChange={(e) =>
                  updateVariant(idx, { regularPrice: e.target.value })
                }
                className="h-9 border border-neutral-300 bg-white px-2 font-mono text-[11px]"
              />
              <div className="flex items-center justify-end">
                <button
                  type="button"
                  disabled={variants.length <= 1}
                  onClick={() =>
                    setVariants((prev) => prev.filter((_, i) => i !== idx))
                  }
                  className="flex h-9 w-9 items-center justify-center border border-neutral-300 bg-white text-neutral-500 hover:border-[#E11D2E] hover:text-[#E11D2E] disabled:opacity-40"
                  aria-label="Remove variant"
                >
                  <Trash2 className="h-4 w-4" strokeWidth={1.8} />
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Toggles & Submit */}
      <div className="flex flex-wrap items-center justify-between gap-4 border border-neutral-200 bg-white p-5">
        <div className="flex flex-wrap items-center gap-5 font-sans text-xs font-semibold">
          <label className="flex items-center gap-2">
            <input
              type="checkbox"
              checked={isActive}
              onChange={(e) => setIsActive(e.target.checked)}
              className="h-4 w-4 accent-[#E11D2E]"
            />
            <span>Active</span>
          </label>
          <label className="flex items-center gap-2">
            <input
              type="checkbox"
              checked={isNew}
              onChange={(e) => setIsNew(e.target.checked)}
              className="h-4 w-4 accent-[#E11D2E]"
            />
            <span>New Arrival</span>
          </label>
          <label className="flex items-center gap-2">
            <input
              type="checkbox"
              checked={isFeatured}
              onChange={(e) => setIsFeatured(e.target.checked)}
              className="h-4 w-4 accent-[#E11D2E]"
            />
            <span>Featured</span>
          </label>
        </div>

        <button
          type="submit"
          disabled={saving}
          className="h-11 bg-[#0A0A0A] px-6 font-mono text-xs font-bold tracking-[0.14em] text-white uppercase transition-colors hover:bg-[#E11D2E] disabled:opacity-50"
        >
          {saving ? "Saving..." : isEdit ? "Update Product" : "Create Product"}
        </button>
      </div>
    </form>
  );
}
