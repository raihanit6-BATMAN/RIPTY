import { prisma } from "@/src/lib/prisma";
import { announcementConfig } from "@/src/config/announcement";
import { MEDIA_CONFIG } from "@/src/config/media";
import type { StoreCategory } from "@/src/config/store";
import type { Product } from "@/src/data/products";
import type {
  ColorSizeVariantInfo,
  ProductWithStock,
} from "@/src/lib/catalog";

export interface CategoryBentoImages {
  sneakers?: string;
  menClothing?: string;
  womenClothing?: string;
  accessories?: string;
  sale?: string;
}

export interface LiveStorefrontSettings {
  announcementEnabled: boolean;
  announcementItems: string[];
  announcementLink: string;
  heroHeadline: string;
  heroTag: string;
  heroCtaText: string;
  heroCtaHref: string;
  heroMediaType: "video" | "image";
  heroVideoUrl: string;
  heroAltVideoUrl: string;
  heroImageUrl: string;
  showcaseMediaType: "video" | "image";
  showcaseVideoUrl: string;
  showcaseAltVideoUrl: string;
  showcaseImageUrl: string;
  showcaseLeftImage: string;
  showcaseRightImage: string;
  categoryBentoImages: CategoryBentoImages;
}

export interface LiveCategoryCard {
  label: string;
  count: string;
  href: string;
  image: string;
  alt: string;
}

const DEFAULT_SETTINGS: LiveStorefrontSettings = {
  announcementEnabled: announcementConfig.enabled,
  announcementItems: [...announcementConfig.items],
  announcementLink: "/shop",
  heroHeadline: "ELEVATE YOUR EVERYDAY STYLE",
  heroTag: "DROP 01",
  heroCtaText: "Explore Products",
  heroCtaHref: "/shop",
  heroMediaType: "video",
  heroVideoUrl: MEDIA_CONFIG.hero.videoSrc,
  heroAltVideoUrl: "",
  heroImageUrl: "",
  showcaseMediaType: "video",
  showcaseVideoUrl: "/videos/showcase.mp4",
  showcaseAltVideoUrl: "",
  showcaseImageUrl: "",
  showcaseLeftImage: "",
  showcaseRightImage: "",
  categoryBentoImages: {},
};

const NAMED_COLOR_HEX: Record<string, string> = {
  black: "#111111",
  "core black": "#1A1A1A",
  white: "#FFFFFF",
  "cloud white": "#F5F5F5",
  "off white": "#F5F2EB",
  grey: "#9CA3AF",
  gray: "#9CA3AF",
  charcoal: "#374151",
  cream: "#F5F0E6",
  beige: "#D6C7B2",
  brown: "#6B4423",
  tan: "#C29B6C",
  olive: "#556B2F",
  navy: "#1E293B",
  blue: "#2563EB",
  "sky blue": "#38BDF8",
  red: "#E11D2E",
  crimson: "#E11D2E",
  burgundy: "#7F1D1D",
  maroon: "#7F1D1D",
  green: "#15803D",
  pink: "#F472B6",
  yellow: "#EAB308",
  gold: "#CA8A04",
  orange: "#F97316",
  purple: "#7C3AED",
};

function resolveColorHex(colorName: string, savedHex?: string | null): string {
  const lower = colorName.trim().toLowerCase();
  const mapped = NAMED_COLOR_HEX[lower];
  const cleaned = savedHex?.trim();
  if (
    cleaned &&
    cleaned.toLowerCase() !== "#181818" &&
    !(cleaned.toLowerCase() === "#111111" && mapped && mapped !== "#111111")
  ) {
    return cleaned;
  }
  return mapped ?? cleaned ?? "#181818";
}

function isValidStorefrontImageSrc(src: unknown): src is string {
  if (typeof src !== "string") return false;
  const trimmed = src.trim();
  if (trimmed.length <= 1) return false;
  return /^(\/(?!\/)|https?:\/\/|data:image\/)/i.test(trimmed);
}

export function hasValidProductImage(product: Product): boolean {
  return product.colors.some(
    (c) => Array.isArray(c.images) && c.images.some(isValidStorefrontImageSrc)
  );
}

function normalizeStoreCategory(
  categoryName: string,
  productName = ""
): StoreCategory {
  const lower = `${categoryName} ${productName}`.toLowerCase();
  if (
    lower.includes("riding") ||
    lower.includes("biking") ||
    lower.includes("bike") ||
    lower.includes("moto") ||
    lower.includes("alpinestar")
  ) {
    return "Riding Gear";
  }
  // Check Shoe Care & Accessories BEFORE "shoe"/"sneaker" so "Shoe Cleaner Foamzone"
  // or category "Shoe Care" never gets misclassified into Sneakers.
  if (
    lower.includes("cleaner") ||
    lower.includes("foamzone") ||
    lower.includes("gnce") ||
    lower.includes("shoe care") ||
    lower.includes("sunglass") ||
    lower.includes("lunette") ||
    lower.includes("polarized") ||
    lower.includes("belt") ||
    lower.includes("sock") ||
    lower.includes("wallet") ||
    lower.includes("accessor")
  ) {
    return "Accessories";
  }
  if (
    lower.includes("heel") ||
    lower.includes("stiletto") ||
    lower.includes("pump") ||
    lower.includes("slingback") ||
    lower.includes("sandal") ||
    lower.includes("opyum") ||
    lower.includes("louboutin") ||
    lower.includes("jimmy choo")
  ) {
    return "Heels";
  }
  if (
    lower.includes("slide") ||
    lower.includes("clog") ||
    lower.includes("mule") ||
    lower.includes("crocs") ||
    lower.includes("adilette") ||
    lower.includes("rejuven8") ||
    lower.includes("purechill") ||
    lower.includes("adifom")
  ) {
    return "Slides";
  }
  if (
    lower.includes("boot") ||
    lower.includes("chelsea") ||
    lower.includes("cowboy")
  ) {
    return "Boots";
  }
  if (
    lower.includes("bag") ||
    lower.includes("backpack") ||
    lower.includes("bagpack") ||
    lower.includes("duffle") ||
    lower.includes("chest") ||
    lower.includes("travel")
  ) {
    return "Bags";
  }
  if (lower.includes("jersey")) return "Jerseys";
  if (
    lower.includes("cap") ||
    lower.includes("hat") ||
    lower.includes("beanie")
  ) {
    return "Caps";
  }
  if (
    lower.includes("t-shirt") ||
    lower.includes("tshirt") ||
    lower.includes("hoodie") ||
    lower.includes("sweatshirt") ||
    lower.includes("pant") ||
    lower.includes("trouser") ||
    lower.includes("garment") ||
    lower.includes("clothing") ||
    lower.includes("apparel")
  ) {
    return "Garments";
  }
  if (
    lower.includes("sneaker") ||
    lower.includes("jordan") ||
    lower.includes("dunk") ||
    lower.includes("yeezy") ||
    lower.includes("asics") ||
    lower.includes("samba") ||
    lower.includes("converse") ||
    lower.includes("new balance") ||
    lower.includes("onitsuka") ||
    lower.includes("trainer") ||
    lower.includes("air force") ||
    lower.includes("air max") ||
    lower.includes("puma") ||
    lower.includes("shoe")
  ) {
    return "Sneakers";
  }
  return "Garments";
}

function mapDbProductToCatalogProduct(dbProduct: {
  id: string;
  slug: string;
  name: string;
  description: string | null;
  brand: string | null;
  gender: "MEN" | "WOMEN" | "UNISEX";
  regularPrice: number;
  salePrice: number | null;
  images: unknown;
  colorImages?: unknown;
  isNew: boolean;
  category: { name: string };
  variants: {
    id?: string;
    option1Value: string | null;
    option2Value: string | null;
    colorHex: string | null;
    variantImage: string | null;
    regularPrice?: number | null;
    salePrice?: number | null;
    stock: number;
    isActive: boolean;
  }[];
}): ProductWithStock {
  const activeVariants = dbProduct.variants.filter((v) => v.isActive);
  const rawImages = Array.isArray(dbProduct.images)
    ? dbProduct.images
        .filter(isValidStorefrontImageSrc)
        .map((x) => x.trim())
    : [];

  // Parse optional per-color image map (colorName -> string[])
  const parsedColorImages: Record<string, string[]> = {};
  if (
    dbProduct.colorImages &&
    typeof dbProduct.colorImages === "object" &&
    !Array.isArray(dbProduct.colorImages)
  ) {
    for (const [k, val] of Object.entries(
      dbProduct.colorImages as Record<string, unknown>
    )) {
      if (Array.isArray(val)) {
        const clean = val
          .filter(isValidStorefrontImageSrc)
          .map((x) => x.trim());
        if (clean.length > 0) {
          parsedColorImages[k.trim().toLowerCase()] = clean;
        }
      }
    }
  }

  const baseHasSale =
    dbProduct.salePrice !== null && dbProduct.salePrice < dbProduct.regularPrice;
  const basePrice = baseHasSale ? dbProduct.salePrice! : dbProduct.regularPrice;

  // Build strict per-color groups & per-color size stock map
  const colorMap = new Map<
    string,
    { name: string; hex: string; images: string[] }
  >();
  const colorSizeVariants: Record<string, ColorSizeVariantInfo[]> = {};
  const sizeStock: Record<string, number> = {};
  const sizeSet = new Set<string>();
  let totalStock = 0;

  for (const v of activeVariants) {
    const size = v.option2Value?.trim() || "One Size";
    const colorName = v.option1Value?.trim() || "Default";
    sizeSet.add(size);
    sizeStock[size] = (sizeStock[size] ?? 0) + v.stock;
    totalStock += v.stock;

    const varPrice =
      v.salePrice && v.salePrice > 0
        ? v.salePrice
        : v.regularPrice && v.regularPrice > 0
          ? v.regularPrice
          : basePrice;

    if (!colorSizeVariants[colorName]) {
      colorSizeVariants[colorName] = [];
    }
    colorSizeVariants[colorName].push({
      size,
      stock: v.stock,
      variantId: v.id,
      price: varPrice,
    });

    if (!colorMap.has(colorName)) {
      const explicitColorImgs = parsedColorImages[colorName.toLowerCase()];
      const validVariantImg = isValidStorefrontImageSrc(v.variantImage)
        ? v.variantImage.trim()
        : "";
      const colorImgs =
        explicitColorImgs && explicitColorImgs.length > 0
          ? explicitColorImgs
          : validVariantImg
            ? [validVariantImg]
            : rawImages;
      colorMap.set(colorName, {
        name: colorName,
        hex: resolveColorHex(colorName, v.colorHex),
        images: colorImgs,
      });
    }
  }

  const colors =
    colorMap.size > 0
      ? Array.from(colorMap.values())
      : [{ name: "Default", hex: "#181818", images: rawImages }];

  const sizes = sizeSet.size > 0 ? Array.from(sizeSet) : ["One Size"];
  const hasSale = baseHasSale;
  const price = basePrice;
  const originalPrice = hasSale ? dbProduct.regularPrice : undefined;
  const discountLabel =
    hasSale && originalPrice
      ? `${Math.round(((originalPrice - price) / originalPrice) * 100)}% OFF`
      : undefined;

  const normalizedCategory = normalizeStoreCategory(
    dbProduct.category.name,
    dbProduct.name
  );
  const rawCategoryName = dbProduct.category.name.trim();
  const displayCategoryName =
    rawCategoryName.toLowerCase() === "sneakers" &&
    normalizedCategory !== "Sneakers"
      ? normalizedCategory
      : rawCategoryName;

  return {
    id: dbProduct.id,
    slug: dbProduct.slug,
    name: dbProduct.name,
    category: normalizedCategory,
    dbCategoryName: displayCategoryName,
    subCategory: dbProduct.brand || dbProduct.category.name,
    gender:
      dbProduct.gender === "MEN"
        ? "men"
        : dbProduct.gender === "WOMEN"
          ? "women"
          : "unisex",
    badge: dbProduct.isNew ? "New Arrival" : undefined,
    rating: 4.9,
    reviewCount: 42,
    price,
    originalPrice,
    discountLabel,
    shortDescription:
      dbProduct.description ||
      "Curated DREEVV studio piece cleared by 3-point quality inspection.",
    colors,
    sizes,
    inStock: activeVariants.length > 0 ? totalStock > 0 : true,
    stock: totalStock,
    sizeStock,
    colorSizeVariants:
      Object.keys(colorSizeVariants).length > 0 ? colorSizeVariants : undefined,
    tabs: {
      details: {
        summary:
          dbProduct.description ||
          "Engineered for daily rotation with DREEVV studio quality standards.",
        highlights: [
          "3-point studio quality inspection prior to dispatch",
          "Curated silhouette built for modern daily rotation",
        ],
      },
      materials: [
        "Premium studio-grade construction",
        "Wash cold / spot clean to preserve finish",
      ],
      sizeAndFit: ["True to studio fit specifications"],
      shippingAndReturns: [
        "Inside Khulna: Same-day / 24-hour express courier delivery",
        "Outside Khulna (Nationwide Bangladesh): 48–72 hours via tracked courier",
        "7-day easy size exchange at our Khulna showroom (Shib Bari Mor) or via courier",
      ],
      detailImage: rawImages[1] ?? rawImages[0] ?? "",
    },
  };
}

export async function getLiveStorefrontSettings(): Promise<LiveStorefrontSettings> {
  try {
    const s = await prisma.storeSetting.findUnique({
      where: { id: "default" },
    });
    if (!s) return DEFAULT_SETTINGS;

    const items = Array.isArray(s.announcementItems)
      ? s.announcementItems.filter((x): x is string => typeof x === "string")
      : DEFAULT_SETTINGS.announcementItems;

    const rawBento =
      s.categoryBentoImages &&
      typeof s.categoryBentoImages === "object" &&
      !Array.isArray(s.categoryBentoImages)
        ? (s.categoryBentoImages as Record<string, unknown>)
        : {};
    const categoryBentoImages: CategoryBentoImages = {
      sneakers: typeof rawBento.sneakers === "string" ? rawBento.sneakers : "",
      menClothing:
        typeof rawBento.menClothing === "string" ? rawBento.menClothing : "",
      womenClothing:
        typeof rawBento.womenClothing === "string"
          ? rawBento.womenClothing
          : "",
      accessories:
        typeof rawBento.accessories === "string" ? rawBento.accessories : "",
      sale: typeof rawBento.sale === "string" ? rawBento.sale : "",
    };

    return {
      announcementEnabled: s.announcementEnabled,
      announcementItems:
        items.length > 0 ? items : DEFAULT_SETTINGS.announcementItems,
      announcementLink: s.announcementLink || "/shop",
      heroHeadline: s.heroHeadline || DEFAULT_SETTINGS.heroHeadline,
      heroTag: s.heroTag || DEFAULT_SETTINGS.heroTag,
      heroCtaText: s.heroCtaText || DEFAULT_SETTINGS.heroCtaText,
      heroCtaHref: s.heroCtaHref || DEFAULT_SETTINGS.heroCtaHref,
      heroMediaType: s.heroMediaType === "image" ? "image" : "video",
      heroVideoUrl: s.heroVideoUrl || MEDIA_CONFIG.hero.videoSrc,
      heroAltVideoUrl: s.heroAltVideoUrl || "",
      heroImageUrl: s.heroImageUrl || "",
      showcaseMediaType: s.showcaseMediaType === "image" ? "image" : "video",
      showcaseVideoUrl: s.showcaseVideoUrl || "/videos/showcase.mp4",
      showcaseAltVideoUrl: s.showcaseAltVideoUrl || "",
      showcaseImageUrl: s.showcaseImageUrl || "",
      showcaseLeftImage: s.showcaseLeftImage || "",
      showcaseRightImage: s.showcaseRightImage || "",
      categoryBentoImages,
    };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export async function getLiveCatalogProducts(): Promise<ProductWithStock[]> {
  try {
    const dbProducts = await prisma.product.findMany({
      where: { isActive: true },
      include: {
        category: { select: { name: true } },
        variants: {
          select: {
            id: true,
            option1Value: true,
            option2Value: true,
            colorHex: true,
            variantImage: true,
            regularPrice: true,
            salePrice: true,
            stock: true,
            isActive: true,
          },
        },
      },
      orderBy: [{ updatedAt: "desc" }, { createdAt: "desc" }],
    });

    if (dbProducts.length === 0) {
      return [];
    }

    // Option A: Only publish products on customer storefront once at least 1 real photo
    // is uploaded (keeps unphotographed rows 100% active in Admin, Barcodes & POS,
    // and bumps newly photographed items straight to Slot #1 via updatedAt DESC).
    return dbProducts
      .map(mapDbProductToCatalogProduct)
      .filter(hasValidProductImage);
  } catch {
    // DB-Down Only preview fallback (e.g. local Neon quota pause until the 1st).
    // Never runs when the live server DB is connected — even when DB has 0 rows.
    const { PRODUCTS } = await import("@/prisma/fixtures/demo-products");
    return PRODUCTS;
  }
}

export async function getLiveProductBySlug(
  slug: string
): Promise<ProductWithStock | null> {
  try {
    const dbProduct = await prisma.product.findFirst({
      where: { slug: { equals: slug, mode: "insensitive" }, isActive: true },
      include: {
        category: { select: { name: true } },
        variants: {
          select: {
            id: true,
            option1Value: true,
            option2Value: true,
            colorHex: true,
            variantImage: true,
            regularPrice: true,
            salePrice: true,
            stock: true,
            isActive: true,
          },
        },
      },
    });

    if (dbProduct) {
      return mapDbProductToCatalogProduct(dbProduct);
    }
    return null;
  } catch {
    const { PRODUCTS } = await import("@/prisma/fixtures/demo-products");
    const normalized = slug.trim().toLowerCase();
    return (
      PRODUCTS.find((p) => p.slug.toLowerCase() === normalized) ?? null
    );
  }
}

export async function getLiveHomepageCategories(): Promise<
  LiveCategoryCard[] | null
> {
  try {
    const cats = await prisma.category.findMany({
      where: { isActive: true, showOnHomepage: true, image: { not: null } },
      orderBy: { sortOrder: "asc" },
      take: 4,
    });
    if (cats.length < 4) return null;

    return cats.map((c, idx) => ({
      label: c.name.toUpperCase(),
      count: String(idx + 1).padStart(2, "0"),
      href: `/shop/${c.slug}`,
      image: c.image!,
      alt: `DREEVV ${c.name}`,
    }));
  } catch {
    return null;
  }
}

export function getLiveRelatedProducts(
  allProducts: Product[],
  current: Product,
  count = 4
): Product[] {
  const sameCat = allProducts.filter(
    (p) => p.id !== current.id && p.category === current.category
  );
  const rest = allProducts.filter(
    (p) => p.id !== current.id && p.category !== current.category
  );
  return [...sameCat, ...rest].slice(0, count);
}
