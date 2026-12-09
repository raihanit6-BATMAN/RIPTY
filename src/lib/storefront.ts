import { prisma } from "@/src/lib/prisma";
import { announcementConfig } from "@/src/config/announcement";
import { MEDIA_CONFIG } from "@/src/config/media";
import type { StoreCategory } from "@/src/config/store";
import { PRODUCTS, type Product } from "@/src/data/products";
import { LOOKS_DATA, type LookbookEntry } from "@/src/data/looksData";
import {
  getProductBySlug as getStaticProductBySlug,
  type ProductWithStock,
} from "@/src/lib/catalog";

export interface LiveStorefrontSettings {
  announcementEnabled: boolean;
  announcementItems: string[];
  announcementLink: string;
  heroHeadline: string;
  heroTag: string;
  heroCtaText: string;
  heroCtaHref: string;
  heroVideoUrl: string;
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
  heroVideoUrl: MEDIA_CONFIG.hero.videoSrc,
};

function normalizeStoreCategory(name: string): StoreCategory {
  const lower = name.toLowerCase();
  if (lower.includes("sneaker") || lower.includes("shoe")) return "Sneakers";
  if (lower.includes("jersey")) return "Jerseys";
  if (lower.includes("cap") || lower.includes("hat")) return "Caps";
  if (
    lower.includes("accessor") ||
    lower.includes("bag") ||
    lower.includes("belt") ||
    lower.includes("sock")
  ) {
    return "Accessories";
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
  isNew: boolean;
  category: { name: string };
  variants: {
    option1Value: string | null;
    option2Value: string | null;
    colorHex: string | null;
    variantImage: string | null;
    stock: number;
    isActive: boolean;
  }[];
}): ProductWithStock {
  const activeVariants = dbProduct.variants.filter((v) => v.isActive);
  const rawImages = Array.isArray(dbProduct.images)
    ? dbProduct.images.filter((x): x is string => typeof x === "string")
    : [];

  // Build color groups
  const colorMap = new Map<
    string,
    { name: string; hex: string; images: string[] }
  >();
  const sizeStock: Record<string, number> = {};
  const sizeSet = new Set<string>();
  let totalStock = 0;

  for (const v of activeVariants) {
    const size = v.option2Value?.trim() || "One Size";
    const colorName = v.option1Value?.trim() || "Default";
    sizeSet.add(size);
    sizeStock[size] = (sizeStock[size] ?? 0) + v.stock;
    totalStock += v.stock;

    if (!colorMap.has(colorName)) {
      const colorImgs = v.variantImage
        ? [v.variantImage, ...rawImages.filter((u) => u !== v.variantImage)]
        : rawImages;
      colorMap.set(colorName, {
        name: colorName,
        hex: v.colorHex || "#181818",
        images: colorImgs.length > 0 ? colorImgs : [""],
      });
    }
  }

  const colors =
    colorMap.size > 0
      ? Array.from(colorMap.values())
      : [{ name: "Default", hex: "#181818", images: rawImages }];

  const sizes = sizeSet.size > 0 ? Array.from(sizeSet) : ["One Size"];
  const hasSale =
    dbProduct.salePrice !== null && dbProduct.salePrice < dbProduct.regularPrice;
  const price = hasSale ? dbProduct.salePrice! : dbProduct.regularPrice;
  const originalPrice = hasSale ? dbProduct.regularPrice : undefined;
  const discountLabel =
    hasSale && originalPrice
      ? `${Math.round(((originalPrice - price) / originalPrice) * 100)}% OFF`
      : undefined;

  return {
    id: dbProduct.id,
    slug: dbProduct.slug,
    name: dbProduct.name,
    category: normalizeStoreCategory(dbProduct.category.name),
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
        "Inside Dhaka: 24-hour express courier delivery",
        "Nationwide Bangladesh: 48–72 hours via tracked courier",
        "7-day easy size exchange at our Dhaka studio or via courier",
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

    return {
      announcementEnabled: s.announcementEnabled,
      announcementItems:
        items.length > 0 ? items : DEFAULT_SETTINGS.announcementItems,
      announcementLink: s.announcementLink || "/shop",
      heroHeadline: s.heroHeadline || DEFAULT_SETTINGS.heroHeadline,
      heroTag: s.heroTag || DEFAULT_SETTINGS.heroTag,
      heroCtaText: s.heroCtaText || DEFAULT_SETTINGS.heroCtaText,
      heroCtaHref: s.heroCtaHref || DEFAULT_SETTINGS.heroCtaHref,
      heroVideoUrl: s.heroVideoUrl || MEDIA_CONFIG.hero.videoSrc,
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
            option1Value: true,
            option2Value: true,
            colorHex: true,
            variantImage: true,
            stock: true,
            isActive: true,
          },
        },
      },
      orderBy: { createdAt: "desc" },
    });

    if (dbProducts.length === 0) {
      return PRODUCTS;
    }

    return dbProducts.map(mapDbProductToCatalogProduct);
  } catch {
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
            option1Value: true,
            option2Value: true,
            colorHex: true,
            variantImage: true,
            stock: true,
            isActive: true,
          },
        },
      },
    });

    if (dbProduct) {
      return mapDbProductToCatalogProduct(dbProduct);
    }
  } catch {
    // Fallback cleanly to static catalog
  }

  return getStaticProductBySlug(slug);
}

export async function getLiveLooks(): Promise<readonly LookbookEntry[]> {
  try {
    const looks = await prisma.look.findMany({
      where: { isActive: true },
      include: {
        hotspots: {
          include: {
            product: {
              select: {
                slug: true,
                name: true,
                regularPrice: true,
                salePrice: true,
                category: { select: { name: true } },
              },
            },
          },
          orderBy: { sortOrder: "asc" },
        },
      },
      orderBy: { sortOrder: "asc" },
    });

    if (looks.length === 0) return LOOKS_DATA;

    return looks.map((l, idx) => ({
      id: l.id,
      filename: `look-${idx + 1}.png`,
      title: l.title,
      bgWord: (l.subtitle || l.title.split(" ").pop() || "drip").toLowerCase(),
      bgTint: "#FFFFFF",
      glowColor: "transparent",
      avatarSrc: l.modelImage,
      bundleDiscountPercent: 10,
      items: l.hotspots.map((h) => ({
        id: h.id,
        productSlug: h.product?.slug ?? "",
        fallbackTitle: h.product?.name ?? h.label,
        fallbackCategory: h.product?.category.name ?? "Garments",
        fallbackPrice: h.product?.salePrice ?? h.product?.regularPrice ?? 2490,
        hotspot_x: h.xPercent,
        hotspot_y: h.yPercent,
        zoomScale: 2.1,
      })),
    }));
  } catch {
    return LOOKS_DATA;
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
