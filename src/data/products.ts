import type { StoreCategory } from "@/src/config/store";

export interface ProductColorVariant {
  name: string;
  hex: string;
  /** Minimum 4 angles: [0] front/main, [1] hover/2nd angle, [2] side/back, [3] close-up detail */
  images: string[];
}

export interface ProductTabsContent {
  details: {
    summary: string;
    highlights: string[];
  };
  materials: string[];
  sizeAndFit: string[];
  shippingAndReturns: string[];
  detailImage: string;
}

export type ProductGender = "men" | "women" | "unisex";

export interface Product {
  id: string;
  slug: string;
  name: string;
  category: StoreCategory;
  subCategory: string;
  gender: ProductGender;
  badge?: string;
  rating: number;
  reviewCount: number;
  price: number;
  originalPrice?: number;
  discountLabel?: string;
  shortDescription: string;
  colors: ProductColorVariant[];
  sizes: string[];
  tabs: ProductTabsContent;
}
