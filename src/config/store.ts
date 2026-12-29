export type StoreCategory =
  | "Sneakers"
  | "Heels"
  | "Slides"
  | "Boots"
  | "Bags"
  | "Riding Gear"
  | "Accessories"
  | "Garments"
  | "Jerseys"
  | "Caps";

export interface SubCategoryDefinition {
  id: string;
  label: string;
  category: StoreCategory;
  image: string;
}

export interface CategoryDefinition {
  id: StoreCategory;
  slug: string;
  label: string;
  anchor: string;
  defaultSizes: readonly string[];
  subCategories: readonly SubCategoryDefinition[];
}

/**
 * Centralized Store & Currency Configuration.
 * Change `currencySymbol` to `"$"` or `"€"` anytime to update pricing store-wide.
 */
export const STORE_CONFIG = {
  storeName: "DREEVV",
  currencySymbol: "৳",
  business: {
    address: "102/1 Majid Sarani (Beside City Inn Hotel), Shib Bari Mor, Khulna 9100",
    hours: "Daily · 11:30 AM – 9:30 PM",
    phone: "01410-673090",
    email: "dreevvbd@gmail.com",
    instagram: "@dreevv.bd",
  },
  delivery: {
    insideKhulnaFee: 60,
    outsideKhulnaFee: 120,
  },
  categories: [
    {
      id: "Sneakers",
      slug: "sneakers",
      label: "Sneakers",
      anchor: "sneakers",
      defaultSizes: ["40", "41", "42", "43", "44", "45"],
      subCategories: [
        {
          id: "Nike",
          label: "Nike",
          category: "Sneakers",
          image:
            "https://images.unsplash.com/photo-1595950653106-6c9ebd614d3a?auto=format&fit=crop&w=900&q=85",
        },
        {
          id: "Adidas",
          label: "Adidas",
          category: "Sneakers",
          image:
            "https://images.unsplash.com/photo-1608231387042-66d1773070a5?auto=format&fit=crop&w=900&q=85",
        },
        {
          id: "New Balance",
          label: "New Balance",
          category: "Sneakers",
          image:
            "https://images.unsplash.com/photo-1539185441755-769473a23570?auto=format&fit=crop&w=900&q=85",
        },
        {
          id: "Classics",
          label: "Classics",
          category: "Sneakers",
          image:
            "https://images.unsplash.com/photo-1549298916-b41d501d3772?auto=format&fit=crop&w=900&q=85",
        },
      ],
    },
    {
      id: "Garments",
      slug: "garments",
      label: "Garments",
      anchor: "garments",
      defaultSizes: ["S", "M", "L", "XL", "XXL"],
      subCategories: [
        {
          id: "Hoodies",
          label: "Hoodies",
          category: "Garments",
          image:
            "https://images.unsplash.com/photo-1556821840-3a63f95609a7?auto=format&fit=crop&w=900&q=85",
        },
        {
          id: "Oversized Tees",
          label: "Oversized Tees",
          category: "Garments",
          image:
            "https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?auto=format&fit=crop&w=900&q=85",
        },
        {
          id: "Jackets",
          label: "Jackets",
          category: "Garments",
          image:
            "https://images.unsplash.com/photo-1551028719-00167b16eac5?auto=format&fit=crop&w=900&q=85",
        },
        {
          id: "Track Pants",
          label: "Track Pants",
          category: "Garments",
          image:
            "https://images.unsplash.com/photo-1624378439575-d8705ad7ae80?auto=format&fit=crop&w=900&q=85",
        },
      ],
    },
    {
      id: "Jerseys",
      slug: "jerseys",
      label: "Jerseys",
      anchor: "jerseys",
      defaultSizes: ["S", "M", "L", "XL", "XXL"],
      subCategories: [
        {
          id: "Real Madrid",
          label: "Real Madrid",
          category: "Jerseys",
          image:
            "https://images.unsplash.com/photo-1577212017184-80cc0da11082?auto=format&fit=crop&w=900&q=85",
        },
        {
          id: "FC Barcelona",
          label: "FC Barcelona",
          category: "Jerseys",
          image:
            "https://images.unsplash.com/photo-1518091043644-c1d4457512c6?auto=format&fit=crop&w=900&q=85",
        },
        {
          id: "Premier League",
          label: "Premier League",
          category: "Jerseys",
          image:
            "https://images.unsplash.com/photo-1522778119026-d647f0596c20?auto=format&fit=crop&w=900&q=85",
        },
        {
          id: "Retro Classics",
          label: "Retro Classics",
          category: "Jerseys",
          image:
            "https://images.unsplash.com/photo-1551958219-acbc608c6377?auto=format&fit=crop&w=900&q=85",
        },
      ],
    },
    {
      id: "Caps",
      slug: "caps",
      label: "Caps",
      anchor: "caps",
      defaultSizes: ["One Size"],
      subCategories: [
        {
          id: "Fitted",
          label: "Fitted",
          category: "Caps",
          image:
            "https://images.unsplash.com/photo-1588850561407-ed78c282e89b?auto=format&fit=crop&w=900&q=85",
        },
        {
          id: "Baseball",
          label: "Baseball",
          category: "Caps",
          image:
            "https://images.unsplash.com/photo-1534215754734-18e55d13e346?auto=format&fit=crop&w=900&q=85",
        },
        {
          id: "Trucker",
          label: "Trucker",
          category: "Caps",
          image:
            "https://images.unsplash.com/photo-1521369909029-2afed882baee?auto=format&fit=crop&w=900&q=85",
        },
        {
          id: "Beanies",
          label: "Beanies",
          category: "Caps",
          image:
            "https://images.unsplash.com/photo-1576871337622-98d48d1cf531?auto=format&fit=crop&w=900&q=85",
        },
      ],
    },
    {
      id: "Accessories",
      slug: "accessories",
      label: "Accessories",
      anchor: "accessories",
      defaultSizes: ["One Size"],
      subCategories: [
        {
          id: "Crossbody Bags",
          label: "Crossbody Bags",
          category: "Accessories",
          image:
            "https://images.unsplash.com/photo-1548036328-c9fa89d128fa?auto=format&fit=crop&w=900&q=85",
        },
        {
          id: "Crew Socks",
          label: "Crew Socks",
          category: "Accessories",
          image:
            "https://images.unsplash.com/photo-1586350977771-b3b0abd50c82?auto=format&fit=crop&w=900&q=85",
        },
        {
          id: "Webbing Belts",
          label: "Webbing Belts",
          category: "Accessories",
          image:
            "https://images.unsplash.com/photo-1624222247344-550fb60583dc?auto=format&fit=crop&w=900&q=85",
        },
        {
          id: "Care Kits",
          label: "Care Kits",
          category: "Accessories",
          image:
            "https://images.unsplash.com/photo-1600185365926-3a2ce3cdb9eb?auto=format&fit=crop&w=900&q=85",
        },
      ],
    },
    {
      id: "Heels",
      slug: "heels",
      label: "Heels & Women's Footwear",
      anchor: "heels",
      defaultSizes: ["36", "37", "38", "39"],
      subCategories: [
        {
          id: "Stiletto Pumps",
          label: "Stiletto Pumps",
          category: "Heels",
          image: "/images/flagship/card-heels.jpg",
        },
        {
          id: "Heeled Sandals",
          label: "Heeled Sandals",
          category: "Heels",
          image: "/images/flagship/card-heels.jpg",
        },
        {
          id: "Flat Sandals",
          label: "Flat Sandals",
          category: "Heels",
          image: "/images/flagship/card-heels.jpg",
        },
        {
          id: "Ankle Boots",
          label: "Ankle Boots",
          category: "Heels",
          image: "/images/flagship/card-boots.jpg",
        },
      ],
    },
    {
      id: "Slides",
      slug: "slides",
      label: "Slides & Clogs",
      anchor: "slides",
      defaultSizes: ["40", "41", "42", "43", "44"],
      subCategories: [
        {
          id: "Slides",
          label: "Slides",
          category: "Slides",
          image: "/images/flagship/card-slides.jpg",
        },
        {
          id: "Clogs",
          label: "Clogs",
          category: "Slides",
          image: "/images/flagship/card-slides.jpg",
        },
        {
          id: "Mules",
          label: "Mules",
          category: "Slides",
          image: "/images/flagship/card-slides.jpg",
        },
      ],
    },
    {
      id: "Boots",
      slug: "boots",
      label: "Boots",
      anchor: "boots",
      defaultSizes: ["36", "37", "38", "39", "40", "41", "42", "43", "44", "45"],
      subCategories: [
        {
          id: "Chelsea Boots",
          label: "Chelsea Boots",
          category: "Boots",
          image: "/images/flagship/card-boots.jpg",
        },
        {
          id: "Western Boots",
          label: "Western Boots",
          category: "Boots",
          image: "/images/flagship/card-boots.jpg",
        },
        {
          id: "Ankle Boots",
          label: "Ankle Boots",
          category: "Boots",
          image: "/images/flagship/card-boots.jpg",
        },
      ],
    },
    {
      id: "Bags",
      slug: "bags",
      label: "Bags",
      anchor: "bags",
      defaultSizes: ["One Size"],
      subCategories: [
        {
          id: "Side Bags",
          label: "Side Bags",
          category: "Bags",
          image: "/images/flagship/card-bags.jpg",
        },
        {
          id: "Chest Bags",
          label: "Chest Bags",
          category: "Bags",
          image: "/images/flagship/card-bags.jpg",
        },
        {
          id: "Gym & Travel Bags",
          label: "Gym & Travel Bags",
          category: "Bags",
          image: "/images/flagship/card-bags.jpg",
        },
      ],
    },
    {
      id: "Riding Gear",
      slug: "riding-gear",
      label: "Riding Gear",
      anchor: "riding-gear",
      defaultSizes: ["S", "M", "L", "XL", "XXL", "40", "41", "42", "43", "44", "45"],
      subCategories: [
        {
          id: "Riding Jackets",
          label: "Riding Jackets",
          category: "Riding Gear",
          image:
            "https://images.unsplash.com/photo-1551028719-00167b16eac5?auto=format&fit=crop&w=900&q=85",
        },
        {
          id: "Riding Shoes",
          label: "Riding Shoes & Boots",
          category: "Riding Gear",
          image:
            "https://images.unsplash.com/photo-1608256246200-53e635b5b65f?auto=format&fit=crop&w=900&q=85",
        },
        {
          id: "Riding Gloves",
          label: "Riding Gloves & Gear",
          category: "Riding Gear",
          image:
            "https://images.unsplash.com/photo-1558981806-ec527fa84c39?auto=format&fit=crop&w=900&q=85",
        },
      ],
    },
  ] satisfies readonly CategoryDefinition[],
} as const;

export function formatPrice(amount: number): string {
  return `${STORE_CONFIG.currencySymbol}${amount.toLocaleString("en-US")}`;
}

export function getAllSubCategories(): SubCategoryDefinition[] {
  return STORE_CONFIG.categories.flatMap((cat) => [...cat.subCategories]);
}

export function getCategoryBySlug(
  slug: string
): CategoryDefinition | undefined {
  const normalized = slug.trim().toLowerCase();
  return STORE_CONFIG.categories.find((cat) => cat.slug === normalized);
}
