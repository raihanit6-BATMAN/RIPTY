import { PRODUCTS, type Product, type ProductGender } from "@/src/data/products";
import { CURATED_SNEAKERS, type SneakerItem } from "@/src/data/sneakers";
import type { StoreCategory } from "@/src/config/store";

export type CatalogGenderFilter = "all" | ProductGender;

export type CatalogCategoryFilter =
  | "all"
  | "clothing"
  | "sneakers"
  | "garments"
  | "jerseys"
  | "caps"
  | "accessories"
  | "riding-gear";

export type CatalogCollectionFilter = "all" | "new" | "sale";

export type CatalogSortOption =
  | "featured"
  | "newest"
  | "price-asc"
  | "price-desc";

export interface CatalogQueryState {
  gender: CatalogGenderFilter;
  category: CatalogCategoryFilter;
  collection: CatalogCollectionFilter;
  sub: string;
  sizes: string[];
  minPrice: number | null;
  maxPrice: number | null;
  inStockOnly: boolean;
  sort: CatalogSortOption;
  q: string;
}

export interface ColorSizeVariantInfo {
  size: string;
  stock: number;
  variantId?: string;
  price?: number;
}

export type ProductWithStock = Product & {
  inStock?: boolean;
  stock?: number;
  sizeStock?: Record<string, number>;
  colorSizeVariants?: Record<string, ColorSizeVariantInfo[]>;
  dbCategoryName?: string;
};

export const DEFAULT_CATALOG_STATE: CatalogQueryState = {
  gender: "all",
  category: "all",
  collection: "all",
  sub: "All",
  sizes: [],
  minPrice: null,
  maxPrice: null,
  inStockOnly: false,
  sort: "featured",
  q: "",
};

const CLOTHING_CATEGORIES: readonly StoreCategory[] = [
  "Garments",
  "Jerseys",
];

const ACCESSORIES_CATEGORIES: readonly StoreCategory[] = [
  "Accessories",
  "Caps",
];

const CATEGORY_SLUG_MAP: Record<string, CatalogCategoryFilter> = {
  all: "all",
  clothing: "clothing",
  sneakers: "sneakers",
  garments: "garments",
  jerseys: "jerseys",
  caps: "caps",
  accessories: "accessories",
  "riding-gear": "riding-gear",
  "riding gear": "riding-gear",
  riding: "riding-gear",
  "biking-gear": "riding-gear",
  biking: "riding-gear",
};

const GENDER_SLUG_MAP: Record<string, CatalogGenderFilter> = {
  all: "all",
  men: "men",
  women: "women",
  unisex: "unisex",
};

const CLOTHING_SIZE_ORDER = ["XS", "S", "M", "L", "XL", "XXL", "XXXL"];

const HIDDEN_COLOR_NAMES = new Set([
  "",
  "standard / no color",
  "no color",
  "default",
  "standard",
  "multi / zebra",
  "multi / pattern",
  "multi",
]);

/**
 * Returns true when a color label represents a single/default/patterned item
 * that should NOT display a color dot or color switcher on the storefront.
 */
export function isHiddenColorName(color?: string | null): boolean {
  if (!color) return true;
  return HIDDEN_COLOR_NAMES.has(color.trim().toLowerCase());
}

/**
 * Storefront color swatches/dots only appear when a product has 2+ colors
 * and at least one of them is a real named color (not hidden/default/multi).
 */
export function hasVisibleColorSwatches(
  colors: readonly { name: string }[]
): boolean {
  if (colors.length <= 1) return false;
  return colors.some((c) => !isHiddenColorName(c.name));
}

/**
 * Future DB/Prisma adapter entry point.
 * Swap this implementation for a Prisma/API query without touching UI components.
 */
export function getCatalogProducts(): Product[] {
  return PRODUCTS;
}

export function isProductInStock(product: Product): boolean {
  const candidate = product as ProductWithStock;
  if (candidate.inStock === false) return false;
  if (typeof candidate.stock === "number" && candidate.stock <= 0) return false;
  return true;
}

export function isNewArrivalProduct(product: Product): boolean {
  return Boolean(product.badge?.toLowerCase().includes("new"));
}

export function isSaleProduct(product: Product): boolean {
  return Boolean(
    (product.originalPrice && product.originalPrice > product.price) ||
      product.discountLabel
  );
}

export function matchesGenderFilter(
  product: Product,
  gender: CatalogGenderFilter
): boolean {
  if (gender === "all") return true;
  const prodGender = product.gender || "unisex";
  if (gender === "unisex") return prodGender === "unisex";
  // Men & Women both automatically include Unisex (and unset legacy) staples
  return prodGender === gender || prodGender === "unisex";
}

export function getDiscountPercent(product: Product): number | null {
  if (product.originalPrice && product.originalPrice > product.price) {
    return Math.round(
      ((product.originalPrice - product.price) / product.originalPrice) * 100
    );
  }
  if (product.discountLabel) {
    const match = product.discountLabel.match(/(\d+)/);
    if (match) return Number(match[1]);
  }
  return null;
}

export function normalizeCategorySlug(
  input?: string | null
): CatalogCategoryFilter {
  if (!input) return "all";
  const key = input.trim().toLowerCase();
  return CATEGORY_SLUG_MAP[key] ?? "all";
}

export function normalizeGenderSlug(
  input?: string | null
): CatalogGenderFilter {
  if (!input) return "all";
  const key = input.trim().toLowerCase();
  return GENDER_SLUG_MAP[key] ?? "all";
}

export function storeCategoryToFilter(
  category: StoreCategory | null
): CatalogCategoryFilter {
  if (!category) return "all";
  return normalizeCategorySlug(category);
}

export function parseCatalogSearchParams(
  search: string,
  routeCategory?: CatalogCategoryFilter,
  routeCollection?: CatalogCollectionFilter,
  routeGender?: CatalogGenderFilter
): CatalogQueryState {
  const params = new URLSearchParams(search);

  const rawGender = params.get("gender");
  const gender = rawGender
    ? normalizeGenderSlug(rawGender)
    : routeGender ?? "all";

  const rawCategory = params.get("category");
  const category = rawCategory
    ? normalizeCategorySlug(rawCategory)
    : routeCategory ?? "all";

  const rawCollection = params.get("collection")?.trim().toLowerCase();
  const saleParam = params.get("sale")?.trim().toLowerCase();
  let collection: CatalogCollectionFilter = routeCollection ?? "all";
  if (saleParam === "true" || saleParam === "1" || rawCollection === "sale") {
    collection = "sale";
  } else if (
    rawCollection === "new" ||
    rawCollection === "new-collection" ||
    rawCollection === "new-arrivals"
  ) {
    collection = "new";
  }

  const sub =
    params.get("sub")?.trim() || params.get("brand")?.trim() || "All";

  const sizesParam = params.get("sizes")?.trim();
  const sizes = sizesParam
    ? sizesParam
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean)
    : [];

  const minRaw = params.get("min");
  const maxRaw = params.get("max");
  const minPrice =
    minRaw && !Number.isNaN(Number(minRaw)) ? Number(minRaw) : null;
  const maxPrice =
    maxRaw && !Number.isNaN(Number(maxRaw)) ? Number(maxRaw) : null;

  const inStockOnly =
    params.get("inStock") === "1" || params.get("inStock") === "true";

  const rawSort = params.get("sort")?.trim().toLowerCase();
  const sort: CatalogSortOption =
    rawSort === "newest" ||
    rawSort === "price-asc" ||
    rawSort === "price-desc" ||
    rawSort === "featured"
      ? rawSort
      : "featured";

  const q = params.get("q")?.trim() ?? "";

  return {
    gender,
    category,
    collection,
    sub,
    sizes,
    minPrice,
    maxPrice,
    inStockOnly,
    sort,
    q,
  };
}

export function buildCatalogQueryString(
  state: CatalogQueryState,
  routeCategory?: CatalogCategoryFilter,
  routeGender?: CatalogGenderFilter
): string {
  const params = new URLSearchParams();

  if (state.gender !== "all" && state.gender !== routeGender) {
    params.set("gender", state.gender);
  }
  if (state.category !== "all" && state.category !== routeCategory) {
    params.set("category", state.category);
  }
  if (state.collection === "sale") {
    params.set("sale", "true");
  } else if (state.collection === "new") {
    params.set("collection", "new");
  }
  if (state.sub && state.sub !== "All") {
    params.set("sub", state.sub);
  }
  if (state.sizes.length > 0) {
    params.set("sizes", state.sizes.join(","));
  }
  if (state.minPrice !== null) {
    params.set("min", String(state.minPrice));
  }
  if (state.maxPrice !== null) {
    params.set("max", String(state.maxPrice));
  }
  if (state.inStockOnly) {
    params.set("inStock", "1");
  }
  if (state.sort !== "featured") {
    params.set("sort", state.sort);
  }
  if (state.q.trim()) {
    params.set("q", state.q.trim());
  }

  const query = params.toString();
  return query ? `?${query}` : "";
}

export function matchesCategoryFilter(
  product: Product,
  category: CatalogCategoryFilter
): boolean {
  if (category === "all") return true;
  if (category === "clothing") {
    return CLOTHING_CATEGORIES.includes(product.category);
  }
  if (category === "accessories") {
    return ACCESSORIES_CATEGORIES.includes(product.category);
  }
  if (category === "riding-gear") {
    return (
      product.category === "Riding Gear" ||
      product.subCategory.toLowerCase().includes("riding") ||
      product.subCategory.toLowerCase().includes("biking")
    );
  }
  return product.category.toLowerCase() === category;
}

export function filterAndSortCatalog(
  products: Product[],
  state: CatalogQueryState
): Product[] {
  const query = state.q.trim().toLowerCase();

  const filtered = products.filter((product) => {
    if (!matchesGenderFilter(product, state.gender)) {
      return false;
    }

    if (!matchesCategoryFilter(product, state.category)) {
      return false;
    }

    if (state.collection === "new" && !isNewArrivalProduct(product)) {
      return false;
    }

    if (state.collection === "sale" && !isSaleProduct(product)) {
      return false;
    }

    if (
      state.sub !== "All" &&
      product.subCategory.toLowerCase() !== state.sub.toLowerCase()
    ) {
      return false;
    }

    if (
      state.sizes.length > 0 &&
      !state.sizes.some((sz) => product.sizes.includes(sz))
    ) {
      return false;
    }

    if (state.minPrice !== null && product.price < state.minPrice) {
      return false;
    }

    if (state.maxPrice !== null && product.price > state.maxPrice) {
      return false;
    }

    if (state.inStockOnly && !isProductInStock(product)) {
      return false;
    }

    if (query) {
      const haystack =
        `${product.name} ${product.category} ${product.subCategory} ${product.gender} ${product.badge ?? ""}`.toLowerCase();
      if (!haystack.includes(query)) {
        return false;
      }
    }

    return true;
  });

  if (state.sort === "price-asc") {
    return [...filtered].sort((a, b) => a.price - b.price);
  }
  if (state.sort === "price-desc") {
    return [...filtered].sort((a, b) => b.price - a.price);
  }
  if (state.sort === "newest") {
    return [...filtered].sort((a, b) => {
      const aNew = isNewArrivalProduct(a) ? 1 : 0;
      const bNew = isNewArrivalProduct(b) ? 1 : 0;
      return bNew - aNew;
    });
  }

  return filtered;
}

export function getAvailableSizes(products: Product[]): {
  clothing: string[];
  sneakers: string[];
  other: string[];
} {
  const set = new Set<string>();
  for (const p of products) {
    for (const s of p.sizes) {
      set.add(s);
    }
  }

  const clothing: string[] = [];
  const sneakers: string[] = [];
  const other: string[] = [];

  for (const s of set) {
    if (CLOTHING_SIZE_ORDER.includes(s)) {
      clothing.push(s);
    } else if (/^\d+$/.test(s)) {
      sneakers.push(s);
    } else {
      other.push(s);
    }
  }

  clothing.sort(
    (a, b) => CLOTHING_SIZE_ORDER.indexOf(a) - CLOTHING_SIZE_ORDER.indexOf(b)
  );
  sneakers.sort((a, b) => Number(a) - Number(b));

  return { clothing, sneakers, other };
}

export function getAvailableSubCategories(
  products: Product[],
  category: CatalogCategoryFilter,
  gender: CatalogGenderFilter = "all"
): string[] {
  const subs = new Set<string>();
  for (const product of products) {
    if (
      matchesGenderFilter(product, gender) &&
      matchesCategoryFilter(product, category)
    ) {
      subs.add(product.subCategory);
    }
  }
  return Array.from(subs);
}

export function getCatalogTitle(state: CatalogQueryState): string {
  if (state.q.trim()) {
    return `SEARCH: ${state.q.trim().toUpperCase()}`;
  }
  if (state.collection === "sale") {
    if (state.gender === "men") return "MEN'S SALE";
    if (state.gender === "women") return "WOMEN'S SALE";
    if (state.category === "sneakers") return "SNEAKERS SALE";
    return "SALE";
  }
  if (state.collection === "new") {
    if (state.gender === "men") return "MEN'S NEW ARRIVALS";
    if (state.gender === "women") return "WOMEN'S NEW ARRIVALS";
    return "NEW ARRIVALS";
  }
  if (state.gender === "men") {
    if (state.category === "sneakers") return "MEN'S SNEAKERS";
    if (state.category === "clothing" || state.category === "garments") {
      return "MEN'S CLOTHING";
    }
    if (state.category === "jerseys") return "MEN'S JERSEYS";
    if (state.category === "riding-gear") return "MEN'S RIDING GEAR";
    if (state.category === "accessories" || state.category === "caps") {
      return "MEN'S ACCESSORIES";
    }
    return "MEN'S COLLECTION";
  }
  if (state.gender === "women") {
    if (state.category === "sneakers") return "WOMEN'S SNEAKERS";
    if (state.category === "clothing" || state.category === "garments") {
      return "WOMEN'S CLOTHING";
    }
    if (state.category === "jerseys") return "WOMEN'S JERSEYS";
    if (state.category === "riding-gear") return "WOMEN'S RIDING GEAR";
    if (state.category === "accessories" || state.category === "caps") {
      return "WOMEN'S ACCESSORIES";
    }
    return "WOMEN'S COLLECTION";
  }
  if (state.gender === "unisex") {
    return "UNISEX COLLECTION";
  }
  switch (state.category) {
    case "clothing":
      return "CLOTHING";
    case "sneakers":
      return "SNEAKERS";
    case "garments":
      return "GARMENTS";
    case "jerseys":
      return "JERSEYS";
    case "caps":
      return "CAPS";
    case "accessories":
      return "ACCESSORIES";
    case "riding-gear":
      return "RIDING GEAR";
    default:
      return "ALL PRODUCTS";
  }
}

function sneakerToProduct(sneaker: SneakerItem): Product {
  return {
    id: sneaker.id,
    slug: sneaker.id,
    name: sneaker.name,
    category: "Sneakers",
    subCategory: sneaker.brand,
    gender: "unisex",
    badge: sneaker.badge === "NEW DROP" ? "New Arrival" : sneaker.badge,
    rating: 4.9,
    reviewCount: 48,
    price: sneaker.price,
    shortDescription: `Curated 1:1 master-grade ${sneaker.brand} silhouette cleared by DREEVV 3-point quality inspection.`,
    colors: [
      {
        name: "Studio Edition",
        hex: "#111111",
        images: [sneaker.primaryImage, sneaker.hoverImage].filter(Boolean),
      },
    ],
    sizes: [...sneaker.sizes],
    tabs: {
      details: {
        summary: `Hand-inspected ${sneaker.name} from our curated ${sneaker.brand} rotation.`,
        highlights: [
          "3-point studio quality inspection prior to dispatch",
          "True-to-size EU calibration with cushioned midsole",
          "Double-boxed protective packaging",
        ],
      },
      materials: [
        "Premium upper construction with reinforced stitching",
        "High-traction rubber outsole",
        "Breathable textile lining",
      ],
      sizeAndFit: [
        "Fits true to standard EU sizing",
        "Half sizes recommended to size up for a relaxed fit",
      ],
      shippingAndReturns: [
        "Inside Khulna: Same-day / 24-hour express courier delivery",
        "Outside Khulna (Nationwide Bangladesh): 48–72 hours via tracked courier",
        "7-day hassle-free size exchange at our Khulna showroom or via courier",
      ],
      detailImage: sneaker.hoverImage || sneaker.primaryImage,
    },
  };
}

/**
 * Unified slug lookup across both `products.ts` and `sneakers.ts`.
 * Swap for a Prisma `findUnique({ where: { slug } })` later with zero UI changes.
 */
export function getProductBySlug(slug: string): Product | null {
  const normalized = slug.trim().toLowerCase();
  const fromProducts = PRODUCTS.find((p) => p.slug.toLowerCase() === normalized);
  if (fromProducts) return fromProducts;

  const fromSneakers = CURATED_SNEAKERS.find(
    (s) => s.id.toLowerCase() === normalized
  );
  if (fromSneakers) return sneakerToProduct(fromSneakers);

  return null;
}

export function getAllCatalogSlugs(): string[] {
  const slugs = new Set<string>();
  for (const p of PRODUCTS) slugs.add(p.slug);
  for (const s of CURATED_SNEAKERS) slugs.add(s.id);
  return Array.from(slugs);
}

/**
 * Related products matching category/gender, excluding the current product.
 */
export function getRelatedProducts(product: Product, count = 4): Product[] {
  const sameCategoryAndGender = PRODUCTS.filter(
    (p) =>
      p.id !== product.id &&
      p.category === product.category &&
      (p.gender === product.gender || p.gender === "unisex")
  );
  const sameCategory = PRODUCTS.filter(
    (p) =>
      p.id !== product.id &&
      p.category === product.category &&
      !sameCategoryAndGender.some((m) => m.id === p.id)
  );
  const fallback = PRODUCTS.filter(
    (p) =>
      p.id !== product.id &&
      !sameCategoryAndGender.some((m) => m.id === p.id) &&
      !sameCategory.some((m) => m.id === p.id)
  );

  return [...sameCategoryAndGender, ...sameCategory, ...fallback].slice(
    0,
    count
  );
}

/**
 * Deterministic variant stock helper (DB/Prisma ready).
 * Reads `product.sizeStock[size]` when provided by DB; otherwise returns realistic demo stock.
 */
export function getSizeStock(product: Product, size: string): number {
  const candidate = product as ProductWithStock;
  if (candidate.inStock === false) return 0;
  if (candidate.sizeStock && typeof candidate.sizeStock[size] === "number") {
    return candidate.sizeStock[size];
  }
  if (product.sizes.length === 1) return 8;
  // Deterministic low-stock / out-of-stock feel for realistic variant UX
  const idx = product.sizes.indexOf(size);
  if (idx === product.sizes.length - 1 && product.sizes.length >= 5) return 2;
  if (idx === 0 && product.id.endsWith("2")) return 0;
  return 6;
}
