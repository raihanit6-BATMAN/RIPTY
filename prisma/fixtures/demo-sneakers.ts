export type SneakerBrand = "Nike" | "Adidas" | "New Balance" | "Jordan";

export type SneakerSize = "40" | "41" | "42" | "43" | "44" | "45";

export interface SneakerItem {
  id: string;
  name: string;
  brand: SneakerBrand;
  price: number;
  badge?: "1:1 TOP TIER" | "NEW DROP" | "BESTSELLER";
  /**
   * Side-profile studio shot.
   * Swap locally anytime: place file in `public/images/sneakers/` and set `/images/sneakers/<file>.png`
   */
  primaryImage: string;
  /**
   * Top-down, sole, or alternate angle shot.
   * Swap locally anytime: place file in `public/images/sneakers/` and set `/images/sneakers/<file>-alt.png`
   */
  hoverImage: string;
  sizes: readonly SneakerSize[];
}

export interface SpotlightSpecHotspot {
  id: string;
  label: string;
  detail: string;
  /** Percentage coordinates relative to the interactive 360° studio stage */
  xPercent: number;
  yPercent: number;
  align: "left" | "right";
}

export interface SpotlightSneakerConfig {
  id: string;
  name: string;
  editionLabel: string;
  brand: SneakerBrand;
  price: number;
  defaultSize: SneakerSize;
  /**
   * Multi-angle / 360° frame sequence.
   * HOW TO DROP IN A REAL MULTI-FRAME 360° SEQUENCE:
   * 1. Place sequential frames in `public/images/spotlight-360/` (e.g. `frame-01.webp` ... `frame-36.webp`).
   * 2. Replace `frames360` below with:
   *    Array.from({ length: 36 }, (_, i) => ({
   *      src: `/images/spotlight-360/frame-${String(i + 1).padStart(2, "0")}.webp`,
   *      angleLabel: `${i * 10}° Studio Angle`,
   *    }))
   */
  frames360: readonly {
    src: string;
    angleLabel: string;
  }[];
  hotspots: readonly SpotlightSpecHotspot[];
}

export const SNEAKER_BRAND_FILTERS = [
  "All",
  "Nike",
  "Adidas",
  "New Balance",
  "Jordan",
] as const;

export type SneakerBrandFilter = (typeof SNEAKER_BRAND_FILTERS)[number];

const STANDARD_EU_SIZES: readonly SneakerSize[] = [
  "40",
  "41",
  "42",
  "43",
  "44",
  "45",
];

/**
 * 8 Curated Flagship Sneakers across Nike, Adidas, New Balance, and Jordan.
 * Strictly NO color swatches or color options — each entry represents one curated 1:1 silhouette.
 */
export const CURATED_SNEAKERS: readonly SneakerItem[] = [
  {
    id: "adidas-handball-spezial",
    name: "Adidas Handball Spezial",
    brand: "Adidas",
    price: 145,
    badge: "1:1 TOP TIER",
    // Local swap example: "/images/sneakers/handball-spezial-side.jpg"
    primaryImage:
      "https://images.unsplash.com/photo-1608231387042-66d1773070a5?auto=format&fit=crop&w=1000&q=85",
    // Local swap example: "/images/sneakers/handball-spezial-top.jpg"
    hoverImage:
      "https://images.unsplash.com/photo-1587563871167-1ee9c731aefb?auto=format&fit=crop&w=1000&q=85",
    sizes: STANDARD_EU_SIZES,
  },
  {
    id: "new-balance-9060",
    name: "New Balance 9060",
    brand: "New Balance",
    price: 165,
    badge: "BESTSELLER",
    // Local swap example: "/images/sneakers/nb-9060-side.jpg"
    primaryImage:
      "https://images.unsplash.com/photo-1539185441755-769473a23570?auto=format&fit=crop&w=1000&q=85",
    // Local swap example: "/images/sneakers/nb-9060-sole.jpg"
    hoverImage:
      "https://images.unsplash.com/photo-1551107696-a4b0c5a0d9a2?auto=format&fit=crop&w=1000&q=85",
    sizes: STANDARD_EU_SIZES,
  },
  {
    id: "nike-dunk-low-retro",
    name: "Nike Dunk Low Retro",
    brand: "Nike",
    price: 140,
    badge: "1:1 TOP TIER",
    // Local swap example: "/images/sneakers/nike-dunk-low-side.jpg"
    primaryImage:
      "https://images.unsplash.com/photo-1595950653106-6c9ebd614d3a?auto=format&fit=crop&w=1000&q=85",
    // Local swap example: "/images/sneakers/nike-dunk-low-angle.jpg"
    hoverImage:
      "https://images.unsplash.com/photo-1600269452121-4f2416e55c28?auto=format&fit=crop&w=1000&q=85",
    sizes: STANDARD_EU_SIZES,
  },
  {
    id: "air-jordan-4-retro",
    name: "Air Jordan 4 Retro",
    brand: "Jordan",
    price: 178,
    badge: "NEW DROP",
    // Local swap example: "/images/sneakers/jordan-4-retro-side.jpg"
    primaryImage:
      "https://images.unsplash.com/photo-1552346154-21d32810aba3?auto=format&fit=crop&w=1000&q=85",
    // Local swap example: "/images/sneakers/jordan-4-retro-heel.jpg"
    hoverImage:
      "https://images.unsplash.com/photo-1597045566677-8cf032ed6634?auto=format&fit=crop&w=1000&q=85",
    sizes: STANDARD_EU_SIZES,
  },
  {
    id: "adidas-samba-og",
    name: "Adidas Samba OG",
    brand: "Adidas",
    price: 138,
    badge: "BESTSELLER",
    // Local swap example: "/images/sneakers/adidas-samba-og-side.jpg"
    primaryImage:
      "https://images.unsplash.com/photo-1600185365926-3a2ce3cdb9eb?auto=format&fit=crop&w=1000&q=85",
    // Local swap example: "/images/sneakers/adidas-samba-og-top.jpg"
    hoverImage:
      "https://images.unsplash.com/photo-1560769629-975ec94e6a86?auto=format&fit=crop&w=1000&q=85",
    sizes: STANDARD_EU_SIZES,
  },
  {
    id: "new-balance-2002r",
    name: "New Balance 2002R",
    brand: "New Balance",
    price: 158,
    badge: "1:1 TOP TIER",
    // Local swap example: "/images/sneakers/nb-2002r-side.jpg"
    primaryImage:
      "https://images.unsplash.com/photo-1606107557195-0e29a4b5b4aa?auto=format&fit=crop&w=1000&q=85",
    // Local swap example: "/images/sneakers/nb-2002r-quarter.jpg"
    hoverImage:
      "https://images.unsplash.com/photo-1584735175315-9d5df23860e6?auto=format&fit=crop&w=1000&q=85",
    sizes: STANDARD_EU_SIZES,
  },
  {
    id: "nike-air-force-1-07",
    name: "Nike Air Force 1 '07",
    brand: "Nike",
    price: 132,
    // Local swap example: "/images/sneakers/af1-07-side.jpg"
    primaryImage:
      "https://images.unsplash.com/photo-1549298916-b41d501d3772?auto=format&fit=crop&w=1000&q=85",
    // Local swap example: "/images/sneakers/af1-07-sole.jpg"
    hoverImage:
      "https://images.unsplash.com/photo-1605348532760-6753d2c43329?auto=format&fit=crop&w=1000&q=85",
    sizes: STANDARD_EU_SIZES,
  },
  {
    id: "jordan-1-low-og",
    name: "Jordan 1 Low",
    brand: "Jordan",
    price: 152,
    badge: "NEW DROP",
    // Local swap example: "/images/sneakers/jordan-1-low-side.jpg"
    primaryImage:
      "https://images.unsplash.com/photo-1579338559194-a162d19bf842?auto=format&fit=crop&w=1000&q=85",
    // Local swap example: "/images/sneakers/jordan-1-low-angle.jpg"
    hoverImage:
      "https://images.unsplash.com/photo-1514989940723-e8e51635b782?auto=format&fit=crop&w=1000&q=85",
    sizes: STANDARD_EU_SIZES,
  },
];

export const SPOTLIGHT_SNEAKER: SpotlightSneakerConfig = {
  id: "adidas-handball-spezial-master",
  name: "Adidas Handball Spezial — 1:1 Master Edition",
  editionLabel: "FLAGSHIP SILHOUETTE · 1:1 MASTER EDITION",
  brand: "Adidas",
  price: 145,
  defaultSize: "42",
  frames360: [
    {
      src: "https://images.unsplash.com/photo-1608231387042-66d1773070a5?auto=format&fit=crop&w=1600&q=85",
      angleLabel: "Lateral Profile",
    },
    {
      src: "https://images.unsplash.com/photo-1600185365926-3a2ce3cdb9eb?auto=format&fit=crop&w=1600&q=85",
      angleLabel: "Three-Quarter Toe",
    },
    {
      src: "https://images.unsplash.com/photo-1587563871167-1ee9c731aefb?auto=format&fit=crop&w=1600&q=85",
      angleLabel: "Medial & Collar",
    },
    {
      src: "https://images.unsplash.com/photo-1560769629-975ec94e6a86?auto=format&fit=crop&w=1600&q=85",
      angleLabel: "Gum Sole & Last",
    },
  ],
  hotspots: [
    {
      id: "suede-upper",
      label: "Premium Suede Upper",
      detail: "Heavy-nap brushed calfskin suede with double-stitched T-toe overlay.",
      xPercent: 27,
      yPercent: 34,
      align: "right",
    },
    {
      id: "tts-fit",
      label: "True-to-Size Fit",
      detail: "Anatomical EU 40–45 last with soft leather heel lining and arch support.",
      xPercent: 73,
      yPercent: 28,
      align: "left",
    },
    {
      id: "gum-sole",
      label: "Gum Cushioned Sole",
      detail: "Vulcanized honey-gum cupsole engineered for all-day street comfort.",
      xPercent: 64,
      yPercent: 76,
      align: "left",
    },
  ],
};
