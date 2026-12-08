import { PRODUCTS, type Product } from "@/src/data/products";

export interface LookItemConfig {
  id: string;
  productSlug: string;
  fallbackTitle: string;
  fallbackCategory: string;
  fallbackPrice: number;
  /** Horizontal hotspot coordinate in % (0–100) relative to the model image */
  hotspot_x: number;
  /** Vertical hotspot coordinate in % (0–100) relative to the model image */
  hotspot_y: number;
  /** Auto-zoom magnification scale when inspecting this piece */
  zoomScale: number;
}

export interface LookbookEntry {
  id: string;
  filename: string;
  title: string;
  bgWord: string;
  bgTint: string;
  glowColor: string;
  /** Local transparent PNG cutout path inside `public/images/looks/` */
  avatarSrc: string;
  bundleDiscountPercent: number;
  items: readonly LookItemConfig[];
}

export interface ResolvedLookItem extends LookItemConfig {
  title: string;
  category: string;
  price: number;
  image: string;
  colorName?: string;
  sizes: string[];
  inStock: boolean;
  productHref: string;
}

type ProductWithOptionalStock = Product & {
  inStock?: boolean;
  stock?: number;
};

/**
 * 5 Curated Signature Runway Looks for DREEVV "Shop the Fit".
 * Drop transparent PNG full-body cutouts into `public/images/looks/look-1.png` .. `look-5.png`.
 */
export const LOOKS_DATA: readonly LookbookEntry[] = [
  {
    id: "look-1",
    filename: "look-1.png",
    title: "Look 01 — Street",
    bgWord: "street",
    bgTint: "#FAF4F4",
    glowColor: "rgba(225, 29, 46, 0.11)",
    avatarSrc: "/images/looks/look-1.png",
    bundleDiscountPercent: 10,
    items: [
      {
        id: "look-1-cap",
        productSlug: "structured-6-panel-twill-cap",
        fallbackTitle: "Dreevv 6-Panel Brushed Twill Cap",
        fallbackCategory: "Caps",
        fallbackPrice: 990,
        hotspot_x: 50,
        hotspot_y: 12,
        zoomScale: 2.3,
      },
      {
        id: "look-1-hoodie",
        productSlug: "dreevv-480gsm-boxy-hoodie",
        fallbackTitle: "Dreevv 480GSM Heavyweight Boxy Hoodie",
        fallbackCategory: "Garments",
        fallbackPrice: 2890,
        hotspot_x: 50,
        hotspot_y: 35,
        zoomScale: 2.1,
      },
      {
        id: "look-1-pants",
        productSlug: "wide-leg-piped-track-pants",
        fallbackTitle: "Wide-Leg Architectural Track Pants",
        fallbackCategory: "Garments",
        fallbackPrice: 2290,
        hotspot_x: 50,
        hotspot_y: 63,
        zoomScale: 2.15,
      },
      {
        id: "look-1-sneaker",
        productSlug: "adidas-handball-spezial-suede",
        fallbackTitle: "Adidas Handball Spezial Suede",
        fallbackCategory: "Sneakers",
        fallbackPrice: 4490,
        hotspot_x: 49,
        hotspot_y: 89,
        zoomScale: 2.4,
      },
    ],
  },
  {
    id: "look-2",
    filename: "look-2.png",
    title: "Look 02 — Jersey",
    bgWord: "jersey",
    bgTint: "#F7EFEF",
    glowColor: "rgba(200, 16, 46, 0.12)",
    avatarSrc: "/images/looks/look-2.png",
    bundleDiscountPercent: 10,
    items: [
      {
        id: "look-2-jersey",
        productSlug: "real-madrid-home-player-issue-jersey",
        fallbackTitle: "Real Madrid Home Player Issue Jersey",
        fallbackCategory: "Football Jerseys",
        fallbackPrice: 1890,
        hotspot_x: 50,
        hotspot_y: 34,
        zoomScale: 2.15,
      },
      {
        id: "look-2-pants",
        productSlug: "wide-leg-piped-track-pants",
        fallbackTitle: "Wide-Leg Architectural Track Pants",
        fallbackCategory: "Garments",
        fallbackPrice: 2290,
        hotspot_x: 50,
        hotspot_y: 63,
        zoomScale: 2.1,
      },
      {
        id: "look-2-sneaker",
        productSlug: "adidas-samba-og-leather",
        fallbackTitle: "Adidas Samba OG Full-Grain",
        fallbackCategory: "Sneakers",
        fallbackPrice: 4390,
        hotspot_x: 49,
        hotspot_y: 89,
        zoomScale: 2.4,
      },
      {
        id: "look-2-bag",
        productSlug: "cordura-modular-crossbody-bag",
        fallbackTitle: "Cordura Ballistic Crossbody Bag",
        fallbackCategory: "Accessories",
        fallbackPrice: 1790,
        hotspot_x: 55,
        hotspot_y: 47,
        zoomScale: 2.35,
      },
    ],
  },
  {
    id: "look-3",
    filename: "look-3.png",
    title: "Look 03 — Drip",
    bgWord: "drip",
    bgTint: "#FBF2F2",
    glowColor: "rgba(225, 29, 46, 0.10)",
    avatarSrc: "/images/looks/look-3.png",
    bundleDiscountPercent: 10,
    items: [
      {
        id: "look-3-jacket",
        productSlug: "matte-nylon-coach-track-jacket",
        fallbackTitle: "Technical Matte Nylon Track Jacket",
        fallbackCategory: "Garments",
        fallbackPrice: 3490,
        hotspot_x: 50,
        hotspot_y: 35,
        zoomScale: 2.1,
      },
      {
        id: "look-3-belt",
        productSlug: "matte-alloy-tactical-webbing-belt",
        fallbackTitle: "Quick-Release Heavy Webbing Belt",
        fallbackCategory: "Accessories",
        fallbackPrice: 1090,
        hotspot_x: 50,
        hotspot_y: 53,
        zoomScale: 2.35,
      },
      {
        id: "look-3-sneaker",
        productSlug: "new-balance-9060-sea-salt",
        fallbackTitle: "New Balance 9060 Sculpted Runner",
        fallbackCategory: "Sneakers",
        fallbackPrice: 5490,
        hotspot_x: 49,
        hotspot_y: 89,
        zoomScale: 2.4,
      },
      {
        id: "look-3-beanie",
        productSlug: "ribbed-fisherman-cuff-beanie",
        fallbackTitle: "Heavy Ribbed Fisherman Beanie",
        fallbackCategory: "Caps",
        fallbackPrice: 890,
        hotspot_x: 50,
        hotspot_y: 11,
        zoomScale: 2.3,
      },
    ],
  },
  {
    id: "look-4",
    filename: "look-4.png",
    title: "Look 04 — Core",
    bgWord: "core",
    bgTint: "#F6EDED",
    glowColor: "rgba(190, 18, 42, 0.11)",
    avatarSrc: "/images/looks/look-4.png",
    bundleDiscountPercent: 10,
    items: [
      {
        id: "look-4-tee",
        productSlug: "dreevv-280gsm-drop-shoulder-tee",
        fallbackTitle: "Dreevv 280GSM Drop-Shoulder Tee",
        fallbackCategory: "Garments",
        fallbackPrice: 1390,
        hotspot_x: 50,
        hotspot_y: 34,
        zoomScale: 2.15,
      },
      {
        id: "look-4-pants",
        productSlug: "wide-leg-piped-track-pants",
        fallbackTitle: "Wide-Leg Architectural Track Pants",
        fallbackCategory: "Garments",
        fallbackPrice: 2290,
        hotspot_x: 50,
        hotspot_y: 63,
        zoomScale: 2.1,
      },
      {
        id: "look-4-sneaker",
        productSlug: "nike-dunk-low-retro-panda",
        fallbackTitle: "Nike Dunk Low Retro Monochrome",
        fallbackCategory: "Sneakers",
        fallbackPrice: 4690,
        hotspot_x: 49,
        hotspot_y: 89,
        zoomScale: 2.4,
      },
      {
        id: "look-4-cap",
        productSlug: "archival-fitted-flat-brim-cap",
        fallbackTitle: "Archival Structured Fitted Cap",
        fallbackCategory: "Caps",
        fallbackPrice: 1290,
        hotspot_x: 50,
        hotspot_y: 12,
        zoomScale: 2.3,
      },
    ],
  },
  {
    id: "look-5",
    filename: "look-5.png",
    title: "Look 05 — Matchday",
    bgWord: "matchday",
    bgTint: "#F9F1F0",
    glowColor: "rgba(225, 29, 46, 0.10)",
    avatarSrc: "/images/looks/look-5.png",
    bundleDiscountPercent: 10,
    items: [
      {
        id: "look-5-jersey",
        productSlug: "arsenal-retro-long-sleeve-classic-jersey",
        fallbackTitle: "Arsenal Heritage Retro Club Jersey",
        fallbackCategory: "Football Jerseys",
        fallbackPrice: 2090,
        hotspot_x: 50,
        hotspot_y: 35,
        zoomScale: 2.15,
      },
      {
        id: "look-5-pants",
        productSlug: "wide-leg-piped-track-pants",
        fallbackTitle: "Wide-Leg Architectural Track Pants",
        fallbackCategory: "Garments",
        fallbackPrice: 2290,
        hotspot_x: 50,
        hotspot_y: 64,
        zoomScale: 2.1,
      },
      {
        id: "look-5-sneaker",
        productSlug: "air-force-1-07-triple-white",
        fallbackTitle: "Court Force '07 Crisp Leather",
        fallbackCategory: "Sneakers",
        fallbackPrice: 4190,
        hotspot_x: 49,
        hotspot_y: 89,
        zoomScale: 2.4,
      },
      {
        id: "look-5-socks",
        productSlug: "dreevv-heavy-rib-crew-socks-3pack",
        fallbackTitle: "Dreevv Cushioned Rib Crew Socks (3-Pack)",
        fallbackCategory: "Accessories",
        fallbackPrice: 790,
        hotspot_x: 51,
        hotspot_y: 78,
        zoomScale: 2.35,
      },
    ],
  },
];

/**
 * Resolves a static look item against the live `PRODUCTS` catalog by slug/id.
 * Never throws or hides missing/out-of-stock pieces—returns `inStock: false` cleanly.
 */
export function resolveLookItem(item: LookItemConfig): ResolvedLookItem {
  const matched = PRODUCTS.find(
    (p) => p.slug === item.productSlug || p.id === item.productSlug
  ) as ProductWithOptionalStock | undefined;

  if (!matched) {
    return {
      ...item,
      title: item.fallbackTitle,
      category: item.fallbackCategory,
      price: item.fallbackPrice,
      image: "",
      sizes: ["One Size"],
      inStock: false,
      productHref: "/shop",
    };
  }

  const isOutOfStock =
    matched.inStock === false ||
    (typeof matched.stock === "number" && matched.stock <= 0);

  return {
    ...item,
    title: matched.name,
    category:
      matched.category === "Jerseys" ? "Football Jerseys" : matched.category,
    price: matched.price,
    image: matched.colors[0]?.images[0] ?? "",
    colorName: matched.colors[0]?.name,
    sizes: matched.sizes.length > 0 ? matched.sizes : ["One Size"],
    inStock: !isOutOfStock,
    productHref: `/product/${matched.slug}`,
  };
}

export function resolveLookItems(look: LookbookEntry): ResolvedLookItem[] {
  return look.items.map(resolveLookItem);
}

export function getLookBundleTotals(
  items: ResolvedLookItem[],
  discountPercent: number
) {
  const inStockItems = items.filter((item) => item.inStock);
  const originalSubtotal = inStockItems.reduce(
    (sum, item) => sum + item.price,
    0
  );
  const discountedTotal = Math.round(
    originalSubtotal * (1 - discountPercent / 100)
  );

  return {
    inStockItems,
    originalSubtotal,
    discountedTotal,
  };
}
