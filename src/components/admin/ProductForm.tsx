"use client";

import { useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  Barcode,
  Check,
  ChevronDown,
  Copy,
  ImagePlus,
  Loader2,
  Minus,
  Plus,
  Star,
  Trash2,
  Upload,
  X,
} from "lucide-react";
import { useAdminLang } from "@/src/components/admin/AdminLangProvider";
import { isHiddenColorName } from "@/src/lib/catalog";

export interface CategoryOption {
  id: string;
  name: string;
}

export type AdminOption = CategoryOption;

export interface CollectionOption {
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

export interface ProductInitialData {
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
  colorImages?: Record<string, string[]>;
  option1Name: string;
  option2Name: string;
  isNew: boolean;
  isFeatured: boolean;
  isActive: boolean;
  variants: VariantRow[];
}

interface ColorPreset {
  name: string;
  hex: string;
  swatchStyle?: string;
  isNoColor?: boolean;
}

const STANDARD_NO_COLOR = "Standard / No Color";

const COLOR_PRESETS: readonly ColorPreset[] = [
  { name: STANDARD_NO_COLOR, hex: "#E5E7EB", isNoColor: true },
  {
    name: "Multi / Pattern",
    hex: "#262626",
    swatchStyle:
      "repeating-linear-gradient(135deg, #111111 0px, #111111 3px, #FFFFFF 3px, #FFFFFF 6px)",
  },
  { name: "Black", hex: "#111111" },
  { name: "White", hex: "#FFFFFF" },
  { name: "Core Black", hex: "#1A1A1A" },
  { name: "Cloud White", hex: "#F5F5F5" },
  { name: "Grey", hex: "#9CA3AF" },
  { name: "Charcoal", hex: "#374151" },
  { name: "Cream", hex: "#F5F0E6" },
  { name: "Beige", hex: "#D6C7B2" },
  { name: "Brown", hex: "#6B4423" },
  { name: "Olive", hex: "#556B2F" },
  { name: "Navy", hex: "#1E293B" },
  { name: "Blue", hex: "#2563EB" },
  { name: "Red", hex: "#E11D2E" },
  { name: "Burgundy", hex: "#7F1D1D" },
  { name: "Green", hex: "#15803D" },
];

interface SizeEntry {
  id?: string;
  size: string;
  stock: number;
  specialPrice: string;
  salePrice: string;
  costPrice: string;
  sku: string;
  barcode: string;
  lowStockThreshold: number;
  batchCode: string;
  isActive: boolean;
}

interface ColorBlock {
  uid: string;
  name: string;
  hex: string;
  images: string[];
  sizes: SizeEntry[];
}

function slugify(str: string): string {
  return str
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
}

function makeSkuPart(str: string, fallback: string, len = 4): string {
  const clean = str.toUpperCase().replace(/[^A-Z0-9]/g, "");
  return (clean.slice(0, len) || fallback).toUpperCase();
}

function makeShortBarcode(seedIndex: number): string {
  const yr = String(new Date().getFullYear()).slice(-2);
  const rand = String(Math.floor(100000 + Math.random() * 899999));
  const seq = String((seedIndex + 1) % 100).padStart(2, "0");
  return `${yr}${rand}${seq}`;
}

function getColorHex(name: string): string {
  const found = COLOR_PRESETS.find(
    (p) => p.name.toLowerCase() === name.trim().toLowerCase()
  );
  return found?.hex ?? "#111111";
}

function getSwatchBackground(name: string, hex: string): string {
  const lower = name.trim().toLowerCase();
  if (lower.includes("multi") || lower.includes("zebra")) {
    return "repeating-linear-gradient(135deg, #111111 0px, #111111 3px, #FFFFFF 3px, #FFFFFF 6px)";
  }
  const found = COLOR_PRESETS.find((p) => p.name.toLowerCase() === lower);
  return found?.swatchStyle ?? (hex || "#111111");
}

function getCategorySizePreset(categoryName: string): {
  label: string;
  sizes: string[];
} {
  const lower = categoryName.toLowerCase();
  if (
    lower.includes("sneaker") ||
    lower.includes("shoe") ||
    lower.includes("footwear") ||
    lower.includes("boot") ||
    lower.includes("slide") ||
    lower.includes("loafer")
  ) {
    return {
      label: "Sneaker / Shoe sizes",
      sizes: ["EU 39", "EU 40", "EU 41", "EU 42", "EU 43", "EU 44", "EU 45", "EU 46"],
    };
  }
  if (
    lower.includes("cap") ||
    lower.includes("accessor") ||
    lower.includes("bag") ||
    lower.includes("sunglass") ||
    lower.includes("belt") ||
    lower.includes("sock") ||
    lower.includes("hat")
  ) {
    return {
      label: "Accessory size",
      sizes: ["One Size"],
    };
  }
  return {
    label: "Clothing sizes",
    sizes: ["S", "M", "L", "XL", "XXL"],
  };
}

/**
 * Compresses an uploaded image client-side to a crisp JPEG data URL (max 900px)
 * so uploads NEVER fail on Vercel serverless even when Cloudinary isn't configured.
 */
async function compressImageToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error("Could not read selected file"));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error("Unsupported image format"));
      img.onload = () => {
        const MAX_DIM = 900;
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
          reject(new Error("Canvas not available"));
          return;
        }
        ctx.fillStyle = "#FFFFFF";
        ctx.fillRect(0, 0, width, height);
        ctx.drawImage(img, 0, 0, width, height);
        resolve(canvas.toDataURL("image/jpeg", 0.82));
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}

function buildInitialColorBlocks(
  initial: ProductInitialData | undefined,
  defaultSizes: string[]
): ColorBlock[] {
  if (!initial || initial.variants.length === 0) {
    return [
      {
        uid: "color-0",
        name: STANDARD_NO_COLOR,
        hex: "#E5E7EB",
        images: [],
        sizes: defaultSizes.slice(0, 4).map((sz, idx) => ({
          size: sz,
          stock: idx === 0 ? 1 : 0,
          specialPrice: "",
          salePrice: "",
          costPrice: "",
          sku: "",
          barcode: "",
          lowStockThreshold: 3,
          batchCode: "",
          isActive: true,
        })),
      },
    ];
  }

  const groupMap = new Map<
    string,
    { hex: string; variantImages: string[]; sizes: SizeEntry[] }
  >();

  for (const v of initial.variants) {
    const colorName = v.option1Value.trim() || "Black";
    const key = colorName.toLowerCase();
    const existing = groupMap.get(key);
    const sizeEntry: SizeEntry = {
      id: v.id,
      size: v.option2Value.trim() || "One Size",
      stock: v.stock,
      specialPrice: v.regularPrice,
      salePrice: v.salePrice,
      costPrice: v.costPrice,
      sku: v.sku,
      barcode: v.barcode,
      lowStockThreshold: v.lowStockThreshold,
      batchCode: v.batchCode,
      isActive: v.isActive,
    };

    if (existing) {
      existing.sizes.push(sizeEntry);
      if (v.variantImage && !existing.variantImages.includes(v.variantImage)) {
        existing.variantImages.push(v.variantImage);
      }
    } else {
      groupMap.set(key, {
        hex: v.colorHex || getColorHex(colorName),
        variantImages: v.variantImage ? [v.variantImage] : [],
        sizes: [sizeEntry],
      });
    }
  }

  const colorImagesMap = initial.colorImages ?? {};
  const entries = Array.from(groupMap.entries());

  return entries.map(([lowerKey, data], idx) => {
    // Preserve exact original casing from first matching variant
    const originalName =
      initial.variants
        .find((v) => (v.option1Value.trim() || "Black").toLowerCase() === lowerKey)
        ?.option1Value.trim() || "Black";

    // Resolve per-color images: explicit colorImages[name] -> variantImages -> legacy product.images on first color
    const explicitKey = Object.keys(colorImagesMap).find(
      (k) => k.trim().toLowerCase() === lowerKey
    );
    const explicitImgs = explicitKey ? colorImagesMap[explicitKey] ?? [] : [];
    const resolvedImages =
      explicitImgs.length > 0
        ? explicitImgs
        : data.variantImages.length > 0
          ? data.variantImages
          : idx === 0
            ? initial.images
            : [];

    return {
      uid: `color-${idx}`,
      name: originalName,
      hex: data.hex,
      images: resolvedImages,
      sizes: data.sizes,
    };
  });
}

export function ProductForm({
  categories,
  collections,
  initial,
}: {
  categories: CategoryOption[];
  collections: CollectionOption[];
  initial?: ProductInitialData;
}) {
  const router = useRouter();
  const { t } = useAdminLang();
  const isEdit = Boolean(initial?.id);
  const [savedProductId, setSavedProductId] = useState<string | null>(null);
  const [bulkStockInputs, setBulkStockInputs] = useState<Record<string, string>>(
    {}
  );

  const [name, setName] = useState(initial?.name ?? "");
  const [slug, setSlug] = useState(initial?.slug ?? "");
  const [slugTouched, setSlugTouched] = useState(isEdit);
  const [description, setDescription] = useState(initial?.description ?? "");
  const [brand, setBrand] = useState(initial?.brand ?? "DREEVV");
  const [gender, setGender] = useState<"MEN" | "WOMEN" | "UNISEX">(
    initial?.gender ?? "UNISEX"
  );
  const [categoryId, setCategoryId] = useState(initial?.categoryId ?? "");
  const [collectionId, setCollectionId] = useState(initial?.collectionId ?? "");
  const [batchCode, setBatchCode] = useState(initial?.batchCode ?? "");
  const [costPrice, setCostPrice] = useState(
    initial?.costPrice ? String(initial.costPrice) : ""
  );
  const [regularPrice, setRegularPrice] = useState(
    initial?.regularPrice ? String(initial.regularPrice) : ""
  );
  const [salePrice, setSalePrice] = useState(
    initial?.salePrice ? String(initial.salePrice) : ""
  );
  const [isNew, setIsNew] = useState(initial?.isNew ?? true);
  const [isFeatured, setIsFeatured] = useState(initial?.isFeatured ?? false);
  const [isActive, setIsActive] = useState(initial?.isActive ?? true);

  const activeCategoryName = useMemo(
    () => categories.find((c) => c.id === categoryId)?.name ?? "",
    [categories, categoryId]
  );
  const categoryPreset = useMemo(
    () => getCategorySizePreset(activeCategoryName),
    [activeCategoryName]
  );

  const [colorBlocks, setColorBlocks] = useState<ColorBlock[]>(() =>
    buildInitialColorBlocks(initial, categoryPreset.sizes)
  );

  // Add Color dropdown & inline block color-switcher state
  const [colorDropdownOpen, setColorDropdownOpen] = useState(false);
  const [editingColorBlockUid, setEditingColorBlockUid] = useState<string | null>(
    null
  );
  const [customColorMode, setCustomColorMode] = useState(false);
  const [customColorName, setCustomColorName] = useState("");
  const [customColorHex, setCustomColorHex] = useState("#111111");

  // Per-color upload & input state
  const [uploadingBlockUid, setUploadingBlockUid] = useState<string | null>(null);
  const [dragOverBlockUid, setDragOverBlockUid] = useState<string | null>(null);
  const [urlInputs, setUrlInputs] = useState<Record<string, string>>({});
  const [customSizeInputs, setCustomSizeInputs] = useState<Record<string, string>>({});

  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const nextUidRef = useRef(colorBlocks.length + 1);

  const existingColorNamesLower = useMemo(
    () => new Set(colorBlocks.map((b) => b.name.trim().toLowerCase())),
    [colorBlocks]
  );

  const totalVariantsCount = useMemo(
    () => colorBlocks.reduce((sum, b) => sum + b.sizes.length, 0),
    [colorBlocks]
  );

  const totalStock = useMemo(
    () =>
      colorBlocks.reduce(
        (sum, b) => sum + b.sizes.reduce((s, sz) => s + (Number(sz.stock) || 0), 0),
        0
      ),
    [colorBlocks]
  );

  const handleCategoryChange = (nextCatId: string) => {
    setCategoryId(nextCatId);
    if (!isEdit && nextCatId) {
      const catName =
        categories.find((c) => c.id === nextCatId)?.name ?? "";
      const nextPreset = getCategorySizePreset(catName);
      setColorBlocks((prev) => {
        // Only auto-swap preset sizes if user hasn't added custom stock/colors yet
        const untouched =
          prev.length === 1 &&
          prev[0].sizes.every((s) => s.stock <= 1 && !s.id);
        if (!untouched) return prev;
        return [
          {
            ...prev[0],
            sizes: nextPreset.sizes.slice(0, 5).map((sz, idx) => ({
              size: sz,
              stock: idx === 0 ? 1 : 0,
              specialPrice: "",
              salePrice: "",
              costPrice: "",
              sku: "",
              barcode: "",
              lowStockThreshold: 3,
              batchCode: "",
              isActive: true,
            })),
          },
        ];
      });
    }
  };

  const handleNameChange = (val: string) => {
    setName(val);
    if (!slugTouched) {
      setSlug(slugify(val));
    }
  };

  const handleAddColorBlock = (colorName: string, hex: string) => {
    const cleanName = colorName.trim();
    if (!cleanName) return;
    if (existingColorNamesLower.has(cleanName.toLowerCase())) {
      setError(`Color "${cleanName}" is already added.`);
      return;
    }

    const uid = `color-${nextUidRef.current++}`;
    const presetSizes = categoryPreset.sizes;
    const initialSizes: SizeEntry[] = presetSizes.slice(0, 5).map((sz) => ({
      size: sz,
      stock: 0,
      specialPrice: "",
      salePrice: "",
      costPrice: "",
      sku: "",
      barcode: "",
      lowStockThreshold: 3,
      batchCode: "",
      isActive: true,
    }));

    setColorBlocks((prev) => [
      ...prev,
      {
        uid,
        name: cleanName,
        hex,
        images: [],
        sizes: initialSizes,
      },
    ]);
    setColorDropdownOpen(false);
    setCustomColorMode(false);
    setCustomColorName("");
    setError(null);
  };

  const handleRemoveColorBlock = (uid: string) => {
    if (colorBlocks.length <= 1) {
      setError("A product needs at least 1 color block.");
      return;
    }
    setColorBlocks((prev) => prev.filter((b) => b.uid !== uid));
  };

  const handleRenameColorBlock = (
    uid: string,
    nextName: string,
    nextHex: string
  ) => {
    const cleanName = nextName.trim();
    if (!cleanName) return;
    const duplicate = colorBlocks.some(
      (b) => b.uid !== uid && b.name.toLowerCase() === cleanName.toLowerCase()
    );
    if (duplicate) {
      setError(`Color "${cleanName}" is already added.`);
      return;
    }
    setColorBlocks((prev) =>
      prev.map((b) =>
        b.uid === uid ? { ...b, name: cleanName, hex: nextHex } : b
      )
    );
    setEditingColorBlockUid(null);
    setError(null);
  };

  const handleCopySizesFromPrevious = (targetUid: string, prevBlock: ColorBlock) => {
    setColorBlocks((prev) =>
      prev.map((block) => {
        if (block.uid !== targetUid) return block;
        const copiedSizes: SizeEntry[] = prevBlock.sizes.map((s) => ({
          size: s.size,
          stock: s.stock,
          specialPrice: s.specialPrice,
          salePrice: s.salePrice,
          costPrice: s.costPrice,
          sku: "",
          barcode: "",
          lowStockThreshold: s.lowStockThreshold,
          batchCode: s.batchCode,
          isActive: true,
        }));
        return { ...block, sizes: copiedSizes };
      })
    );
  };

  const handleTogglePresetSize = (blockUid: string, sizeLabel: string) => {
    setColorBlocks((prev) =>
      prev.map((block) => {
        if (block.uid !== blockUid) return block;
        const exists = block.sizes.some(
          (s) => s.size.toLowerCase() === sizeLabel.toLowerCase()
        );
        if (exists) {
          if (block.sizes.length <= 1) return block;
          return {
            ...block,
            sizes: block.sizes.filter(
              (s) => s.size.toLowerCase() !== sizeLabel.toLowerCase()
            ),
          };
        }
        return {
          ...block,
          sizes: [
            ...block.sizes,
            {
              size: sizeLabel,
              stock: 1,
              specialPrice: "",
              salePrice: "",
              costPrice: "",
              sku: "",
              barcode: "",
              lowStockThreshold: 3,
              batchCode: "",
              isActive: true,
            },
          ],
        };
      })
    );
  };

  const handleAddCustomSize = (blockUid: string) => {
    const raw = (customSizeInputs[blockUid] ?? "").trim();
    if (!raw) return;

    setColorBlocks((prev) =>
      prev.map((block) => {
        if (block.uid !== blockUid) return block;
        if (block.sizes.some((s) => s.size.toLowerCase() === raw.toLowerCase())) {
          return block;
        }
        return {
          ...block,
          sizes: [
            ...block.sizes,
            {
              size: raw,
              stock: 1,
              specialPrice: "",
              salePrice: "",
              costPrice: "",
              sku: "",
              barcode: "",
              lowStockThreshold: 3,
              batchCode: "",
              isActive: true,
            },
          ],
        };
      })
    );
    setCustomSizeInputs((prev) => ({ ...prev, [blockUid]: "" }));
  };

  const handleUpdateSizeEntry = (
    blockUid: string,
    sizeIdx: number,
    patch: Partial<SizeEntry>
  ) => {
    setColorBlocks((prev) =>
      prev.map((block) =>
        block.uid === blockUid
          ? {
              ...block,
              sizes: block.sizes.map((sz, i) =>
                i === sizeIdx ? { ...sz, ...patch } : sz
              ),
            }
          : block
      )
    );
  };

  const handleApplySameStock = (blockUid: string) => {
    const qty = Math.max(0, Number(bulkStockInputs[blockUid]) || 0);
    setColorBlocks((prev) =>
      prev.map((block) =>
        block.uid === blockUid
          ? { ...block, sizes: block.sizes.map((s) => ({ ...s, stock: qty })) }
          : block
      )
    );
  };

  const handleRemoveSizeEntry = (blockUid: string, sizeIdx: number) => {
    setColorBlocks((prev) =>
      prev.map((block) => {
        if (block.uid !== blockUid || block.sizes.length <= 1) return block;
        return {
          ...block,
          sizes: block.sizes.filter((_, i) => i !== sizeIdx),
        };
      })
    );
  };

  const handleUploadFilesToColor = async (
    blockUid: string,
    files: FileList | File[]
  ) => {
    const fileArr = Array.from(files).filter((f) => f.type.startsWith("image/"));
    if (fileArr.length === 0) return;

    setUploadingBlockUid(blockUid);
    setError(null);

    const cloudName = process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME;
    const uploadPreset = process.env.NEXT_PUBLIC_CLOUDINARY_UPLOAD_PRESET;
    const uploaded: string[] = [];

    try {
      for (const file of fileArr) {
        if (cloudName && uploadPreset) {
          const formData = new FormData();
          formData.append("file", file);
          formData.append("upload_preset", uploadPreset);
          const res = await fetch(
            `https://api.cloudinary.com/v1_1/${cloudName}/image/upload`,
            { method: "POST", body: formData }
          );
          const data = (await res.json()) as {
            secure_url?: string;
            error?: { message?: string };
          };
          if (!res.ok || !data.secure_url) {
            throw new Error(data.error?.message || "Cloudinary upload failed");
          }
          uploaded.push(data.secure_url);
        } else {
          const dataUrl = await compressImageToDataUrl(file);
          uploaded.push(dataUrl);
        }
      }

      if (uploaded.length > 0) {
        setColorBlocks((prev) =>
          prev.map((block) =>
            block.uid === blockUid
              ? { ...block, images: [...block.images, ...uploaded] }
              : block
          )
        );
      }
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Could not upload photos."
      );
    } finally {
      setUploadingBlockUid(null);
    }
  };

  const handleAddImageUrlToColor = (blockUid: string) => {
    const url = (urlInputs[blockUid] ?? "").trim();
    if (!url) return;
    setColorBlocks((prev) =>
      prev.map((block) =>
        block.uid === blockUid
          ? {
              ...block,
              images: block.images.includes(url)
                ? block.images
                : [...block.images, url],
            }
          : block
      )
    );
    setUrlInputs((prev) => ({ ...prev, [blockUid]: "" }));
  };

  const handleSetCoverImage = (blockUid: string, imgIdx: number) => {
    if (imgIdx === 0) return;
    setColorBlocks((prev) =>
      prev.map((block) => {
        if (block.uid !== blockUid) return block;
        const next = [...block.images];
        const [picked] = next.splice(imgIdx, 1);
        next.unshift(picked);
        return { ...block, images: next };
      })
    );
  };

  const handleRemoveImage = (blockUid: string, imgIdx: number) => {
    setColorBlocks((prev) =>
      prev.map((block) =>
        block.uid === blockUid
          ? { ...block, images: block.images.filter((_, i) => i !== imgIdx) }
          : block
      )
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccessMsg(null);

    if (!name.trim()) {
      setError("Please enter a product name.");
      return;
    }
    if (!regularPrice || Number(regularPrice) <= 0) {
      setError("Please enter a valid selling price (৳).");
      return;
    }
    if (!categoryId) {
      setError("Please choose a category.");
      return;
    }

    const basePrefix = makeSkuPart(slug || name, "PRD", 4);
    const compiledColorImages: Record<string, string[]> = {};
    const coverImages: string[] = [];
    const compiledVariants: {
      id?: string;
      option1Value: string;
      option2Value: string;
      colorHex: string;
      variantImage: string | null;
      sku: string;
      barcode: string;
      costPrice: number | null;
      regularPrice: number | null;
      salePrice: number | null;
      stock: number;
      lowStockThreshold: number;
      batchCode: string | null;
      isActive: boolean;
    }[] = [];

    let varIdx = 0;
    for (const block of colorBlocks) {
      const colorName = block.name.trim() || "Black";
      const colorImgs = block.images.filter(Boolean);
      if (colorImgs.length > 0) {
        compiledColorImages[colorName] = colorImgs;
        if (!coverImages.includes(colorImgs[0])) {
          coverImages.push(colorImgs[0]);
        }
      }

      const cPart = makeSkuPart(colorName, "CLR", 3);
      for (const sz of block.sizes) {
        const sizeName = sz.size.trim() || "One Size";
        const sPart = makeSkuPart(sizeName, "SZ", 4);
        const sku =
          sz.sku.trim() || `DRV-${basePrefix}-${cPart}-${sPart}`;
        const barcode =
          sz.barcode.trim() || makeShortBarcode(varIdx);

        compiledVariants.push({
          id: sz.id,
          option1Value: colorName,
          option2Value: sizeName,
          colorHex: block.hex || getColorHex(colorName),
          variantImage: colorImgs[0] ?? null,
          sku,
          barcode,
          costPrice: sz.costPrice ? Number(sz.costPrice) : null,
          regularPrice: sz.specialPrice ? Number(sz.specialPrice) : null,
          salePrice: sz.salePrice ? Number(sz.salePrice) : null,
          stock: Math.max(0, Number(sz.stock) || 0),
          lowStockThreshold: sz.lowStockThreshold ?? 3,
          batchCode: sz.batchCode.trim() || null,
          isActive: sz.isActive,
        });
        varIdx++;
      }
    }

    if (compiledVariants.length === 0) {
      setError("Please add at least 1 color and size.");
      return;
    }

    // Merge all unique photos (covers first, then remaining angles) into product.images for cards/catalog
    const allUniqueImages = Array.from(
      new Set([
        ...coverImages,
        ...Object.values(compiledColorImages).flat(),
      ])
    );

    const payload = {
      name: name.trim(),
      slug: (slug.trim() || slugify(name)).toLowerCase(),
      description: description.trim() || null,
      brand: brand.trim() || "DREEVV",
      gender,
      categoryId,
      collectionId: collectionId || null,
      batchCode: batchCode.trim() || null,
      costPrice: Number(costPrice) || 0,
      regularPrice: Number(regularPrice),
      salePrice: salePrice ? Number(salePrice) : null,
      images: allUniqueImages,
      colorImages:
        Object.keys(compiledColorImages).length > 0 ? compiledColorImages : null,
      option1Name: "Color",
      option2Name: "Size",
      isNew,
      isFeatured,
      isActive,
      variants: compiledVariants,
    };

    setSaving(true);
    try {
      const endpoint = isEdit
        ? `/api/admin/products/${initial?.id}`
        : "/api/admin/products";
      const res = await fetch(endpoint, {
        method: isEdit ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = (await res.json()) as {
        error?: string;
        product?: { id: string };
      };

      if (!res.ok) {
        setError(data.error || "Could not save product.");
        return;
      }

      const createdId = data.product?.id ?? initial?.id ?? null;
      setSuccessMsg(
        isEdit ? "Product updated successfully." : "Product created successfully."
      );
      if (createdId) {
        setSavedProductId(createdId);
      } else {
        router.push("/admin/products");
        router.refresh();
      }
    } catch {
      setError("Network error while saving product.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-5 pb-12 font-sans">
      {/* Post-Save Quick Flow Banner (1-Click Print Labels / Add Another / Products List) */}
      {savedProductId && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-emerald-200 bg-emerald-50 px-5 py-4">
          <div>
            <p className="text-[14px] font-semibold text-emerald-900">
              {t("pfSavedTitle")}
            </p>
            <p className="text-[12px] text-emerald-700">{t("pfSavedSub")}</p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Link
              href={`/admin/barcodes?productId=${savedProductId}`}
              className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-[#E11D2E] px-4 text-[13px] font-medium text-white hover:bg-[#C81626]"
            >
              <Barcode className="h-4 w-4" />
              <span>{t("pfPrintLabelsNow")}</span>
            </Link>
            <Link
              href="/admin/products"
              className="inline-flex h-9 items-center rounded-xl border border-emerald-300 bg-white px-3.5 text-[13px] font-medium text-emerald-900 hover:bg-emerald-100/50"
            >
              {t("pfBackToList")}
            </Link>
            <button
              type="button"
              onClick={() => {
                setSavedProductId(null);
                setSuccessMsg(null);
                if (!isEdit) {
                  setName("");
                  setSlug("");
                  setSlugTouched(false);
                  setDescription("");
                  setCategoryId("");
                  setRegularPrice("");
                  setSalePrice("");
                  setCostPrice("");
                  setColorBlocks(
                    buildInitialColorBlocks(undefined, categoryPreset.sizes)
                  );
                }
              }}
              className="inline-flex h-9 items-center rounded-xl border border-[#ECEEF2] bg-white px-3.5 text-[13px] font-medium text-[#111111] hover:border-[#111111]"
            >
              {t("pfAddAnother")}
            </button>
          </div>
        </div>
      )}

      {/* Sticky Top Action Bar */}
      <div className="sticky top-0 z-20 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#ECEEF2] bg-white/95 px-4 py-3 shadow-xs backdrop-blur-xs">
        <div className="flex items-center gap-3">
          <Link
            href="/admin/products"
            className="flex h-9 w-9 items-center justify-center rounded-xl border border-[#ECEEF2] bg-[#F6F7F9] text-[#111111] transition-colors hover:border-[#111111] hover:bg-white"
            aria-label="Back to products"
          >
            <ArrowLeft className="h-4 w-4" />
          </Link>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-[16px] font-semibold tracking-[-0.015em] text-[#111111]">
                {isEdit ? name || t("titleEditProduct") : t("pfAddTitle")}
              </h2>
              <span
                className={`rounded-full px-2.5 py-0.5 text-[11px] font-medium ${
                  isActive
                    ? "bg-emerald-50 text-emerald-700"
                    : "bg-[#F6F7F9] text-[#6B7280]"
                }`}
              >
                {isActive ? t("ptActive") : t("ptDraft")}
              </span>
            </div>
            <p className="text-[12px] text-[#6B7280]">
              {colorBlocks.length} {colorBlocks.length === 1 ? "color" : "colors"} ·{" "}
              {totalVariantsCount}{" "}
              {totalVariantsCount === 1 ? "size" : "sizes"} ·{" "}
              <span className="font-medium text-[#111111] tabular-nums">
                {totalStock} pcs
              </span>
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {(isEdit && initial?.id) || savedProductId ? (
            <Link
              href={`/admin/barcodes?productId=${savedProductId ?? initial?.id}`}
              className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-[#ECEEF2] bg-[#F6F7F9] px-3.5 text-[13px] font-medium text-[#111111] transition-colors hover:border-[#111111] hover:bg-white"
            >
              <Barcode className="h-4 w-4 text-[#E11D2E]" />
              <span>{t("pfPrintLabels")}</span>
            </Link>
          ) : null}
          <Link
            href="/admin/products"
            className="inline-flex h-9 items-center rounded-xl border border-[#ECEEF2] bg-white px-3.5 text-[13px] font-medium text-[#6B7280] transition-colors hover:border-[#111111] hover:text-[#111111]"
          >
            {t("pfCancel")}
          </Link>
          <button
            type="submit"
            disabled={saving}
            className="inline-flex h-9 items-center gap-2 rounded-xl bg-[#E11D2E] px-4 text-[13px] font-medium text-white transition-colors hover:bg-[#C81626] disabled:opacity-50"
          >
            {saving && <Loader2 className="h-4 w-4 animate-spin" />}
            <span>
              {saving
                ? t("pfSaving")
                : isEdit
                  ? t("pfSaveChanges")
                  : t("pfSave")}
            </span>
          </button>
        </div>
      </div>

      {error && (
        <div className="flex items-center justify-between rounded-xl border border-[#E11D2E]/30 bg-[#FFF1F2] px-4 py-3 text-[13px] font-medium text-[#C81626]">
          <span>{error}</span>
          <button type="button" onClick={() => setError(null)}>
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {successMsg && (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-[13px] font-medium text-emerald-800">
          {successMsg}
        </div>
      )}

      {/* 2-Column Main Layout */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        {/* LEFT COLUMN (8 cols) */}
        <div className="space-y-5 lg:col-span-8">
          {/* Card 1: Product Information */}
          <section className="rounded-2xl border border-[#ECEEF2] bg-white p-5">
            <h3 className="text-[14px] font-medium text-[#111111]">
              Product details
            </h3>
            <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-12">
              <div className="sm:col-span-8">
                <label className="mb-1.5 block text-[13px] font-medium text-[#111111]">
                  Product name <span className="text-[#E11D2E]">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => handleNameChange(e.target.value)}
                  placeholder="e.g. Yeezy Boost 350 V2"
                  className="h-10 w-full rounded-xl border border-[#ECEEF2] bg-[#F6F7F9] px-3.5 text-[13px] text-[#111111] transition-colors focus:border-[#111111] focus:bg-white focus:outline-none"
                />
              </div>

              <div className="sm:col-span-4">
                <label className="mb-1.5 block text-[13px] font-medium text-[#111111]">
                  Brand
                </label>
                <input
                  type="text"
                  value={brand}
                  onChange={(e) => setBrand(e.target.value)}
                  placeholder="e.g. Adidas, Nike, DREEVV"
                  className="h-10 w-full rounded-xl border border-[#ECEEF2] bg-[#F6F7F9] px-3.5 text-[13px] text-[#111111] transition-colors focus:border-[#111111] focus:bg-white focus:outline-none"
                />
              </div>

              <div className="sm:col-span-12">
                <label className="mb-1.5 block text-[13px] font-medium text-[#111111]">
                  Description{" "}
                  <span className="font-normal text-[#6B7280]">(Optional)</span>
                </label>
                <textarea
                  rows={3}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Short fit, material, or style notes for shoppers..."
                  className="w-full rounded-xl border border-[#ECEEF2] bg-[#F6F7F9] px-3.5 py-2.5 text-[13px] text-[#111111] transition-colors focus:border-[#111111] focus:bg-white focus:outline-none"
                />
              </div>
            </div>
          </section>

          {/* Card 2: Pricing */}
          <section className="rounded-2xl border border-[#ECEEF2] bg-white p-5">
            <h3 className="text-[14px] font-medium text-[#111111]">Pricing</h3>
            <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-3">
              <div>
                <label className="mb-1.5 block text-[13px] font-medium text-[#111111]">
                  Main price (৳) <span className="text-[#E11D2E]">*</span>
                </label>
                <input
                  type="number"
                  required
                  min={1}
                  value={regularPrice}
                  onChange={(e) => setRegularPrice(e.target.value)}
                  placeholder="4500"
                  className="h-10 w-full rounded-xl border border-[#ECEEF2] bg-[#F6F7F9] px-3.5 text-[13px] font-medium text-[#111111] tabular-nums focus:border-[#111111] focus:bg-white focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1.5 block text-[13px] font-medium text-[#111111]">
                  Sale price (৳){" "}
                  <span className="font-normal text-[#6B7280]">(Optional)</span>
                </label>
                <input
                  type="number"
                  min={1}
                  value={salePrice}
                  onChange={(e) => setSalePrice(e.target.value)}
                  placeholder="3890"
                  className="h-10 w-full rounded-xl border border-[#ECEEF2] bg-[#F6F7F9] px-3.5 text-[13px] font-medium text-[#111111] tabular-nums focus:border-[#111111] focus:bg-white focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1.5 block text-[13px] font-medium text-[#111111]">
                  Buying cost (৳){" "}
                  <span className="font-normal text-[#6B7280]">(Private)</span>
                </label>
                <input
                  type="number"
                  min={0}
                  value={costPrice}
                  onChange={(e) => setCostPrice(e.target.value)}
                  placeholder="2200"
                  className="h-10 w-full rounded-xl border border-[#ECEEF2] bg-[#F6F7F9] px-3.5 text-[13px] font-medium text-[#111111] tabular-nums focus:border-[#111111] focus:bg-white focus:outline-none"
                />
              </div>
            </div>
          </section>

          {/* Card 3: Color-Block Multi-Color Photos & Size Stock */}
          <section className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="text-[14px] font-medium text-[#111111]">
                  Colors, photos &amp; size stock
                </h3>
                <p className="text-[12px] text-[#6B7280]">
                  Each color has its own photos and its own available sizes.
                </p>
              </div>

              {/* Preset Color Dropdown */}
              <div className="relative">
                <button
                  type="button"
                  onClick={() => {
                    setColorDropdownOpen((o) => !o);
                    setCustomColorMode(false);
                  }}
                  className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-[#111111] px-3.5 text-[13px] font-medium text-white transition-colors hover:bg-[#E11D2E]"
                >
                  <Plus className="h-4 w-4" />
                  <span>Add color</span>
                  <ChevronDown className="h-3.5 w-3.5 opacity-80" />
                </button>

                {colorDropdownOpen && (
                  <div className="absolute right-0 z-30 mt-2 w-64 rounded-2xl border border-[#ECEEF2] bg-white p-2 shadow-xl">
                    {!customColorMode ? (
                      <>
                        <div className="max-h-64 space-y-0.5 overflow-y-auto pr-0.5">
                          {COLOR_PRESETS.map((preset) => {
                            const added = existingColorNamesLower.has(
                              preset.name.toLowerCase()
                            );
                            return (
                              <button
                                key={preset.name}
                                type="button"
                                disabled={added}
                                onClick={() =>
                                  handleAddColorBlock(preset.name, preset.hex)
                                }
                                className={`flex w-full items-center justify-between rounded-xl px-2.5 py-2 text-left text-[13px] transition-colors ${
                                  added
                                    ? "cursor-not-allowed text-[#9CA3AF]"
                                    : "text-[#111111] hover:bg-[#F6F7F9]"
                                }`}
                              >
                                <span className="flex items-center gap-2.5">
                                  {preset.isNoColor ? (
                                    <span className="flex h-4 w-4 shrink-0 items-center justify-center rounded-full border border-dashed border-[#9CA3AF] bg-[#F6F7F9] text-[10px] leading-none font-bold text-[#6B7280]">
                                      —
                                    </span>
                                  ) : (
                                    <span
                                      className="h-4 w-4 shrink-0 rounded-full border border-black/15"
                                      style={{
                                        background:
                                          preset.swatchStyle ?? preset.hex,
                                      }}
                                    />
                                  )}
                                  <span className="font-medium">
                                    {preset.name}
                                  </span>
                                </span>
                                {added && (
                                  <Check className="h-3.5 w-3.5 text-emerald-600" />
                                )}
                              </button>
                            );
                          })}
                        </div>
                        <div className="mt-1.5 border-t border-[#ECEEF2] pt-1.5">
                          <button
                            type="button"
                            onClick={() => setCustomColorMode(true)}
                            className="flex w-full items-center gap-2 rounded-xl px-2.5 py-2 text-[13px] font-medium text-[#E11D2E] transition-colors hover:bg-[#FFF1F2]"
                          >
                            <Plus className="h-4 w-4" />
                            <span>Custom color...</span>
                          </button>
                        </div>
                      </>
                    ) : (
                      <div className="space-y-2.5 p-1.5">
                        <div className="flex items-center justify-between">
                          <span className="text-[12px] font-medium text-[#111111]">
                            New custom color
                          </span>
                          <button
                            type="button"
                            onClick={() => setCustomColorMode(false)}
                            className="text-[12px] text-[#6B7280] hover:text-[#111111]"
                          >
                            Back
                          </button>
                        </div>
                        <div className="flex items-center gap-2">
                          <input
                            type="color"
                            value={customColorHex}
                            onChange={(e) => setCustomColorHex(e.target.value)}
                            className="h-9 w-10 shrink-0 cursor-pointer rounded-lg border border-[#ECEEF2] bg-white p-0.5"
                          />
                          <input
                            type="text"
                            autoFocus
                            value={customColorName}
                            onChange={(e) => setCustomColorName(e.target.value)}
                            onKeyDown={(e) => {
                              if (e.key === "Enter") {
                                e.preventDefault();
                                handleAddColorBlock(
                                  customColorName,
                                  customColorHex
                                );
                              }
                            }}
                            placeholder="e.g. Sand / Gum"
                            className="h-9 min-w-0 flex-1 rounded-xl border border-[#ECEEF2] bg-[#F6F7F9] px-3 text-[13px] text-[#111111] focus:border-[#111111] focus:bg-white focus:outline-none"
                          />
                        </div>
                        <button
                          type="button"
                          onClick={() =>
                            handleAddColorBlock(customColorName, customColorHex)
                          }
                          className="h-8 w-full rounded-xl bg-[#111111] text-[12px] font-medium text-white hover:bg-[#E11D2E]"
                        >
                          Add custom color
                        </button>
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>

            {/* Color Block Cards */}
            {colorBlocks.map((block, blockIdx) => {
              const blockStock = block.sizes.reduce(
                (sum, s) => sum + (Number(s.stock) || 0),
                0
              );
              const prevBlock = blockIdx > 0 ? colorBlocks[blockIdx - 1] : null;
              const isUploading = uploadingBlockUid === block.uid;
              const isDragOver = dragOverBlockUid === block.uid;

              const isNoColorBlock =
                block.name.trim().toLowerCase() ===
                  STANDARD_NO_COLOR.toLowerCase() ||
                block.name.trim().toLowerCase() === "no color" ||
                block.name.trim().toLowerCase() === "default" ||
                block.name.trim().toLowerCase() === "standard";
              const isHiddenStorefrontColor = isHiddenColorName(block.name);
              const isInlineColorOpen = editingColorBlockUid === block.uid;

              return (
                <div
                  key={block.uid}
                  className="rounded-2xl border border-[#ECEEF2] bg-white"
                >
                  {/* Color Block Header */}
                  <div className="flex flex-wrap items-center justify-between gap-2 rounded-t-2xl border-b border-[#ECEEF2] bg-[#F6F7F9]/70 px-4 py-3">
                    <div className="relative flex flex-wrap items-center gap-2.5">
                      <button
                        type="button"
                        onClick={() =>
                          setEditingColorBlockUid((curr) =>
                            curr === block.uid ? null : block.uid
                          )
                        }
                        aria-expanded={isInlineColorOpen}
                        title="Switch color without losing photos or sizes"
                        className="inline-flex items-center gap-2 rounded-xl border border-[#ECEEF2] bg-white px-2.5 py-1.5 text-[13.5px] font-medium text-[#111111] transition-colors hover:border-[#111111]"
                      >
                        {isNoColorBlock ? (
                          <span className="flex h-4 w-4 shrink-0 items-center justify-center rounded-full border border-dashed border-[#9CA3AF] bg-[#F6F7F9] text-[10px] leading-none font-bold text-[#6B7280]">
                            —
                          </span>
                        ) : (
                          <span
                            className="h-4 w-4 shrink-0 rounded-full border border-black/20"
                            style={{
                              background: getSwatchBackground(
                                block.name,
                                block.hex
                              ),
                            }}
                          />
                        )}
                        <span>{block.name}</span>
                        <ChevronDown className="h-3.5 w-3.5 text-[#6B7280]" />
                      </button>

                      {isInlineColorOpen && (
                        <div className="absolute top-full left-0 z-30 mt-1.5 w-60 rounded-2xl border border-[#ECEEF2] bg-white p-1.5 shadow-xl">
                          <div className="max-h-60 space-y-0.5 overflow-y-auto pr-0.5">
                            {COLOR_PRESETS.map((preset) => {
                              const isCurrent =
                                preset.name.toLowerCase() ===
                                block.name.toLowerCase();
                              const usedElsewhere = colorBlocks.some(
                                (other) =>
                                  other.uid !== block.uid &&
                                  other.name.toLowerCase() ===
                                    preset.name.toLowerCase()
                              );
                              return (
                                <button
                                  key={`${block.uid}-switch-${preset.name}`}
                                  type="button"
                                  disabled={usedElsewhere}
                                  onClick={() =>
                                    handleRenameColorBlock(
                                      block.uid,
                                      preset.name,
                                      preset.hex
                                    )
                                  }
                                  className={`flex w-full items-center justify-between rounded-xl px-2.5 py-1.5 text-left text-[12.5px] transition-colors ${
                                    usedElsewhere
                                      ? "cursor-not-allowed text-[#9CA3AF]"
                                      : isCurrent
                                        ? "bg-[#F6F7F9] font-semibold text-[#111111]"
                                        : "text-[#111111] hover:bg-[#F6F7F9]"
                                  }`}
                                >
                                  <span className="flex items-center gap-2">
                                    {preset.isNoColor ? (
                                      <span className="flex h-3.5 w-3.5 shrink-0 items-center justify-center rounded-full border border-dashed border-[#9CA3AF] bg-[#F6F7F9] text-[9px] leading-none font-bold text-[#6B7280]">
                                        —
                                      </span>
                                    ) : (
                                      <span
                                        className="h-3.5 w-3.5 shrink-0 rounded-full border border-black/15"
                                        style={{
                                          background:
                                            preset.swatchStyle ?? preset.hex,
                                        }}
                                      />
                                    )}
                                    <span>{preset.name}</span>
                                  </span>
                                  {isCurrent && (
                                    <Check className="h-3.5 w-3.5 text-[#111111]" />
                                  )}
                                </button>
                              );
                            })}
                          </div>
                        </div>
                      )}

                      <span className="rounded-full bg-white px-2.5 py-0.5 text-[12px] font-medium text-[#6B7280] tabular-nums ring-1 ring-[#ECEEF2]">
                        {blockStock} pcs
                      </span>
                    </div>

                    <div className="flex items-center gap-2">
                      {prevBlock && (
                        <button
                          type="button"
                          onClick={() =>
                            handleCopySizesFromPrevious(block.uid, prevBlock)
                          }
                          className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-[#ECEEF2] bg-white px-2.5 text-[12px] font-medium text-[#111111] transition-colors hover:border-[#111111]"
                        >
                          <Copy className="h-3.5 w-3.5 text-[#6B7280]" />
                          <span>Copy sizes from {prevBlock.name}</span>
                        </button>
                      )}
                      {colorBlocks.length > 1 && (
                        <button
                          type="button"
                          onClick={() => handleRemoveColorBlock(block.uid)}
                          className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[#ECEEF2] bg-white text-[#6B7280] transition-colors hover:border-[#E11D2E] hover:text-[#E11D2E]"
                          title={`Remove ${block.name}`}
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </div>
                  </div>

                  <div className="space-y-5 p-4">
                    {isHiddenStorefrontColor && (
                      <p className="rounded-xl bg-[#F6F7F9] px-3 py-2 text-[12px] text-[#6B7280]">
                        No color dot will be shown on the website for this
                        option.
                      </p>
                    )}

                    {/* Per-Color Photo Dropzone */}
                    <div>
                      <div className="mb-2 flex items-center justify-between">
                        <span className="text-[13px] font-medium text-[#111111]">
                          {block.name} photos
                        </span>
                        <span className="text-[12px] text-[#6B7280]">
                          First photo is the cover for {block.name}
                        </span>
                      </div>

                      <div
                        onDragOver={(e) => {
                          e.preventDefault();
                          setDragOverBlockUid(block.uid);
                        }}
                        onDragLeave={() => setDragOverBlockUid(null)}
                        onDrop={(e) => {
                          e.preventDefault();
                          setDragOverBlockUid(null);
                          if (e.dataTransfer.files?.length) {
                            void handleUploadFilesToColor(
                              block.uid,
                              e.dataTransfer.files
                            );
                          }
                        }}
                        className={`rounded-xl border border-dashed p-3 transition-colors ${
                          isDragOver
                            ? "border-[#E11D2E] bg-[#FFF1F2]/60"
                            : "border-[#D1D5DB] bg-[#F6F7F9]/50"
                        }`}
                      >
                        {block.images.length > 0 && (
                          <div className="mb-3 grid grid-cols-3 gap-2.5 sm:grid-cols-5">
                            {block.images.map((src, imgIdx) => (
                              <div
                                key={`${block.uid}-img-${imgIdx}`}
                                className="group relative aspect-square overflow-hidden rounded-xl border border-[#ECEEF2] bg-white"
                              >
                                {/* eslint-disable-next-line @next/next/no-img-element */}
                                <img
                                  src={src}
                                  alt={`${block.name} photo ${imgIdx + 1}`}
                                  className="h-full w-full object-cover"
                                />
                                {imgIdx === 0 && (
                                  <span className="absolute top-1.5 left-1.5 rounded-md bg-[#111111]/85 px-1.5 py-0.5 text-[10px] font-medium text-white">
                                    Cover
                                  </span>
                                )}
                                <div className="absolute inset-x-1 bottom-1 flex items-center justify-end gap-1 opacity-0 transition-opacity group-hover:opacity-100">
                                  {imgIdx > 0 && (
                                    <button
                                      type="button"
                                      onClick={() =>
                                        handleSetCoverImage(block.uid, imgIdx)
                                      }
                                      title="Make cover photo"
                                      className="flex h-6 w-6 items-center justify-center rounded-md bg-white/95 text-[#111111] shadow-xs hover:bg-[#111111] hover:text-white"
                                    >
                                      <Star className="h-3 w-3" />
                                    </button>
                                  )}
                                  <button
                                    type="button"
                                    onClick={() =>
                                      handleRemoveImage(block.uid, imgIdx)
                                    }
                                    title="Remove photo"
                                    className="flex h-6 w-6 items-center justify-center rounded-md bg-white/95 text-[#E11D2E] shadow-xs hover:bg-[#E11D2E] hover:text-white"
                                  >
                                    <X className="h-3 w-3" />
                                  </button>
                                </div>
                              </div>
                            ))}
                          </div>
                        )}

                        <div className="flex flex-wrap items-center gap-2">
                          <label className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-xl border border-[#ECEEF2] bg-white px-3 text-[13px] font-medium text-[#111111] transition-colors hover:border-[#111111]">
                            {isUploading ? (
                              <Loader2 className="h-4 w-4 animate-spin text-[#E11D2E]" />
                            ) : (
                              <Upload className="h-4 w-4 text-[#E11D2E]" />
                            )}
                            <span>
                              {isUploading ? "Uploading..." : "Upload photos"}
                            </span>
                            <input
                              type="file"
                              accept="image/*"
                              multiple
                              className="hidden"
                              onChange={(e) => {
                                if (e.target.files?.length) {
                                  void handleUploadFilesToColor(
                                    block.uid,
                                    e.target.files
                                  );
                                  e.target.value = "";
                                }
                              }}
                            />
                          </label>

                          <div className="flex min-w-[200px] flex-1 items-center gap-1.5">
                            <div className="relative flex-1">
                              <ImagePlus className="pointer-events-none absolute top-1/2 left-2.5 h-3.5 w-3.5 -translate-y-1/2 text-[#6B7280]" />
                              <input
                                type="url"
                                value={urlInputs[block.uid] ?? ""}
                                onChange={(e) =>
                                  setUrlInputs((prev) => ({
                                    ...prev,
                                    [block.uid]: e.target.value,
                                  }))
                                }
                                onKeyDown={(e) => {
                                  if (e.key === "Enter") {
                                    e.preventDefault();
                                    handleAddImageUrlToColor(block.uid);
                                  }
                                }}
                                placeholder="Or paste image URL..."
                                className="h-9 w-full rounded-xl border border-[#ECEEF2] bg-white pr-3 pl-8 text-[12px] text-[#111111] focus:border-[#111111] focus:outline-none"
                              />
                            </div>
                            <button
                              type="button"
                              onClick={() => handleAddImageUrlToColor(block.uid)}
                              className="h-9 rounded-xl border border-[#ECEEF2] bg-white px-3 text-[12px] font-medium text-[#111111] hover:border-[#111111]"
                            >
                              Add
                            </button>
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Per-Color Sizes & Stock Grid */}
                    <div>
                      <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                        <span className="text-[13px] font-medium text-[#111111]">
                          {block.name} {t("pfSizesStock")}
                        </span>
                        <div className="flex items-center gap-1.5">
                          <span className="text-[11px] text-[#6B7280]">
                            {t("pfSetAllStock")}:
                          </span>
                          <input
                            type="number"
                            min={0}
                            value={bulkStockInputs[block.uid] ?? ""}
                            onChange={(e) =>
                              setBulkStockInputs((prev) => ({
                                ...prev,
                                [block.uid]: e.target.value,
                              }))
                            }
                            placeholder="5"
                            className="h-7 w-14 rounded-lg border border-[#ECEEF2] bg-[#F6F7F9] px-2 text-center text-[12px] font-medium text-[#111111] tabular-nums focus:border-[#111111] focus:bg-white focus:outline-none"
                          />
                          <button
                            type="button"
                            onClick={() => handleApplySameStock(block.uid)}
                            className="h-7 rounded-lg bg-[#111111] px-2.5 text-[11px] font-medium text-white hover:bg-[#E11D2E]"
                          >
                            {t("pfApply")}
                          </button>
                        </div>
                      </div>

                      {/* Quick Size Preset Chips */}
                      <div className="mb-3 flex flex-wrap items-center gap-1.5">
                        {categoryPreset.sizes.map((sz) => {
                          const selected = block.sizes.some(
                            (s) => s.size.toLowerCase() === sz.toLowerCase()
                          );
                          return (
                            <button
                              key={sz}
                              type="button"
                              onClick={() => handleTogglePresetSize(block.uid, sz)}
                              className={`h-7 rounded-lg border px-2.5 text-[12px] font-medium transition-colors ${
                                selected
                                  ? "border-[#111111] bg-[#111111] text-white"
                                  : "border-[#ECEEF2] bg-[#F6F7F9] text-[#6B7280] hover:border-[#111111] hover:text-[#111111]"
                              }`}
                            >
                              {sz}
                            </button>
                          );
                        })}

                        <div className="flex items-center gap-1">
                          <input
                            type="text"
                            value={customSizeInputs[block.uid] ?? ""}
                            onChange={(e) =>
                              setCustomSizeInputs((prev) => ({
                                ...prev,
                                [block.uid]: e.target.value,
                              }))
                            }
                            onKeyDown={(e) => {
                              if (e.key === "Enter") {
                                e.preventDefault();
                                handleAddCustomSize(block.uid);
                              }
                            }}
                            placeholder="+ Custom size"
                            className="h-7 w-28 rounded-lg border border-[#ECEEF2] bg-white px-2 text-[12px] text-[#111111] focus:border-[#111111] focus:outline-none"
                          />
                          {(customSizeInputs[block.uid] ?? "").trim() && (
                            <button
                              type="button"
                              onClick={() => handleAddCustomSize(block.uid)}
                              className="h-7 rounded-lg bg-[#E11D2E] px-2 text-[12px] font-medium text-white"
                            >
                              Add
                            </button>
                          )}
                        </div>
                      </div>

                      {/* Clean Size Stock Table */}
                      <div className="overflow-x-auto rounded-xl border border-[#ECEEF2]">
                        <table className="w-full text-left text-[13px]">
                          <thead className="border-b border-[#ECEEF2] bg-[#F6F7F9] text-[12px] font-medium text-[#6B7280]">
                            <tr>
                              <th className="px-3 py-2">Size</th>
                              <th className="px-3 py-2">Stock qty</th>
                              <th className="px-3 py-2">
                                Special price (৳){" "}
                                <span className="font-normal">(Optional)</span>
                              </th>
                              <th className="px-3 py-2">Barcode</th>
                              <th className="w-10 px-2 py-2" />
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-[#ECEEF2] bg-white">
                            {block.sizes.map((sz, szIdx) => (
                              <tr key={`${block.uid}-${sz.size}-${szIdx}`}>
                                <td className="px-3 py-2 font-medium text-[#111111]">
                                  {sz.size}
                                </td>
                                <td className="px-3 py-2">
                                  <div className="inline-flex items-center gap-1">
                                    <button
                                      type="button"
                                      onClick={() =>
                                        handleUpdateSizeEntry(block.uid, szIdx, {
                                          stock: Math.max(0, (Number(sz.stock) || 0) - 1),
                                        })
                                      }
                                      aria-label="Decrease stock"
                                      className="flex h-8 w-8 items-center justify-center rounded-lg border border-[#ECEEF2] bg-[#F6F7F9] text-[#111111] hover:border-[#111111] hover:bg-white"
                                    >
                                      <Minus className="h-3.5 w-3.5" />
                                    </button>
                                    <input
                                      type="number"
                                      min={0}
                                      value={sz.stock}
                                      onChange={(e) =>
                                        handleUpdateSizeEntry(block.uid, szIdx, {
                                          stock: Math.max(
                                            0,
                                            Number(e.target.value) || 0
                                          ),
                                        })
                                      }
                                      className="h-8 w-16 rounded-lg border border-[#ECEEF2] bg-[#F6F7F9] px-2 text-center text-[13px] font-medium text-[#111111] tabular-nums focus:border-[#111111] focus:bg-white focus:outline-none"
                                    />
                                    <button
                                      type="button"
                                      onClick={() =>
                                        handleUpdateSizeEntry(block.uid, szIdx, {
                                          stock: (Number(sz.stock) || 0) + 1,
                                        })
                                      }
                                      aria-label="Increase stock"
                                      className="flex h-8 w-8 items-center justify-center rounded-lg border border-[#ECEEF2] bg-[#F6F7F9] text-[#111111] hover:border-[#111111] hover:bg-white"
                                    >
                                      <Plus className="h-3.5 w-3.5" />
                                    </button>
                                  </div>
                                </td>
                                <td className="px-3 py-2">
                                  <input
                                    type="number"
                                    min={1}
                                    value={sz.specialPrice}
                                    onChange={(e) =>
                                      handleUpdateSizeEntry(block.uid, szIdx, {
                                        specialPrice: e.target.value,
                                      })
                                    }
                                    placeholder={regularPrice || "Same as main"}
                                    className="h-8 w-28 rounded-lg border border-[#ECEEF2] bg-[#F6F7F9] px-2.5 text-[13px] text-[#111111] tabular-nums focus:border-[#111111] focus:bg-white focus:outline-none"
                                  />
                                </td>
                                <td className="px-3 py-2">
                                  <span className="font-mono text-[12px] text-[#6B7280]">
                                    {sz.barcode || "Auto"}
                                  </span>
                                </td>
                                <td className="px-2 py-2 text-right">
                                  {block.sizes.length > 1 && (
                                    <button
                                      type="button"
                                      onClick={() =>
                                        handleRemoveSizeEntry(block.uid, szIdx)
                                      }
                                      aria-label={`Remove size ${sz.size}`}
                                      className="inline-flex h-7 w-7 items-center justify-center rounded-lg text-[#9CA3AF] hover:bg-[#FFF1F2] hover:text-[#E11D2E]"
                                    >
                                      <X className="h-3.5 w-3.5" />
                                    </button>
                                  )}
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </section>
        </div>

        {/* RIGHT COLUMN (4 cols): Organization & Visibility */}
        <div className="space-y-5 lg:col-span-4">
          <section className="rounded-2xl border border-[#ECEEF2] bg-white p-5">
            <h3 className="text-[14px] font-medium text-[#111111]">
              Organization
            </h3>
            <div className="mt-4 space-y-4">
              <div>
                <label className="mb-1.5 block text-[13px] font-medium text-[#111111]">
                  Category <span className="text-[#E11D2E]">*</span>
                </label>
                <select
                  required
                  value={categoryId}
                  onChange={(e) => handleCategoryChange(e.target.value)}
                  className="h-10 w-full rounded-xl border border-[#ECEEF2] bg-[#F6F7F9] px-3 text-[13px] text-[#111111] focus:border-[#111111] focus:bg-white focus:outline-none"
                >
                  <option value="">-- Select category / ক্যাটাগরি বাছুন --</option>
                  {categories.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-1.5 block text-[13px] font-medium text-[#111111]">
                  For
                </label>
                <div className="grid grid-cols-3 gap-1.5">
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
                      className={`h-9 rounded-xl border text-[13px] font-medium transition-colors ${
                        gender === g.value
                          ? "border-[#111111] bg-[#111111] text-white"
                          : "border-[#ECEEF2] bg-[#F6F7F9] text-[#6B7280] hover:border-[#111111] hover:text-[#111111]"
                      }`}
                    >
                      {g.label}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="mb-1.5 block text-[13px] font-medium text-[#111111]">
                  Collection{" "}
                  <span className="font-normal text-[#6B7280]">(Optional)</span>
                </label>
                <select
                  value={collectionId}
                  onChange={(e) => setCollectionId(e.target.value)}
                  className="h-10 w-full rounded-xl border border-[#ECEEF2] bg-[#F6F7F9] px-3 text-[13px] text-[#111111] focus:border-[#111111] focus:bg-white focus:outline-none"
                >
                  <option value="">None</option>
                  {collections.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-1.5 block text-[13px] font-medium text-[#111111]">
                  Batch / lot code{" "}
                  <span className="font-normal text-[#6B7280]">(Optional)</span>
                </label>
                <input
                  type="text"
                  value={batchCode}
                  onChange={(e) => setBatchCode(e.target.value)}
                  placeholder="e.g. CN-DEC-01"
                  className="h-10 w-full rounded-xl border border-[#ECEEF2] bg-[#F6F7F9] px-3.5 text-[13px] text-[#111111] focus:border-[#111111] focus:bg-white focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1.5 block text-[13px] font-medium text-[#111111]">
                  Product URL slug
                </label>
                <input
                  type="text"
                  value={slug}
                  onChange={(e) => {
                    setSlugTouched(true);
                    setSlug(slugify(e.target.value));
                  }}
                  placeholder="yeezy-boost-350-v2"
                  className="h-10 w-full rounded-xl border border-[#ECEEF2] bg-[#F6F7F9] px-3.5 font-mono text-[12px] text-[#6B7280] focus:border-[#111111] focus:bg-white focus:text-[#111111] focus:outline-none"
                />
              </div>
            </div>
          </section>

          <section className="rounded-2xl border border-[#ECEEF2] bg-white p-5">
            <h3 className="text-[14px] font-medium text-[#111111]">
              Visibility
            </h3>
            <div className="mt-4 space-y-3">
              <label className="flex cursor-pointer items-center justify-between rounded-xl border border-[#ECEEF2] bg-[#F6F7F9]/60 px-3.5 py-2.5">
                <span className="text-[13px] font-medium text-[#111111]">
                  Live on website
                </span>
                <input
                  type="checkbox"
                  checked={isActive}
                  onChange={(e) => setIsActive(e.target.checked)}
                  className="h-4 w-4 accent-[#E11D2E]"
                />
              </label>

              <label className="flex cursor-pointer items-center justify-between rounded-xl border border-[#ECEEF2] bg-[#F6F7F9]/60 px-3.5 py-2.5">
                <span className="text-[13px] font-medium text-[#111111]">
                  Show in New Arrivals
                </span>
                <input
                  type="checkbox"
                  checked={isNew}
                  onChange={(e) => setIsNew(e.target.checked)}
                  className="h-4 w-4 accent-[#E11D2E]"
                />
              </label>

              <label className="flex cursor-pointer items-center justify-between rounded-xl border border-[#ECEEF2] bg-[#F6F7F9]/60 px-3.5 py-2.5">
                <span className="text-[13px] font-medium text-[#111111]">
                  Featured product
                </span>
                <input
                  type="checkbox"
                  checked={isFeatured}
                  onChange={(e) => setIsFeatured(e.target.checked)}
                  className="h-4 w-4 accent-[#E11D2E]"
                />
              </label>
            </div>
          </section>
        </div>
      </div>
    </form>
  );
}
