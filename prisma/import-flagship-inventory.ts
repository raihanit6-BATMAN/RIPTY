/**
 * DREEVV Flagship Inventory Import Script (Sanitized CSV + Ladies' Shoes PDF)
 *
 * Usage:
 *   Dry-run (read-only audit, safe default):
 *     npx tsx prisma/import-flagship-inventory.ts --dry-run
 *
 *   Apply to Neon PostgreSQL (creates/upserts categories, products, variants & serial barcodes):
 *     npx tsx prisma/import-flagship-inventory.ts --apply
 *
 *   Optional: also deactivate existing demo products not in this manifest:
 *     npx tsx prisma/import-flagship-inventory.ts --apply --archive-demo
 *
 * Notes:
 * - Excludes 5 non-product logistics memo rows from the raw CSV:
 *   "RIPTY BHAI", "CURIAR 259 KG", "PACKAGING 25 CARTOON...", "riding jacket", "9 box 116 kg..."
 * - Marks 5 incomplete rows (missing price or size/qty) as `isActive: false` drafts.
 * - Preserves repeated size counts (e.g. "40,41,42,42,43,44" => 42 has stock 2).
 */

import { PrismaClient, Gender } from "@prisma/client";

type CategorySlug =
  | "sneakers"
  | "heels"
  | "slides"
  | "boots"
  | "bags"
  | "riding-gear"
  | "accessories"
  | "garments"
  | "jerseys"
  | "caps";

interface RawInventoryRow {
  source: "CSV" | "PDF";
  name: string;
  sizeSpec?: string;
  qty?: number;
  price?: number | null;
  category: CategorySlug;
  gender: Gender;
  brand: string;
  colorLabel?: string;
  draftReason?: string;
}

interface NormalizedProduct {
  slug: string;
  name: string;
  brand: string;
  categorySlug: CategorySlug;
  gender: Gender;
  regularPrice: number;
  isActive: boolean;
  draftReason?: string;
  colorGroups: {
    colorName: string;
    sizeStock: Record<string, number>;
    totalQty: number;
  }[];
  totalUnits: number;
}

const EXCLUDED_MEMO_ROWS = [
  "RIPTY BHAI",
  "CURIAR 259 KG",
  "PACKAGING 25 CARTOON BUT I GIVE 10 FREE SO 15",
  "riding jacket",
  "9 box 116 kg 54 for box",
] as const;

const CATEGORY_META: Record<
  CategorySlug,
  { name: string; tagline: string; sortOrder: number; showOnHomepage: boolean }
> = {
  sneakers: {
    name: "Sneakers",
    tagline: "Master-grade sneakers cleared by 3-point studio QC.",
    sortOrder: 1,
    showOnHomepage: true,
  },
  heels: {
    name: "Heels",
    tagline: "Satin slingbacks, stiletto pumps, heeled sandals & ankle boots.",
    sortOrder: 2,
    showOnHomepage: true,
  },
  slides: {
    name: "Slides",
    tagline: "Sculpted recovery slides, clogs & comfort mules.",
    sortOrder: 3,
    showOnHomepage: true,
  },
  boots: {
    name: "Boots",
    tagline: "Polished Chelsea boots, Western boots & pointed ankle boots.",
    sortOrder: 4,
    showOnHomepage: true,
  },
  bags: {
    name: "Bags",
    tagline: "Designer side bags, technical chest slings, gym & travel duffles.",
    sortOrder: 5,
    showOnHomepage: true,
  },
  "riding-gear": {
    name: "Riding Gear",
    tagline: "Alpinestars Level 2 protective riding jackets & pants.",
    sortOrder: 6,
    showOnHomepage: true,
  },
  accessories: {
    name: "Accessories",
    tagline: "Designer belts, sunglasses & sneaker care cleaners.",
    sortOrder: 7,
    showOnHomepage: true,
  },
  garments: {
    name: "Garments",
    tagline: "480GSM heavyweight boxy fleece, tees & outerwear.",
    sortOrder: 8,
    showOnHomepage: false,
  },
  jerseys: {
    name: "Jerseys",
    tagline: "Matchday player-issue & terrace football kits.",
    sortOrder: 9,
    showOnHomepage: false,
  },
  caps: {
    name: "Caps",
    tagline: "Structured 6-panel twill caps & headwear.",
    sortOrder: 10,
    showOnHomepage: false,
  },
};

// Sanitized rows directly transcribed from user's CSV + Ladies' Shoes PDF
const CLEAN_INVENTORY_ROWS: readonly RawInventoryRow[] = [
  // --- SNEAKERS (CSV) ---
  { source: "CSV", name: 'Jordan x Travis Scott Air Jordan 1 Low OG "Velvet Brown / Dark Mocha"', sizeSpec: "43", qty: 1, price: 6990, category: "sneakers", gender: "UNISEX", brand: "Jordan" },
  { source: "CSV", name: 'Travis Scott x Air Jordan 1 Low "Shy Pink"', sizeSpec: "37,38", qty: 2, price: 8290, category: "sneakers", gender: "WOMEN", brand: "Jordan" },
  { source: "CSV", name: "Travis Scott x Fragment Air Jordan 1 Low OG SP", sizeSpec: "41,43", qty: 2, price: 8290, category: "sneakers", gender: "UNISEX", brand: "Jordan" },
  { source: "CSV", name: 'Air Jordan 1 Low OG SP Travis Scott "Medium Olive"', sizeSpec: "42,43", qty: 2, price: 6990, category: "sneakers", gender: "UNISEX", brand: "Jordan" },
  { source: "CSV", name: 'Jordan 1 Low OG x Travis Scott "Reverse Mocha"', sizeSpec: "41,42,43", qty: 3, price: 6990, category: "sneakers", gender: "UNISEX", brand: "Jordan" },
  { source: "CSV", name: "Jordan 1 Low Travis Black Olive", sizeSpec: "43", qty: 1, price: 6990, category: "sneakers", gender: "UNISEX", brand: "Jordan" },
  { source: "CSV", name: 'Nike Air Yeezy 2 NRG "Solar Red"', sizeSpec: "42", qty: 1, price: 7490, category: "sneakers", gender: "UNISEX", brand: "Nike" },
  { source: "CSV", name: 'Nike Air Yeezy 2 SP "Red October"', sizeSpec: "41", qty: 1, price: 7490, category: "sneakers", gender: "UNISEX", brand: "Nike" },
  { source: "CSV", name: "Balenciaga Track Trainer Dark Green", sizeSpec: "43", qty: 1, price: 11990, category: "sneakers", gender: "UNISEX", brand: "Balenciaga" },
  { source: "CSV", name: "Adidas Yeezy Boost 350 V2 Black", sizeSpec: "42,43", qty: 2, price: 4790, category: "sneakers", gender: "UNISEX", brand: "Adidas" },
  { source: "CSV", name: "Adidas Yeezy Boost 350 V2 Static", sizeSpec: "41,42,43", qty: 3, price: 4790, category: "sneakers", gender: "UNISEX", brand: "Adidas" },
  { source: "CSV", name: "Adidas Yeezy Boost 350 V2 Dazzling Blue", sizeSpec: "42,43", qty: 2, price: 4790, category: "sneakers", gender: "UNISEX", brand: "Adidas" },
  { source: "CSV", name: "New Balance 9060 Black & White", sizeSpec: "43", qty: 1, price: 6290, category: "sneakers", gender: "UNISEX", brand: "New Balance" },
  { source: "CSV", name: 'New Balance 9060 "Moon Daze"', sizeSpec: "41,42,43", qty: 3, price: 6290, category: "sneakers", gender: "UNISEX", brand: "New Balance" },
  { source: "CSV", name: "New Balance 9060 Beef & Broccoli", sizeSpec: "41,43", qty: 2, price: 6290, category: "sneakers", gender: "UNISEX", brand: "New Balance" },
  { source: "CSV", name: 'Adidas Forum Buckle Low Bad Bunny "Last Forum"', sizeSpec: "42", qty: 1, price: 6990, category: "sneakers", gender: "UNISEX", brand: "Adidas" },
  { source: "CSV", name: 'Adidas Bad Bunny x Forum Buckle Low "Back to School"', sizeSpec: "43", qty: 1, price: 6990, category: "sneakers", gender: "UNISEX", brand: "Adidas" },
  { source: "CSV", name: "Adidas x Bad Bunny Forum Buckle Low Brown & Beige", sizeSpec: "42,43", qty: 2, price: 6990, category: "sneakers", gender: "UNISEX", brand: "Adidas" },
  { source: "CSV", name: 'J Balvin x Air Jordan 3 Retro "Rio"', sizeSpec: "41,43", qty: 2, price: 6490, category: "sneakers", gender: "UNISEX", brand: "Jordan" },
  { source: "CSV", name: 'Jordan x A Ma Maniere Air Jordan 3 "Black"', sizeSpec: "43", qty: 1, price: 8990, category: "sneakers", gender: "UNISEX", brand: "Jordan" },
  { source: "CSV", name: "Jordan Jumpman Jack TR Travis Scott Bright Cactus", sizeSpec: "41,42,43,44", qty: 4, price: 8990, category: "sneakers", gender: "UNISEX", brand: "Jordan" },
  { source: "CSV", name: 'Travis Scott x Jordan Jumpman Jack TR "Sail"', sizeSpec: "43", qty: 1, price: 8990, category: "sneakers", gender: "UNISEX", brand: "Jordan" },
  { source: "CSV", name: "Adidas Adizero Adios Pro 4 Dark Silver & Turquoise", sizeSpec: "41,42", qty: 2, price: 4990, category: "sneakers", gender: "UNISEX", brand: "Adidas" },
  { source: "CSV", name: "Converse Chuck Taylor All Star Black", sizeSpec: "41,43", qty: 2, price: 3990, category: "sneakers", gender: "UNISEX", brand: "Converse" },
  { source: "CSV", name: "Converse Chuck 70 High-Top Black", sizeSpec: "41,43,43", qty: 3, price: 3990, category: "sneakers", gender: "UNISEX", brand: "Converse" },
  { source: "CSV", name: "Converse Chuck Taylor All Star High-Top Blue Canvas", sizeSpec: "43", qty: 1, price: 3990, category: "sneakers", gender: "UNISEX", brand: "Converse" },
  { source: "CSV", name: 'Nike SB Dunk Low Pro OG QS "Purple Lobster"', sizeSpec: "42,43", qty: 2, price: 6290, category: "sneakers", gender: "UNISEX", brand: "Nike" },
  { source: "CSV", name: 'Nike SB Dunk Low "Katsuhiro Otomo"', sizeSpec: "43", qty: 1, price: 5990, category: "sneakers", gender: "UNISEX", brand: "Nike" },
  { source: "CSV", name: "Nike Dunk Low Retro Oil Green & Olive Aura", sizeSpec: "41,42,43", qty: 3, price: 6290, category: "sneakers", gender: "UNISEX", brand: "Nike" },
  { source: "CSV", name: "Louis Vuitton by Tyler LV Trainer Green Suede", sizeSpec: "41,42,43", qty: 3, price: 9990, category: "sneakers", gender: "UNISEX", brand: "Louis Vuitton" },
  // Split identical rows merged cleanly: 42,43 + 41 => {41:1, 42:1, 43:1}
  { source: "CSV", name: "Louis Vuitton LV Trainer Light Blue & White", sizeSpec: "42,43", qty: 2, price: 6990, category: "sneakers", gender: "UNISEX", brand: "Louis Vuitton" },
  { source: "CSV", name: "Louis Vuitton LV Trainer Light Blue & White", sizeSpec: "41", qty: 1, price: 6990, category: "sneakers", gender: "UNISEX", brand: "Louis Vuitton" },
  { source: "CSV", name: "Adidas Samba Black", sizeSpec: "40,41,42", qty: 3, price: 3490, category: "sneakers", gender: "UNISEX", brand: "Adidas" },
  { source: "CSV", name: "Adidas Samba White", sizeSpec: "40,42", qty: 2, price: 3490, category: "sneakers", gender: "UNISEX", brand: "Adidas" },
  { source: "CSV", name: "Adidas Samba Maroon", sizeSpec: "40,41,42", qty: 3, price: 3490, category: "sneakers", gender: "UNISEX", brand: "Adidas" },
  { source: "CSV", name: "Jordan 4 Black", sizeSpec: "43", qty: 1, price: 4990, category: "sneakers", gender: "UNISEX", brand: "Jordan" },
  { source: "CSV", name: "ASICS GEL-Kayano 14 White", sizeSpec: "40,41,42,42,43,44", qty: 6, price: 5790, category: "sneakers", gender: "UNISEX", brand: "ASICS" },
  { source: "CSV", name: "ASICS GEL-NYC", sizeSpec: "40,41,42,42,43,44", qty: 6, price: 5790, category: "sneakers", gender: "UNISEX", brand: "ASICS" },
  { source: "CSV", name: 'ASICS GEL-1130 "White / Dark Neptune"', sizeSpec: "40,41,42,42,43,44", qty: 6, price: 6490, category: "sneakers", gender: "UNISEX", brand: "ASICS" },
  { source: "CSV", name: "New Balance 1906A Maroon", sizeSpec: "40,41,42,42,43,44", qty: 6, price: 6990, category: "sneakers", gender: "UNISEX", brand: "New Balance" },
  { source: "CSV", name: "New Balance 1906A Purple", sizeSpec: "40,41,42,42,43,44", qty: 6, price: 6990, category: "sneakers", gender: "UNISEX", brand: "New Balance" },
  { source: "CSV", name: "New Balance 1906A Green", sizeSpec: "40,41,42,42,43,44", qty: 6, price: 6990, category: "sneakers", gender: "UNISEX", brand: "New Balance" },
  { source: "CSV", name: 'New Balance 2002R Protection Pack "Rain Cloud"', sizeSpec: "40,41,42,42,43,44", qty: 6, price: 6490, category: "sneakers", gender: "UNISEX", brand: "New Balance" },
  { source: "CSV", name: "New Balance 2002R Protection Pack", sizeSpec: "40,41,42,42,43,44", qty: 6, price: 6490, category: "sneakers", gender: "UNISEX", brand: "New Balance" },
  { source: "CSV", name: "Adidas Adizero Adios Pro 4 White", sizeSpec: "40,41,42,42,43,44", qty: 6, price: 4990, category: "sneakers", gender: "UNISEX", brand: "Adidas" },
  { source: "CSV", name: "Nike Air Max Plus Black & Red", sizeSpec: "40,41,42,42,43,44", qty: 6, price: 4990, category: "sneakers", gender: "UNISEX", brand: "Nike" },
  { source: "CSV", name: "Nike Air Max Plus Black & White", sizeSpec: "40,41,42,42,43,44", qty: 6, price: 4990, category: "sneakers", gender: "UNISEX", brand: "Nike" },
  { source: "CSV", name: "Nike Air Max 97 Brown", sizeSpec: "40,41,42,43,44", qty: 5, price: 4990, category: "sneakers", gender: "UNISEX", brand: "Nike" },
  { source: "CSV", name: "Nike Air Max 97 Black & White", sizeSpec: "40,41,42,42,43,44", qty: 6, price: 4990, category: "sneakers", gender: "UNISEX", brand: "Nike" },
  { source: "CSV", name: "Travis Scott x Fragment x Air Jordan 1 High OG", sizeSpec: "40,41,42,42,43,44", qty: 6, price: 6290, category: "sneakers", gender: "UNISEX", brand: "Jordan" },
  { source: "CSV", name: 'Air Jordan 1 Retro High OG NRG x Union LA "Black Toe"', sizeSpec: "40,41,42,42,43,44", qty: 6, price: 5890, category: "sneakers", gender: "UNISEX", brand: "Jordan" },
  { source: "CSV", name: 'Jordan 1 Retro High "Rare Air" Sail Cinnabar', sizeSpec: "40,41,42,42,43,44", qty: 6, price: 5890, category: "sneakers", gender: "UNISEX", brand: "Jordan" },
  { source: "CSV", name: 'Nike P-6000 "Metallic Silver"', sizeSpec: "40,41,42,42,43,44", qty: 6, price: null, category: "sneakers", gender: "UNISEX", brand: "Nike", draftReason: "Missing selling price in CSV" },
  { source: "CSV", name: "Nike P-6000 Light Army / Cargo Khaki", sizeSpec: "40,41,42,42,43,44", qty: 6, price: null, category: "sneakers", gender: "UNISEX", brand: "Nike", draftReason: "Missing selling price in CSV" },
  { source: "CSV", name: "There Skateboards x Nike SB Dunk Low Pro", sizeSpec: "40,41,42,42,43,44", qty: 6, price: 5890, category: "sneakers", gender: "UNISEX", brand: "Nike" },
  { source: "CSV", name: 'Air Jordan 1 Retro Low OG SP x Travis Scott "Velvet Brown"', sizeSpec: "40,41,42,42,43,44", qty: 6, price: 7490, category: "sneakers", gender: "UNISEX", brand: "Jordan" },
  { source: "CSV", name: 'Nike Air Jordan 1 Low x Travis Scott "BMW Jackboys"', sizeSpec: "40,41,42,42,43,44", qty: 6, price: 7690, category: "sneakers", gender: "UNISEX", brand: "Jordan" },
  { source: "CSV", name: "Onitsuka Tiger Mexico 66 Brown", sizeSpec: "40,41,42,42,43,44", qty: 6, price: 4990, category: "sneakers", gender: "UNISEX", brand: "Onitsuka Tiger" },
  { source: "CSV", name: "Onitsuka Tiger Mexico 66 Green", sizeSpec: "40,41,42,42,43,44", qty: 6, price: 4990, category: "sneakers", gender: "UNISEX", brand: "Onitsuka Tiger" },
  { source: "CSV", name: "Onitsuka Tiger Mexico 66 Blue", sizeSpec: "40,41,42,42,43,44", qty: 6, price: 4990, category: "sneakers", gender: "UNISEX", brand: "Onitsuka Tiger" },
  { source: "CSV", name: 'Nike SB Dunk Low "Born x Raised"', sizeSpec: "40,41,42,42,43,44", qty: 6, price: 6490, category: "sneakers", gender: "UNISEX", brand: "Nike" },
  { source: "CSV", name: 'Air Jordan 3 Retro "UNC"', sizeSpec: "40,41,42,43,44", qty: 5, price: 5990, category: "sneakers", gender: "UNISEX", brand: "Jordan" },
  { source: "CSV", name: 'Air Jordan 3 Retro "Black Cat"', sizeSpec: "40,41,42,42,43,44", qty: 6, price: 6290, category: "sneakers", gender: "UNISEX", brand: "Jordan" },
  { source: "CSV", name: 'Air Jordan 4 Retro "Seafoam"', sizeSpec: "40,41,42,42,43,44", qty: 6, price: 6490, category: "sneakers", gender: "UNISEX", brand: "Jordan" },
  { source: "CSV", name: "Nike Field General 82 Suede", sizeSpec: "40,41,42,42,43,44", qty: 6, price: 6290, category: "sneakers", gender: "UNISEX", brand: "Nike" },
  { source: "CSV", name: 'New Balance 2002R "Protection Pack - Pink/Lavender"', sizeSpec: "40,41,42,42,43,44", qty: 6, price: 7190, category: "sneakers", gender: "UNISEX", brand: "New Balance" },
  { source: "CSV", name: 'New Balance 2002R Protection Pack "Light Arctic Grey Purple"', sizeSpec: "40,41,42,42,43,44", qty: 6, price: 7190, category: "sneakers", gender: "UNISEX", brand: "New Balance" },
  { source: "CSV", name: "Fear of God Athletics x Adidas '86 Low (Core Black)", sizeSpec: "41,42,43", qty: 3, price: 7390, category: "sneakers", gender: "UNISEX", brand: "Adidas" },
  { source: "CSV", name: "Jordan 1 Retro High Dior", sizeSpec: "40,41,42,42,43,44", qty: 6, price: 10990, category: "sneakers", gender: "UNISEX", brand: "Jordan" },

  // --- SLIDES, CLOGS & MULES (CSV) ---
  { source: "CSV", name: "Louis Vuitton Pool Pillow Comfort Slides Gray", sizeSpec: "41,42,43", qty: 3, price: 4990, category: "slides", gender: "UNISEX", brand: "Louis Vuitton" },
  { source: "CSV", name: "Nike ReactX Rejuven8 Light Orewood Brown", sizeSpec: "41,42,43", qty: 3, price: 2990, category: "slides", gender: "UNISEX", brand: "Nike" },
  { source: "CSV", name: "Nike ReactX Rejuven8 Dark Brown", sizeSpec: "41,42", qty: 2, price: 2990, category: "slides", gender: "UNISEX", brand: "Nike" },
  { source: "CSV", name: "Crocs Echo Clogs Black", sizeSpec: "41,42,43", qty: 3, price: 3490, category: "slides", gender: "UNISEX", brand: "Crocs" },
  { source: "CSV", name: 'Crocs Echo Clogs "Atmosphere" Grey', sizeSpec: "42", qty: 1, price: 3490, category: "slides", gender: "UNISEX", brand: "Crocs" },
  { source: "CSV", name: 'Crocs Echo Clogs "Bone"', sizeSpec: "41,42,43", qty: 3, price: 3490, category: "slides", gender: "UNISEX", brand: "Crocs" },
  { source: "CSV", name: "Louis Vuitton Pool Pillow Flat Comfort Mules Black", sizeSpec: "40,41,42,42,43,44", qty: 6, price: 4990, category: "slides", gender: "UNISEX", brand: "Louis Vuitton" },
  // Repeated slide rows grouped as distinct Color 1..N variants for staff to rename cleanly
  { source: "CSV", name: "Nike ReactX Rejuven8 Men's Slide", colorLabel: "Color 1", sizeSpec: "40,41,42,42,43,44", qty: 6, price: 2590, category: "slides", gender: "MEN", brand: "Nike" },
  { source: "CSV", name: "Nike ReactX Rejuven8 Men's Slide", colorLabel: "Color 2", sizeSpec: "40,41,42,42,43,44", qty: 6, price: 2590, category: "slides", gender: "MEN", brand: "Nike" },
  { source: "CSV", name: "Nike ReactX Rejuven8 Men's Slide", colorLabel: "Color 3", sizeSpec: "40,41,42,42,43,44", qty: 6, price: 2590, category: "slides", gender: "MEN", brand: "Nike" },
  { source: "CSV", name: "Nike Calm Slides", colorLabel: "Color 1", sizeSpec: "40,41,42,42,43,44", qty: 6, price: 1990, category: "slides", gender: "UNISEX", brand: "Nike" },
  { source: "CSV", name: "Nike Calm Slides", colorLabel: "Color 2", sizeSpec: "40,41,42,42,43,44", qty: 6, price: 1990, category: "slides", gender: "UNISEX", brand: "Nike" },
  { source: "CSV", name: "Adidas Adilette", sizeSpec: "40,41,42,42,43,44", qty: 6, price: 1790, category: "slides", gender: "UNISEX", brand: "Adidas" },
  { source: "CSV", name: "Adidas Adilette Aqua", colorLabel: "Color 1", sizeSpec: "40,41,42,42,43,44", qty: 6, price: 1790, category: "slides", gender: "UNISEX", brand: "Adidas" },
  { source: "CSV", name: "Adidas Adilette Aqua", colorLabel: "Color 2", sizeSpec: "40,41,42,42,43,44", qty: 6, price: 1790, category: "slides", gender: "UNISEX", brand: "Adidas" },
  { source: "CSV", name: "Adidas adiFOM Superstar", colorLabel: "Color 1", sizeSpec: "40,41,42,42,43,44", qty: 6, price: 2990, category: "slides", gender: "UNISEX", brand: "Adidas" },
  { source: "CSV", name: "Adidas adiFOM Superstar", colorLabel: "Color 2", sizeSpec: "40,41,42,42,43,44", qty: 6, price: 2990, category: "slides", gender: "UNISEX", brand: "Adidas" },
  { source: "CSV", name: "Adidas Purechill Slides", colorLabel: "Color 1", sizeSpec: "40,41,42,42,43,44", qty: 6, price: 2990, category: "slides", gender: "UNISEX", brand: "Adidas" },
  { source: "CSV", name: "Adidas Purechill Slides", colorLabel: "Color 2", sizeSpec: "40,41,42,42,43,44", qty: 6, price: 2990, category: "slides", gender: "UNISEX", brand: "Adidas" },
  { source: "CSV", name: "Adidas Purechill Slides", colorLabel: "Color 3", sizeSpec: "40,41,42,42,43,44", qty: 6, price: 2990, category: "slides", gender: "UNISEX", brand: "Adidas" },
  { source: "CSV", name: "Adidas Purechill Slides", colorLabel: "Color 4", sizeSpec: "40,41,42,42,43,44", qty: 6, price: 2990, category: "slides", gender: "UNISEX", brand: "Adidas" },
  { source: "CSV", name: "Adidas Purechill Slides", colorLabel: "Color 5", sizeSpec: "40,41,42,42,43,44", qty: 6, price: 2990, category: "slides", gender: "UNISEX", brand: "Adidas" },

  // --- MEN'S BOOTS (CSV) ---
  { source: "CSV", name: "Chelsea Boot Old", sizeSpec: "40,41,42,42,43,43,44,45", qty: 8, price: 4990, category: "boots", gender: "MEN", brand: "DREEVV" },
  { source: "CSV", name: "Cowboy Boot", sizeSpec: "43", qty: 1, price: 7490, category: "boots", gender: "MEN", brand: "DREEVV" },
  // Split identical rows merged cleanly: 41,42 + 41,42,42 => {41:2, 42:3}
  { source: "CSV", name: "Chelsea Boot Brown", sizeSpec: "41,42", qty: 2, price: 6290, category: "boots", gender: "MEN", brand: "DREEVV" },
  { source: "CSV", name: "Chelsea Boot Brown", sizeSpec: "41,42,42", qty: 3, price: 6290, category: "boots", gender: "MEN", brand: "DREEVV" },

  // --- BAGS (CSV) ---
  { source: "CSV", name: "Dior Side Bag", colorLabel: "Color 1", qty: 4, price: 1990, category: "bags", gender: "UNISEX", brand: "Dior" },
  { source: "CSV", name: "Dior Side Bag", colorLabel: "Color 2", qty: 4, price: 1990, category: "bags", gender: "UNISEX", brand: "Dior" },
  { source: "CSV", name: "Gucci Side Bag", colorLabel: "Color 1", qty: 4, price: 1990, category: "bags", gender: "UNISEX", brand: "Gucci" },
  { source: "CSV", name: "Gucci Side Bag", colorLabel: "Color 2", qty: 4, price: 1990, category: "bags", gender: "UNISEX", brand: "Gucci" },
  { source: "CSV", name: "Louis Vuitton Side Bag", qty: 4, price: 1990, category: "bags", gender: "UNISEX", brand: "Louis Vuitton" },
  { source: "CSV", name: "Nike Gym Bag Gray", qty: 4, price: 2490, category: "bags", gender: "UNISEX", brand: "Nike" },
  { source: "CSV", name: "Nike Gym Bag Print", qty: 4, price: 2490, category: "bags", gender: "UNISEX", brand: "Nike" },
  { source: "CSV", name: "Adidas Gym Bag Blue", qty: 4, price: 2790, category: "bags", gender: "UNISEX", brand: "Adidas" },
  { source: "CSV", name: "Adidas Gym Bag Green", qty: 4, price: 2790, category: "bags", gender: "UNISEX", brand: "Adidas" },
  { source: "CSV", name: "Nike Gym Bag", qty: 4, price: 2990, category: "bags", gender: "UNISEX", brand: "Nike" },
  { source: "CSV", name: "Canel Knot Gym Bag (2 Colours)", qty: 8, price: 1790, category: "bags", gender: "UNISEX", brand: "DREEVV" },
  { source: "CSV", name: "Jordan Travel Bag", qty: 4, price: 3990, category: "bags", gender: "UNISEX", brand: "Jordan" },
  { source: "CSV", name: "Adidas Chest Bag", qty: 4, price: 1790, category: "bags", gender: "UNISEX", brand: "Adidas" },
  { source: "CSV", name: "Jordan Chest Bag", colorLabel: "Color 1", qty: 4, price: 1790, category: "bags", gender: "UNISEX", brand: "Jordan" },
  { source: "CSV", name: "Jordan Chest Bag", colorLabel: "Color 2", qty: 4, price: 1790, category: "bags", gender: "UNISEX", brand: "Jordan" },
  { source: "CSV", name: "X Chest Bag (3 Colours)", qty: 12, price: 1390, category: "bags", gender: "UNISEX", brand: "DREEVV" },
  { source: "CSV", name: "Side Chest Bag", qty: 8, price: 1590, category: "bags", gender: "UNISEX", brand: "DREEVV" },
  { source: "CSV", name: "Army Chest Bag (2 Designs)", qty: 8, price: 1990, category: "bags", gender: "UNISEX", brand: "DREEVV" },
  { source: "CSV", name: "Essential Chest Bag", qty: 4, price: 2490, category: "bags", gender: "UNISEX", brand: "DREEVV" },
  { source: "CSV", name: "Leather Chest Bag", qty: 4, price: 2490, category: "bags", gender: "UNISEX", brand: "DREEVV" },
  { source: "CSV", name: "Cheque Chest Bag", qty: 4, price: 1990, category: "bags", gender: "UNISEX", brand: "DREEVV" },
  { source: "CSV", name: "LV-Style Everyday Bag", qty: 4, price: 2890, category: "bags", gender: "UNISEX", brand: "DREEVV" },
  { source: "CSV", name: "Jordan Brown Bag", qty: 4, price: 3790, category: "bags", gender: "UNISEX", brand: "Jordan" },
  { source: "CSV", name: "Adidas Bag", qty: 4, price: 2790, category: "bags", gender: "UNISEX", brand: "Adidas" },
  { source: "CSV", name: "Nike Big Front Bag", qty: 4, price: 3490, category: "bags", gender: "UNISEX", brand: "Nike" },
  { source: "CSV", name: "Leather Travel Bag", qty: 4, price: 4490, category: "bags", gender: "UNISEX", brand: "DREEVV" },
  { source: "CSV", name: "Balliqi Bag", qty: 4, price: 2490, category: "bags", gender: "UNISEX", brand: "Balliqi" },
  { source: "CSV", name: "Nike Green & Gray Bag", qty: 4, price: 2490, category: "bags", gender: "UNISEX", brand: "Nike" },
  { source: "CSV", name: "Green Everyday Bag", qty: 4, price: 1490, category: "bags", gender: "UNISEX", brand: "DREEVV" },
  { source: "CSV", name: "The North Face Bag", qty: 4, price: 3490, category: "bags", gender: "UNISEX", brand: "The North Face" },
  { source: "CSV", name: "Nike White & Black Bag", qty: 4, price: 3490, category: "bags", gender: "UNISEX", brand: "Nike" },
  { source: "CSV", name: "Under Armour Bag", qty: 4, price: 2490, category: "bags", gender: "UNISEX", brand: "Under Armour" },
  { source: "CSV", name: "Jordan Bag", qty: 4, price: 2690, category: "bags", gender: "UNISEX", brand: "Jordan" },

  // --- ACCESSORIES & SHOE CARE (CSV) ---
  { source: "CSV", name: "Shoe Cleaner Foamzone", qty: 13, price: 699, category: "accessories", gender: "UNISEX", brand: "Foamzone" },
  { source: "CSV", name: "Shoe Cleaner GNCE", qty: 16, price: 649, category: "accessories", gender: "UNISEX", brand: "GNCE" },
  { source: "CSV", name: "Gucci Black Belt", qty: 5, price: 1990, category: "accessories", gender: "UNISEX", brand: "Gucci" },
  { source: "CSV", name: "Coach Belt", qty: 4, price: 1890, category: "accessories", gender: "UNISEX", brand: "Coach" },
  { source: "CSV", name: "Louis Vuitton Brown Belt", qty: 5, price: 1990, category: "accessories", gender: "UNISEX", brand: "Louis Vuitton" },
  { source: "CSV", name: "Sunglasses Collection", qty: 12, price: null, category: "accessories", gender: "UNISEX", brand: "DREEVV", draftReason: "Missing selling price in CSV" },

  // --- RIDING GEAR (CSV) ---
  { source: "CSV", name: "Alpinestars Riding Jacket Level 2", qty: 0, price: 13500, category: "riding-gear", gender: "MEN", brand: "Alpinestars", draftReason: "Missing sizes & stock quantity in CSV" },
  { source: "CSV", name: "Alpinestars Riding Pant Level 2", qty: 0, price: 7500, category: "riding-gear", gender: "MEN", brand: "Alpinestars", draftReason: "Missing sizes & stock quantity in CSV" },

  // --- WOMEN'S HEELS, SANDALS & ANKLE BOOTS (PDF — EU 36-39) ---
  { source: "PDF", name: "Red Satin Slingback Stiletto Pumps", sizeSpec: "36,37,38,39", price: 5990, category: "heels", gender: "WOMEN", brand: "DREEVV" },
  { source: "PDF", name: "Black Satin / Leather Open-Toe High-Heel", sizeSpec: "36,37,38,38,39", price: 2590, category: "heels", gender: "WOMEN", brand: "DREEVV" },
  { source: "PDF", name: "Saint Laurent Opyum Sandals", sizeSpec: "36,37,38,39", price: 5990, category: "heels", gender: "WOMEN", brand: "Saint Laurent" },
  { source: "PDF", name: "Brown Satin / Faux-Leather Open-Toe Heel", sizeSpec: "36,37,38,38,39", price: 2890, category: "heels", gender: "WOMEN", brand: "DREEVV" },
  { source: "PDF", name: "Jimmy Choo Zea 95", sizeSpec: "36,37,38,38,39", price: 2990, category: "heels", gender: "WOMEN", brand: "Jimmy Choo" },
  { source: "PDF", name: "Black Square-Toe Stiletto Heeled Sandals", sizeSpec: "36,37,38", price: 2790, category: "heels", gender: "WOMEN", brand: "DREEVV" },
  { source: "PDF", name: "Flat Double-Strap Sandals", sizeSpec: "36,37,39,39", price: 1690, category: "heels", gender: "WOMEN", brand: "DREEVV" },
  { source: "PDF", name: "Brown Patent Leather Pointed-Toe Stiletto Ankle Boots", sizeSpec: "36,37,38,39", price: 1990, category: "boots", gender: "WOMEN", brand: "DREEVV" },
  { source: "PDF", name: "Brown Pointed-Toe Kitten-Heel Ankle Sock Boots", sizeSpec: "36,37,38,39", price: 1990, category: "boots", gender: "WOMEN", brand: "DREEVV" },
  { source: "PDF", name: "Black Patent Leather Pointed-Toe Ankle Boots", sizeSpec: "36,37,38", price: 2790, category: "boots", gender: "WOMEN", brand: "DREEVV" },
  { source: "PDF", name: "Christian Louboutin Miss Z Suola Strass Black", sizeSpec: "36,37,37,38,39", price: 1990, category: "heels", gender: "WOMEN", brand: "Christian Louboutin" },
  { source: "PDF", name: "Black Lace Pointed-Toe Slingback Stiletto Pumps", sizeSpec: "36,37,38,39", price: 2790, category: "heels", gender: "WOMEN", brand: "DREEVV" },
  { source: "PDF", name: "Zara Patent-Effect Heeled Shoes", sizeSpec: "36,37,38", price: 2790, category: "heels", gender: "WOMEN", brand: "Zara" },
];

function slugify(value: string): string {
  return value
    .toLowerCase()
    .replace(/['"`]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80);
}

function parseSizeFrequency(sizeSpec?: string, qty?: number): Record<string, number> {
  if (!sizeSpec || !sizeSpec.trim()) {
    return { "One Size": Math.max(0, qty ?? 0) };
  }
  const tokens = sizeSpec
    .split(",")
    .map((t) => t.trim())
    .filter(Boolean);
  if (tokens.length === 0) {
    return { "One Size": Math.max(0, qty ?? 0) };
  }
  const freq: Record<string, number> = {};
  for (const token of tokens) {
    freq[token] = (freq[token] ?? 0) + 1;
  }
  return freq;
}

function normalizeProducts(rows: readonly RawInventoryRow[]): NormalizedProduct[] {
  const bySlug = new Map<string, NormalizedProduct>();

  for (const row of rows) {
    const slug = slugify(row.name);
    const colorName = row.colorLabel ?? "Standard / No Color";
    const parsedSizes = parseSizeFrequency(row.sizeSpec, row.qty);
    const rowUnits = Object.values(parsedSizes).reduce((sum, n) => sum + n, 0);

    const existing = bySlug.get(slug);
    if (!existing) {
      bySlug.set(slug, {
        slug,
        name: row.name,
        brand: row.brand,
        categorySlug: row.category,
        gender: row.gender,
        regularPrice: row.price ?? 0,
        isActive: !row.draftReason && (row.price ?? 0) > 0,
        draftReason: row.draftReason,
        colorGroups: [
          {
            colorName,
            sizeStock: parsedSizes,
            totalQty: rowUnits,
          },
        ],
        totalUnits: rowUnits,
      });
      continue;
    }

    const existingColor = existing.colorGroups.find((c) => c.colorName === colorName);
    if (existingColor) {
      for (const [sz, count] of Object.entries(parsedSizes)) {
        existingColor.sizeStock[sz] = (existingColor.sizeStock[sz] ?? 0) + count;
      }
      existingColor.totalQty += rowUnits;
    } else {
      existing.colorGroups.push({
        colorName,
        sizeStock: parsedSizes,
        totalQty: rowUnits,
      });
    }
    existing.totalUnits += rowUnits;
  }

  return Array.from(bySlug.values());
}

function makeSku(slug: string, colorName: string, size: string, seq: number): string {
  const base = slug
    .replace(/[^a-z0-9]/gi, "")
    .toUpperCase()
    .slice(0, 6);
  const col = colorName
    .replace(/[^a-z0-9]/gi, "")
    .toUpperCase()
    .slice(0, 3) || "STD";
  const sz = size.replace(/[^a-z0-9]/gi, "").toUpperCase().slice(0, 4) || "OS";
  return `DRV-${base}-${col}-${sz}-${String(seq).padStart(3, "0")}`;
}

async function main() {
  const args = new Set(process.argv.slice(2));
  const shouldApply = args.has("--apply");
  const shouldArchiveDemo = args.has("--archive-demo");

  const products = normalizeProducts(CLEAN_INVENTORY_ROWS);
  const categoryStats = new Map<CategorySlug, { products: number; units: number }>();
  const drafts: NormalizedProduct[] = [];
  let totalUnits = 0;
  let totalVariants = 0;

  for (const prod of products) {
    const stat = categoryStats.get(prod.categorySlug) ?? { products: 0, units: 0 };
    stat.products += 1;
    stat.units += prod.totalUnits;
    categoryStats.set(prod.categorySlug, stat);
    totalUnits += prod.totalUnits;
    totalVariants += prod.colorGroups.reduce(
      (sum, c) => sum + Object.keys(c.sizeStock).length,
      0
    );
    if (!prod.isActive) drafts.push(prod);
  }

  console.log("=======================================================");
  console.log(`DREEVV Flagship Inventory Import — Mode: ${shouldApply ? "APPLY" : "DRY-RUN"}`);
  console.log("=======================================================");
  console.log(`Excluded logistics memo rows: ${EXCLUDED_MEMO_ROWS.length}`);
  for (const memo of EXCLUDED_MEMO_ROWS) {
    console.log(`  - [SKIPPED] ${memo}`);
  }
  console.log(`\nInput clean rows (CSV + PDF): ${CLEAN_INVENTORY_ROWS.length}`);
  console.log(`Consolidated unique products: ${products.length}`);
  console.log(`Total size/color variants:    ${totalVariants}`);
  console.log(`Total physical units (stock): ${totalUnits}`);
  console.log("\nCategory Breakdown:");
  for (const [slug, stat] of categoryStats.entries()) {
    console.log(`  - ${CATEGORY_META[slug].name.padEnd(14)} ${String(stat.products).padStart(3)} products | ${String(stat.units).padStart(4)} units`);
  }
  console.log(`\nIncomplete items marked as Draft (isActive: false): ${drafts.length}`);
  for (const d of drafts) {
    console.log(`  - [DRAFT] ${d.name} (${d.draftReason})`);
  }

  if (!shouldApply) {
    console.log("\nDry-run complete. No database changes were made.");
    console.log("To import into Neon DB, run: npx tsx prisma/import-flagship-inventory.ts --apply");
    return;
  }

  const prisma = new PrismaClient();
  try {
    const categoryIds = new Map<CategorySlug, string>();
    for (const [slug, meta] of Object.entries(CATEGORY_META) as [
      CategorySlug,
      (typeof CATEGORY_META)[CategorySlug],
    ][]) {
      const cat = await prisma.category.upsert({
        where: { slug },
        update: {
          name: meta.name,
          tagline: meta.tagline,
          sortOrder: meta.sortOrder,
          showOnHomepage: meta.showOnHomepage,
          isActive: true,
        },
        create: {
          name: meta.name,
          slug,
          tagline: meta.tagline,
          sortOrder: meta.sortOrder,
          showOnHomepage: meta.showOnHomepage,
          isActive: true,
        },
      });
      categoryIds.set(slug, cat.id);
    }

    const importedSlugs: string[] = [];
    let globalSeq = 1;

    for (const prod of products) {
      importedSlugs.push(prod.slug);
      const categoryId = categoryIds.get(prod.categorySlug);
      if (!categoryId) continue;

      const dbProduct = await prisma.product.upsert({
        where: { slug: prod.slug },
        update: {
          name: prod.name,
          brand: prod.brand,
          gender: prod.gender,
          categoryId,
          regularPrice: prod.regularPrice,
          isActive: prod.isActive,
          isNew: true,
          option1Name: "Size",
          option2Name: "Color",
        },
        create: {
          name: prod.name,
          slug: prod.slug,
          brand: prod.brand,
          gender: prod.gender,
          categoryId,
          regularPrice: prod.regularPrice,
          images: [],
          isActive: prod.isActive,
          isNew: true,
          option1Name: "Size",
          option2Name: "Color",
        },
      });

      for (const group of prod.colorGroups) {
        for (const [size, stock] of Object.entries(group.sizeStock)) {
          const sku = makeSku(prod.slug, group.colorName, size, globalSeq);
          const barcode = `D${String(100000 + globalSeq).slice(-6)}`;
          const barcodePrefix = `DP${String(1000 + globalSeq).slice(-4)}`;
          globalSeq += 1;

          const variant = await prisma.productVariant.upsert({
            where: { sku },
            update: {
              stock,
              option1Value: size,
              option2Value: group.colorName,
              regularPrice: prod.regularPrice,
              isActive: prod.isActive,
            },
            create: {
              productId: dbProduct.id,
              option1Value: size,
              option2Value: group.colorName,
              sku,
              barcode,
              barcodePrefix,
              nextSerial: stock + 1,
              regularPrice: prod.regularPrice,
              stock,
              isActive: prod.isActive,
            },
          });

          const existingUnits = await prisma.productUnit.count({
            where: { variantId: variant.id },
          });
          if (existingUnits === 0 && stock > 0) {
            await prisma.productUnit.createMany({
              data: Array.from({ length: stock }, (_, i) => ({
                variantId: variant.id,
                serialNumber: i + 1,
                barcode: `${barcodePrefix}${String(i + 1).padStart(3, "0")}`,
                status: "AVAILABLE",
              })),
              skipDuplicates: true,
            });
          }
        }
      }
    }

    if (shouldArchiveDemo) {
      const archived = await prisma.product.updateMany({
        where: { slug: { notIn: importedSlugs } },
        data: { isActive: false },
      });
      console.log(`\nArchived ${archived.count} old demo products (isActive: false).`);
    }

    console.log(`\nImport complete: ${importedSlugs.length} flagship products synced to Neon PostgreSQL.`);
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((err) => {
  console.error("Import failed:", err);
  process.exit(1);
});
