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

const SNEAKER_SIZES = ["40", "41", "42", "43", "44", "45"];
const GARMENT_SIZES = ["S", "M", "L", "XL", "XXL"];
const ONE_SIZE = ["One Size"];

/**
 * Unified Product Catalog Dataset.
 * Replace image URLs with local files in `public/images/products/` anytime.
 */
export const PRODUCTS: Product[] = [
  // ================= SNEAKERS =================
  {
    id: "snk-01",
    gender: "unisex",
    slug: "adidas-handball-spezial-suede",
    name: "Adidas Handball Spezial Suede",
    category: "Sneakers",
    subCategory: "Adidas",
    badge: "New Arrival",
    rating: 4.9,
    reviewCount: 164,
    price: 4490,
    originalPrice: 6500,
    discountLabel: "31% OFF",
    shortDescription:
      "Master-grade brushed calfskin suede upper paired with a classic low-profile honey-gum cupsole built for clean everyday rotation.",
    colors: [
      {
        name: "Core Black / Gum",
        hex: "#181818",
        images: [
          "https://images.unsplash.com/photo-1608231387042-66d1773070a5?auto=format&fit=crop&w=1200&q=85",
          "https://images.unsplash.com/photo-1587563871167-1ee9c731aefb?auto=format&fit=crop&w=1200&q=85",
          "https://images.unsplash.com/photo-1600185365926-3a2ce3cdb9eb?auto=format&fit=crop&w=1200&q=85",
          "https://images.unsplash.com/photo-1560769629-975ec94e6a86?auto=format&fit=crop&w=1200&q=85",
          "https://images.unsplash.com/photo-1549298916-b41d501d3772?auto=format&fit=crop&w=1200&q=85",
        ],
      },
      {
        name: "Warm Stone / Chalk",
        hex: "#C8C1B4",
        images: [
          "https://images.unsplash.com/photo-1600185365926-3a2ce3cdb9eb?auto=format&fit=crop&w=1200&q=85",
          "https://images.unsplash.com/photo-1560769629-975ec94e6a86?auto=format&fit=crop&w=1200&q=85",
          "https://images.unsplash.com/photo-1608231387042-66d1773070a5?auto=format&fit=crop&w=1200&q=85",
          "https://images.unsplash.com/photo-1587563871167-1ee9c731aefb?auto=format&fit=crop&w=1200&q=85",
        ],
      },
    ],
    sizes: SNEAKER_SIZES,
    tabs: {
      details: {
        summary:
          "Originally engineered for indoor handball courts in 1979, this 1:1 Master Edition preserves the exact T-toe proportion, serrated three-stripe leather detailing, and gold-foil side stamp.",
        highlights: [
          "Double-stitched T-toe overlay with calibrated low-profile vamp",
          "Soft synthetic leather heel tab and cushioned OrthoLite-style footbed",
          "Tactile natural gum rubber outsole with multi-pivot traction",
          "Includes spare tonal flat cotton laces in collector box",
        ],
      },
      materials: [
        "Upper: 100% heavy-nap brushed suede with full-grain leather stripes",
        "Lining: Breathable microfiber heel collar and canvas quarter lining",
        "Midsole: High-density EVA wedge insert for arch support",
        "Outsole: Vulcanized natural honey-gum rubber",
      ],
      sizeAndFit: [
        "Fits true to standard European sneaker sizing (EU 40–45)",
        "Wide-foot wearers may prefer sizing up by 1 EU size for relaxed toe room",
        "Low-cut padded ankle collar sits cleanly below the ankle bone",
      ],
      shippingAndReturns: [
        "Dispatched within 24 hours after 3-point stitching & shape inspection",
        "Inside Dhaka delivery in 24–48 hours; nationwide express in 2–4 days",
        "7-day hassle-free size exchange on unworn pairs in original packaging",
      ],
      detailImage:
        "https://images.unsplash.com/photo-1587563871167-1ee9c731aefb?auto=format&fit=crop&w=1200&q=85",
    },
  },
  {
    id: "snk-02",
    gender: "men",
    slug: "nike-dunk-low-retro-panda",
    name: "Nike Dunk Low Retro Monochrome",
    category: "Sneakers",
    subCategory: "Nike",
    badge: "Bestseller",
    rating: 4.8,
    reviewCount: 219,
    price: 4290,
    originalPrice: 6400,
    discountLabel: "33% OFF",
    shortDescription:
      "Crisp full-grain leather overlays in stark monochrome blocking with a perforated toe box and padded low-cut collar.",
    colors: [
      {
        name: "Black / Pure White",
        hex: "#111111",
        images: [
          "https://images.unsplash.com/photo-1595950653106-6c9ebd614d3a?auto=format&fit=crop&w=1200&q=85",
          "https://images.unsplash.com/photo-1600269452121-4f2416e55c28?auto=format&fit=crop&w=1200&q=85",
          "https://images.unsplash.com/photo-1552346154-21d32810aba3?auto=format&fit=crop&w=1200&q=85",
          "https://images.unsplash.com/photo-1579338559194-a162d19bf842?auto=format&fit=crop&w=1200&q=85",
          "https://images.unsplash.com/photo-1605348532760-6753d2c43329?auto=format&fit=crop&w=1200&q=85",
        ],
      },
      {
        name: "Photon Dust / Slate",
        hex: "#A2A5AA",
        images: [
          "https://images.unsplash.com/photo-1552346154-21d32810aba3?auto=format&fit=crop&w=1200&q=85",
          "https://images.unsplash.com/photo-1595950653106-6c9ebd614d3a?auto=format&fit=crop&w=1200&q=85",
          "https://images.unsplash.com/photo-1600269452121-4f2416e55c28?auto=format&fit=crop&w=1200&q=85",
          "https://images.unsplash.com/photo-1605348532760-6753d2c43329?auto=format&fit=crop&w=1200&q=85",
        ],
      },
    ],
    sizes: SNEAKER_SIZES,
    tabs: {
      details: {
        summary:
          "An eighties hardwood icon adapted for daily street wear. Built with smooth matte leather panels that soften naturally with wear while holding a clean crease line.",
        highlights: [
          "Perforated leather vamp for all-day airflow",
          "Embroidered heel wordmark with clean factory stitch density",
          "Foam midsole delivers lightweight, responsive cushioning",
          "Classic hoops pivot-circle rubber outsole",
        ],
      },
      materials: [
        "Upper: Smooth full-grain cowhide leather panels",
        "Tongue: Woven nylon tongue with archival woven label",
        "Midsole: Lightweight stitched EVA foam cupsole",
        "Outsole: High-abrasion solid carbon rubber",
      ],
      sizeAndFit: [
        "True to standard EU sizing (EU 40–45)",
        "Structured leather upper breaks in comfortably within 2–3 wears",
        "Standard D-width midfoot profile",
      ],
      shippingAndReturns: [
        "3-point QC verified prior to dispatch in double-boxed packaging",
        "24–48h delivery in Dhaka; 2–4 business days nationwide",
        "Easy 7-day size swap guarantee on unworn footwear",
      ],
      detailImage:
        "https://images.unsplash.com/photo-1600269452121-4f2416e55c28?auto=format&fit=crop&w=1200&q=85",
    },
  },
  {
    id: "snk-03",
    gender: "women",
    slug: "new-balance-9060-sea-salt",
    name: "New Balance 9060 Sculpted Runner",
    category: "Sneakers",
    subCategory: "New Balance",
    badge: "New Arrival",
    rating: 4.9,
    reviewCount: 142,
    price: 5290,
    originalPrice: 7500,
    discountLabel: "29% OFF",
    shortDescription:
      "Futuristic dual-density pod midsole combined with breathable open-cell mesh and pigskin suede overlays.",
    colors: [
      {
        name: "Sea Salt / Quartz Gray",
        hex: "#DEDAD2",
        images: [
          "https://images.unsplash.com/photo-1539185441755-769473a23570?auto=format&fit=crop&w=1200&q=85",
          "https://images.unsplash.com/photo-1551107696-a4b0c5a0d9a2?auto=format&fit=crop&w=1200&q=85",
          "https://images.unsplash.com/photo-1606107557195-0e29a4b5b4aa?auto=format&fit=crop&w=1200&q=85",
          "https://images.unsplash.com/photo-1584735175315-9d5df23860e6?auto=format&fit=crop&w=1200&q=85",
        ],
      },
      {
        name: "Shadow Charcoal",
        hex: "#333538",
        images: [
          "https://images.unsplash.com/photo-1606107557195-0e29a4b5b4aa?auto=format&fit=crop&w=1200&q=85",
          "https://images.unsplash.com/photo-1539185441755-769473a23570?auto=format&fit=crop&w=1200&q=85",
          "https://images.unsplash.com/photo-1551107696-a4b0c5a0d9a2?auto=format&fit=crop&w=1200&q=85",
          "https://images.unsplash.com/photo-1584735175315-9d5df23860e6?auto=format&fit=crop&w=1200&q=85",
        ],
      },
    ],
    sizes: SNEAKER_SIZES,
    tabs: {
      details: {
        summary:
          "Reinterpreting Y2K running tech from the 99X series with exaggerated sway bars and sculpted cushioning pods for plush all-day standing and walking comfort.",
        highlights: [
          "Dual-density ABZORB and SBS heel cushioning platform",
          "Translucent CR heel stabilizer clip",
          "Diamond-pattern outsole inspired by classic 860 runner",
          "Reflective lateral N logo and medial embroidered bar detailing",
        ],
      },
      materials: [
        "Upper: Open-weave engineered mesh with brushed suede overlays",
        "Lining: Plush terry-knit collar padding",
        "Midsole: Dual-density sculpted EVA + shock-absorbing heel pods",
        "Outsole: Segmented carbon rubber pods",
      ],
      sizeAndFit: [
        "True to size (EU 40–45) with generous forefoot comfort",
        "Chunky sculpted platform adds ~3.8 cm subtle height elevation",
        "Pairs cleanly with relaxed wide-leg track pants and cargos",
      ],
      shippingAndReturns: [
        "Inspected and shipped in protective outer carton within 24 hours",
        "Express delivery across Dhaka & all 64 districts",
        "7-day size exchange available on unworn condition",
      ],
      detailImage:
        "https://images.unsplash.com/photo-1551107696-a4b0c5a0d9a2?auto=format&fit=crop&w=1200&q=85",
    },
  },
  {
    id: "snk-04",
    gender: "men",
    slug: "air-force-1-07-triple-white",
    name: "Court Force '07 Crisp Leather",
    category: "Sneakers",
    subCategory: "Classics",
    rating: 4.8,
    reviewCount: 310,
    price: 3990,
    originalPrice: 5600,
    discountLabel: "29% OFF",
    shortDescription:
      "Timeless triple-white tumbled leather silhouette with brushed metal lace dubrae and encapsulated air-sole cushioning.",
    colors: [
      {
        name: "Triple White",
        hex: "#F7F7F5",
        images: [
          "https://images.unsplash.com/photo-1549298916-b41d501d3772?auto=format&fit=crop&w=1200&q=85",
          "https://images.unsplash.com/photo-1605348532760-6753d2c43329?auto=format&fit=crop&w=1200&q=85",
          "https://images.unsplash.com/photo-1595950653106-6c9ebd614d3a?auto=format&fit=crop&w=1200&q=85",
          "https://images.unsplash.com/photo-1600185365926-3a2ce3cdb9eb?auto=format&fit=crop&w=1200&q=85",
        ],
      },
      {
        name: "Obsidian Black",
        hex: "#141416",
        images: [
          "https://images.unsplash.com/photo-1605348532760-6753d2c43329?auto=format&fit=crop&w=1200&q=85",
          "https://images.unsplash.com/photo-1549298916-b41d501d3772?auto=format&fit=crop&w=1200&q=85",
          "https://images.unsplash.com/photo-1608231387042-66d1773070a5?auto=format&fit=crop&w=1200&q=85",
          "https://images.unsplash.com/photo-1587563871167-1ee9c731aefb?auto=format&fit=crop&w=1200&q=85",
        ],
      },
    ],
    sizes: SNEAKER_SIZES,
    tabs: {
      details: {
        summary:
          "The quintessential clean rotation staple. Stitched leather overlays, crisp edge piping, and a substantial cupsole deliver unmistakable street presence.",
        highlights: [
          "Stitched leather overlays on the upper add heritage durability",
          "Brushed matte steel lace deubré at bottom eyelet row",
          "Full-length cushioned midsole for everyday wearability",
          "Non-marking rubber cupsole with star-studded toe bumper",
        ],
      },
      materials: [
        "Upper: Matte tumbled leather with reinforced toe perforations",
        "Lining: Soft breathable mesh ankle padding",
        "Midsole: Cushioned foam core with perimeter stitch",
        "Outsole: Solid non-marking rubber",
      ],
      sizeAndFit: [
        "Runs slightly roomy — choose your normal EU size or size down if between sizes",
        "Structured heel counter prevents heel slip",
      ],
      shippingAndReturns: [
        "Dispatched same or next business day after 3-point inspection",
        "Cash on delivery and digital payment supported nationwide",
        "7-day size exchange policy on unworn items",
      ],
      detailImage:
        "https://images.unsplash.com/photo-1605348532760-6753d2c43329?auto=format&fit=crop&w=1200&q=85",
    },
  },
  {
    id: "snk-05",
    gender: "unisex",
    slug: "adidas-samba-og-leather",
    name: "Adidas Samba OG Full-Grain",
    category: "Sneakers",
    subCategory: "Adidas",
    badge: "Bestseller",
    rating: 4.9,
    reviewCount: 284,
    price: 4390,
    originalPrice: 6200,
    discountLabel: "29% OFF",
    shortDescription:
      "Iconic smooth white leather upper with stone-gray suede T-toe overlay, serrated black three-stripes, and dark gum sole.",
    colors: [
      {
        name: "Cloud White / Core Black",
        hex: "#F2F2EE",
        images: [
          "https://images.unsplash.com/photo-1600185365926-3a2ce3cdb9eb?auto=format&fit=crop&w=1200&q=85",
          "https://images.unsplash.com/photo-1560769629-975ec94e6a86?auto=format&fit=crop&w=1200&q=85",
          "https://images.unsplash.com/photo-1608231387042-66d1773070a5?auto=format&fit=crop&w=1200&q=85",
          "https://images.unsplash.com/photo-1587563871167-1ee9c731aefb?auto=format&fit=crop&w=1200&q=85",
        ],
      },
      {
        name: "Pitch Black / Gum",
        hex: "#161616",
        images: [
          "https://images.unsplash.com/photo-1587563871167-1ee9c731aefb?auto=format&fit=crop&w=1200&q=85",
          "https://images.unsplash.com/photo-1600185365926-3a2ce3cdb9eb?auto=format&fit=crop&w=1200&q=85",
          "https://images.unsplash.com/photo-1608231387042-66d1773070a5?auto=format&fit=crop&w=1200&q=85",
          "https://images.unsplash.com/photo-1560769629-975ec94e6a86?auto=format&fit=crop&w=1200&q=85",
        ],
      },
    ],
    sizes: SNEAKER_SIZES,
    tabs: {
      details: {
        summary:
          "Faithful 1:1 terrace construction combining supple full-grain cowhide leather with a tactile split-suede T-toe bumper and low-profile dark gum outsole.",
        highlights: [
          "Metallic gold-foil SAMBA lateral quarter stamp",
          "Serrated leather three-stripes with clean edge paint",
          "Low-profile textured gum rubber cupsole",
          "Archival bluebird woven tongue label",
        ],
      },
      materials: [
        "Upper: Full-grain leather with split-suede T-toe panel",
        "Lining: Soft synthetic leather collar and footbed cover",
        "Outsole: Natural dark gum rubber",
      ],
      sizeAndFit: [
        "True to standard EU sizing (EU 40–45)",
        "Sleek low-volume terrace silhouette",
      ],
      shippingAndReturns: [
        "3-point QC checked and double-boxed within 24 hours",
        "7-day unworn size swap guarantee",
      ],
      detailImage:
        "https://images.unsplash.com/photo-1560769629-975ec94e6a86?auto=format&fit=crop&w=1200&q=85",
    },
  },
  {
    id: "snk-06",
    gender: "women",
    slug: "nike-sb-dunk-grey-fog",
    name: "Nike Dunk Low Grey Fog",
    category: "Sneakers",
    subCategory: "Nike",
    badge: "New Arrival",
    rating: 4.8,
    reviewCount: 118,
    price: 4590,
    originalPrice: 6600,
    discountLabel: "30% OFF",
    shortDescription:
      "Clean two-tone neutral palette pairing crisp white leather base panels with cool Grey Fog overlays and matching outsole.",
    colors: [
      {
        name: "Grey Fog / White",
        hex: "#B8BCC2",
        images: [
          "https://images.unsplash.com/photo-1552346154-21d32810aba3?auto=format&fit=crop&w=1200&q=85",
          "https://images.unsplash.com/photo-1579338559194-a162d19bf842?auto=format&fit=crop&w=1200&q=85",
          "https://images.unsplash.com/photo-1595950653106-6c9ebd614d3a?auto=format&fit=crop&w=1200&q=85",
          "https://images.unsplash.com/photo-1600269452121-4f2416e55c28?auto=format&fit=crop&w=1200&q=85",
        ],
      },
    ],
    sizes: SNEAKER_SIZES,
    tabs: {
      details: {
        summary:
          "Understated neutral color-blocking that pairs effortlessly with black, grey, or washed-bone cargos and hoodies.",
        highlights: [
          "Smooth matte leather upper with clean stitch perimeter",
          "Padded low-cut mesh collar",
          "Lightweight EVA midsole wedge",
        ],
      },
      materials: [
        "Upper: 100% smooth cowhide leather",
        "Outsole: Concentric pivot rubber cupsole",
      ],
      sizeAndFit: [
        "True to EU sneaker size (40–45)",
        "Comfortable everyday midfoot width",
      ],
      shippingAndReturns: [
        "Dispatched within 24 hours across Bangladesh",
        "7-day size exchange on unworn pairs",
      ],
      detailImage:
        "https://images.unsplash.com/photo-1579338559194-a162d19bf842?auto=format&fit=crop&w=1200&q=85",
    },
  },

  // ================= GARMENTS =================
  {
    id: "grm-01",
    gender: "unisex",
    slug: "dreevv-480gsm-boxy-hoodie",
    name: "Dreevv 480GSM Heavyweight Boxy Hoodie",
    category: "Garments",
    subCategory: "Hoodies",
    badge: "New Arrival",
    rating: 4.9,
    reviewCount: 128,
    price: 2890,
    originalPrice: 4300,
    discountLabel: "33% OFF",
    shortDescription:
      "Ultra-dense 480GSM combed cotton French terry hoodie cut with dropped shoulders, a double-lined hood, and clean drawcord-free neckline.",
    colors: [
      {
        name: "Charcoal Gray",
        hex: "#2D2E32",
        images: [
          "https://images.unsplash.com/photo-1556821840-3a63f95609a7?auto=format&fit=crop&w=1200&q=85",
          "https://images.unsplash.com/photo-1578587018452-892bacefd3f2?auto=format&fit=crop&w=1200&q=85",
          "https://images.unsplash.com/photo-1509631179647-0177331693ae?auto=format&fit=crop&w=1200&q=85",
          "https://images.unsplash.com/photo-1620799140408-edc6dcb6d633?auto=format&fit=crop&w=1200&q=85",
          "https://images.unsplash.com/photo-1515886657613-9f3515b0c78f?auto=format&fit=crop&w=1200&q=85",
        ],
      },
      {
        name: "Washed Bone",
        hex: "#E6E2D8",
        images: [
          "https://images.unsplash.com/photo-1620799140408-edc6dcb6d633?auto=format&fit=crop&w=1200&q=85",
          "https://images.unsplash.com/photo-1556821840-3a63f95609a7?auto=format&fit=crop&w=1200&q=85",
          "https://images.unsplash.com/photo-1578587018452-892bacefd3f2?auto=format&fit=crop&w=1200&q=85",
          "https://images.unsplash.com/photo-1515886657613-9f3515b0c78f?auto=format&fit=crop&w=1200&q=85",
        ],
      },
      {
        name: "Jet Black",
        hex: "#111111",
        images: [
          "https://images.unsplash.com/photo-1509631179647-0177331693ae?auto=format&fit=crop&w=1200&q=85",
          "https://images.unsplash.com/photo-1556821840-3a63f95609a7?auto=format&fit=crop&w=1200&q=85",
          "https://images.unsplash.com/photo-1620799140408-edc6dcb6d633?auto=format&fit=crop&w=1200&q=85",
          "https://images.unsplash.com/photo-1578587018452-892bacefd3f2?auto=format&fit=crop&w=1200&q=85",
        ],
      },
    ],
    sizes: GARMENT_SIZES,
    tabs: {
      details: {
        summary:
          "Patterned in-house for an architectural boxy drape that holds structure all day without sagging. Pre-shrunk enzyme wash gives a matte vintage hand-feel out of the bag.",
        highlights: [
          "Double-layered self-fabric hood stands structured around the neck",
          "No-drawstring minimalist collar construction",
          "Dense 2x2 ribbed cuffs and cropped-boxy waistband",
          "Cover-stitched seams throughout for zero-twist longevity",
        ],
      },
      materials: [
        "Body: 100% ring-spun organic cotton French terry (480 GSM)",
        "Ribbing: 95% cotton, 5% elastane high-recovery 2x2 rib",
        "Pre-shrunk garment-dyed finish — zero shrinkage in cold wash",
        "Care: Machine wash cold inside-out, lay flat or hang dry",
      ],
      sizeAndFit: [
        "Relaxed boxy fit with dropped shoulder seam (S–XXL)",
        "Take your regular size for the intended oversized streetwear drape",
        "Model is 5'11\" (180 cm) and wears size L",
      ],
      shippingAndReturns: [
        "Packed in reusable frosted matte garment zip bag",
        "Express 24–48h delivery in Dhaka; 2–4 days nationwide",
        "7-day size exchange on unwashed garments with tags attached",
      ],
      detailImage:
        "https://images.unsplash.com/photo-1620799140408-edc6dcb6d633?auto=format&fit=crop&w=1200&q=85",
    },
  },
  {
    id: "grm-02",
    gender: "unisex",
    slug: "dreevv-280gsm-drop-shoulder-tee",
    name: "Dreevv 280GSM Drop-Shoulder Tee",
    category: "Garments",
    subCategory: "Oversized Tees",
    badge: "Bestseller",
    rating: 4.8,
    reviewCount: 245,
    price: 1390,
    originalPrice: 1990,
    discountLabel: "30% OFF",
    shortDescription:
      "Heavyweight 280GSM combed jersey tee featuring a thick 2.8cm high-ribbed crew collar that never bacon-wrinkles.",
    colors: [
      {
        name: "Optic White",
        hex: "#F5F5F3",
        images: [
          "https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?auto=format&fit=crop&w=1200&q=85",
          "https://images.unsplash.com/photo-1583743814966-8936f5b7be1a?auto=format&fit=crop&w=1200&q=85",
          "https://images.unsplash.com/photo-1562157873-818bc0726f68?auto=format&fit=crop&w=1200&q=85",
          "https://images.unsplash.com/photo-1576566588028-4147f3842f27?auto=format&fit=crop&w=1200&q=85",
        ],
      },
      {
        name: "Pitch Black",
        hex: "#121212",
        images: [
          "https://images.unsplash.com/photo-1583743814966-8936f5b7be1a?auto=format&fit=crop&w=1200&q=85",
          "https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?auto=format&fit=crop&w=1200&q=85",
          "https://images.unsplash.com/photo-1562157873-818bc0726f68?auto=format&fit=crop&w=1200&q=85",
          "https://images.unsplash.com/photo-1576566588028-4147f3842f27?auto=format&fit=crop&w=1200&q=85",
        ],
      },
    ],
    sizes: GARMENT_SIZES,
    tabs: {
      details: {
        summary:
          "Engineered as the ultimate opaque daily tee. Heavyweight 280GSM single jersey drapes cleanly away from the body with zero transparency even in Optic White.",
        highlights: [
          "Reinforced 2.8 cm high-density collar rib holds crisp circular shape",
          "Half-elbow sleeve length with clean twin-needle hem",
          "Subtle tonal woven DREEVV tab at lower left hem",
          "Pre-washed for zero shrinkage",
        ],
      },
      materials: [
        "100% long-staple combed cotton jersey (280 GSM)",
        "Collar: 1x1 heavy cotton-spandex rib",
        "Breathable natural weave suited for year-round wear",
      ],
      sizeAndFit: [
        "Oversized boxy streetwear cut (S–XXL)",
        "Choose your true size for relaxed drop-shoulder fit, or size down for standard fit",
      ],
      shippingAndReturns: [
        "Ships within 24 hours in matte branded garment pouch",
        "Nationwide express courier with live tracking",
        "7-day size exchange on unworn tees",
      ],
      detailImage:
        "https://images.unsplash.com/photo-1562157873-818bc0726f68?auto=format&fit=crop&w=1200&q=85",
    },
  },
  {
    id: "grm-03",
    gender: "men",
    slug: "matte-nylon-coach-track-jacket",
    name: "Technical Matte Nylon Track Jacket",
    category: "Garments",
    subCategory: "Jackets",
    badge: "New Arrival",
    rating: 4.9,
    reviewCount: 76,
    price: 3690,
    originalPrice: 5200,
    discountLabel: "29% OFF",
    shortDescription:
      "Water-repellent crinkled Taslan nylon shell with concealed two-way metal zip, mesh lining, and bungee hem toggles.",
    colors: [
      {
        name: "Obsidian Matte",
        hex: "#16171A",
        images: [
          "https://images.unsplash.com/photo-1551028719-00167b16eac5?auto=format&fit=crop&w=1200&q=85",
          "https://images.unsplash.com/photo-1591047139829-d91aecb6caea?auto=format&fit=crop&w=1200&q=85",
          "https://images.unsplash.com/photo-1544022613-e87ca75a784a?auto=format&fit=crop&w=1200&q=85",
          "https://images.unsplash.com/photo-1509631179647-0177331693ae?auto=format&fit=crop&w=1200&q=85",
        ],
      },
      {
        name: "Olive Slate",
        hex: "#4A4E45",
        images: [
          "https://images.unsplash.com/photo-1591047139829-d91aecb6caea?auto=format&fit=crop&w=1200&q=85",
          "https://images.unsplash.com/photo-1551028719-00167b16eac5?auto=format&fit=crop&w=1200&q=85",
          "https://images.unsplash.com/photo-1544022613-e87ca75a784a?auto=format&fit=crop&w=1200&q=85",
          "https://images.unsplash.com/photo-1509631179647-0177331693ae?auto=format&fit=crop&w=1200&q=85",
        ],
      },
    ],
    sizes: GARMENT_SIZES,
    tabs: {
      details: {
        summary:
          "A lightweight outer layer built for transitional weather and evening rides. Features articulated raglan sleeves and hidden zip welt pockets.",
        highlights: [
          "Two-way brushed gunmetal YKK-grade front zipper",
          "Internal cord-lock hem cinch for customizable cropped silhouette",
          "Elasticated cuffs and breathable micro-mesh body lining",
          "DWR finish sheds light rain effortlessly",
        ],
      },
      materials: [
        "Shell: 100% dry-touch crinkled Taslan nylon (165 GSM)",
        "Lining: 100% breathable polyester micro-mesh",
        "Hardware: Matte gunmetal alloy zip pulls and cord locks",
      ],
      sizeAndFit: [
        "Relaxed layering fit — designed to fit comfortably over a heavyweight hoodie",
        "True to size (S–XXL)",
      ],
      shippingAndReturns: [
        "QC checked for zipper action and seam finish prior to dispatch",
        "Express nationwide delivery in 1–3 business days",
        "7-day hassle-free size exchange",
      ],
      detailImage:
        "https://images.unsplash.com/photo-1591047139829-d91aecb6caea?auto=format&fit=crop&w=1200&q=85",
    },
  },
  {
    id: "grm-04",
    gender: "women",
    slug: "wide-leg-piped-track-pants",
    name: "Wide-Leg Architectural Track Pants",
    category: "Garments",
    subCategory: "Track Pants",
    rating: 4.7,
    reviewCount: 94,
    price: 2390,
    originalPrice: 3200,
    discountLabel: "25% OFF",
    shortDescription:
      "Relaxed straight-wide leg track trouser with stitched front pintuck crease and ankle zip gussets that drape cleanly over chunkier sneakers.",
    colors: [
      {
        name: "Carbon Black",
        hex: "#151515",
        images: [
          "https://images.unsplash.com/photo-1624378439575-d8705ad7ae80?auto=format&fit=crop&w=1200&q=85",
          "https://images.unsplash.com/photo-1552902865-b72c031ac5ea?auto=format&fit=crop&w=1200&q=85",
          "https://images.unsplash.com/photo-1515886657613-9f3515b0c78f?auto=format&fit=crop&w=1200&q=85",
          "https://images.unsplash.com/photo-1509631179647-0177331693ae?auto=format&fit=crop&w=1200&q=85",
        ],
      },
      {
        name: "Heather Ash",
        hex: "#B5B6BA",
        images: [
          "https://images.unsplash.com/photo-1552902865-b72c031ac5ea?auto=format&fit=crop&w=1200&q=85",
          "https://images.unsplash.com/photo-1624378439575-d8705ad7ae80?auto=format&fit=crop&w=1200&q=85",
          "https://images.unsplash.com/photo-1515886657613-9f3515b0c78f?auto=format&fit=crop&w=1200&q=85",
          "https://images.unsplash.com/photo-1509631179647-0177331693ae?auto=format&fit=crop&w=1200&q=85",
        ],
      },
    ],
    sizes: GARMENT_SIZES,
    tabs: {
      details: {
        summary:
          "Bridging tailored trousers and athletic warmup pants. Permanent stitched center pintucks keep a crisp vertical line from hip to sneaker vamp.",
        highlights: [
          "Concealed ankle side-zips allow flared or straight stacking over footwear",
          "Deep zippered side pockets + rear welt pocket",
          "Encased elastic waistband with internal flat woven drawcord",
        ],
      },
      materials: [
        "Double-knit 340 GSM interlock scuba-jersey blend (72% cotton, 28% polyester)",
        "Smooth anti-pill exterior finish",
      ],
      sizeAndFit: [
        "Relaxed wide-straight leg cut (S–XXL)",
        "Sits comfortably at natural waist with generous thigh ease",
      ],
      shippingAndReturns: [
        "Dispatched within 24 hours across Bangladesh",
        "7-day easy size exchange on unworn trousers",
      ],
      detailImage:
        "https://images.unsplash.com/photo-1552902865-b72c031ac5ea?auto=format&fit=crop&w=1200&q=85",
    },
  },

  // ================= JERSEYS =================
  {
    id: "jrs-01",
    gender: "unisex",
    slug: "real-madrid-home-player-issue-jersey",
    name: "Real Madrid Home Player Issue Jersey",
    category: "Jerseys",
    subCategory: "Real Madrid",
    badge: "New Arrival",
    rating: 4.9,
    reviewCount: 204,
    price: 1890,
    originalPrice: 2700,
    discountLabel: "30% OFF",
    shortDescription:
      "Authentic player-version jacquard breathable knit in crisp royal white with heat-applied 3D TPU club crest and engineered side mesh.",
    colors: [
      {
        name: "Crystal White / Charcoal",
        hex: "#F6F6F4",
        images: [
          "https://images.unsplash.com/photo-1581655353564-df123a1eb820?auto=format&fit=crop&w=1200&q=85",
          "https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?auto=format&fit=crop&w=1200&q=85",
          "https://images.unsplash.com/photo-1562157873-818bc0726f68?auto=format&fit=crop&w=1200&q=85",
          "https://images.unsplash.com/photo-1576566588028-4147f3842f27?auto=format&fit=crop&w=1200&q=85",
        ],
      },
      {
        name: "Obsidian Away",
        hex: "#151619",
        images: [
          "https://images.unsplash.com/photo-1583743814966-8936f5b7be1a?auto=format&fit=crop&w=1200&q=85",
          "https://images.unsplash.com/photo-1581655353564-df123a1eb820?auto=format&fit=crop&w=1200&q=85",
          "https://images.unsplash.com/photo-1562157873-818bc0726f68?auto=format&fit=crop&w=1200&q=85",
          "https://images.unsplash.com/photo-1576566588028-4147f3842f27?auto=format&fit=crop&w=1200&q=85",
        ],
      },
    ],
    sizes: GARMENT_SIZES,
    tabs: {
      details: {
        summary:
          "Player-issue pitch specification crafted with micro-ventilated houndstooth jacquard fabric, razor-sharp heat-transferred crest, and athletic curved hem.",
        highlights: [
          "3D textured silicone-TPU heat-applied club crest and shoulder stripes",
          "Laser-perforated underarm and flank airflow zones",
          "Ribbed V-neck collar with tonal trim",
          "Authentic lower-hem authentication jock tag",
        ],
      },
      materials: [
        "100% recycled high-wicking micro-jacquard polyester (155 GSM)",
        "Cold gentle wash inside-out; do not iron over crest transfers",
      ],
      sizeAndFit: [
        "Slim athletic player-version cut (S–XXL)",
        "Size up 1 size if you prefer a relaxed streetwear fit over tees",
      ],
      shippingAndReturns: [
        "Packed flat in frosted protective jersey zip bag",
        "24–48h Dhaka delivery; 2–4 days nationwide",
        "7-day unworn size exchange guarantee",
      ],
      detailImage:
        "https://images.unsplash.com/photo-1581655353564-df123a1eb820?auto=format&fit=crop&w=1200&q=85",
    },
  },
  {
    id: "jrs-02",
    gender: "men",
    slug: "fc-barcelona-home-player-edition-jersey",
    name: "FC Barcelona Split Home Player Jersey",
    category: "Jerseys",
    subCategory: "FC Barcelona",
    badge: "Bestseller",
    rating: 4.9,
    reviewCount: 189,
    price: 1890,
    originalPrice: 2700,
    discountLabel: "30% OFF",
    shortDescription:
      "Heritage half-and-half Blaugrana blocking in lightweight Dri-FIT ADV-inspired engineered rib knit with centered crest.",
    colors: [
      {
        name: "Blaugrana / Gold",
        hex: "#7A162C",
        images: [
          "https://images.unsplash.com/photo-1518091043644-c1d4457512c6?auto=format&fit=crop&w=1200&q=85",
          "https://images.unsplash.com/photo-1551958219-acbc608c6377?auto=format&fit=crop&w=1200&q=85",
          "https://images.unsplash.com/photo-1577212017184-80cc0da11082?auto=format&fit=crop&w=1200&q=85",
          "https://images.unsplash.com/photo-1522778119026-d647f0596c20?auto=format&fit=crop&w=1200&q=85",
        ],
      },
      {
        name: "Midnight Away Black",
        hex: "#121316",
        images: [
          "https://images.unsplash.com/photo-1551958219-acbc608c6377?auto=format&fit=crop&w=1200&q=85",
          "https://images.unsplash.com/photo-1518091043644-c1d4457512c6?auto=format&fit=crop&w=1200&q=85",
          "https://images.unsplash.com/photo-1577212017184-80cc0da11082?auto=format&fit=crop&w=1200&q=85",
          "https://images.unsplash.com/photo-1522778119026-d647f0596c20?auto=format&fit=crop&w=1200&q=85",
        ],
      },
    ],
    sizes: GARMENT_SIZES,
    tabs: {
      details: {
        summary:
          "Paying homage to the 1899 founding shirt with split deep royal blue and crimson panels, raised directional knit texture, and central badge placement.",
        highlights: [
          "Engineered directional knit rib pattern throughout chest & back",
          "Woven-look heat-sealed central club crest",
          "Moisture-wicking collar and sleeve cuffs",
        ],
      },
      materials: [
        "100% breathable engineered performance knit polyester",
        "Wash cold inside-out, hang dry",
      ],
      sizeAndFit: [
        "Player-edition tailored fit (S–XXL)",
        "Order one size up for relaxed casual streetwear drape",
      ],
      shippingAndReturns: [
        "3-point QC checked for print alignment and stitch finish",
        "7-day size exchange policy across Bangladesh",
      ],
      detailImage:
        "https://images.unsplash.com/photo-1518091043644-c1d4457512c6?auto=format&fit=crop&w=1200&q=85",
    },
  },
  {
    id: "jrs-03",
    gender: "unisex",
    slug: "manchester-united-terrace-third-jersey",
    name: "Manchester United Off-White Terrace Jersey",
    category: "Jerseys",
    subCategory: "Premier League",
    badge: "New Arrival",
    rating: 4.8,
    reviewCount: 112,
    price: 1790,
    originalPrice: 2500,
    discountLabel: "28% OFF",
    shortDescription:
      "Clean off-white streetwear football shirt featuring heritage trefoil mark, minimalist devil crest, and subtle tri-band chest stripe.",
    colors: [
      {
        name: "Chalk Off-White",
        hex: "#EFECE6",
        images: [
          "https://images.unsplash.com/photo-1522778119026-d647f0596c20?auto=format&fit=crop&w=1200&q=85",
          "https://images.unsplash.com/photo-1577212017184-80cc0da11082?auto=format&fit=crop&w=1200&q=85",
          "https://images.unsplash.com/photo-1551958219-acbc608c6377?auto=format&fit=crop&w=1200&q=85",
          "https://images.unsplash.com/photo-1518091043644-c1d4457512c6?auto=format&fit=crop&w=1200&q=85",
        ],
      },
    ],
    sizes: GARMENT_SIZES,
    tabs: {
      details: {
        summary:
          "Built specifically for off-pitch terrace styling — pairs effortlessly with Samba OGs, Handball Spezials, and wide-leg track pants.",
        highlights: [
          "Heritage embroidered trefoil & minimalist club icon",
          "Flat-knit ribbed crew collar and cuffs",
          "Breathable piqué mesh construction",
        ],
      },
      materials: [
        "100% soft-touch micro-piqué performance polyester",
      ],
      sizeAndFit: [
        "Standard stadium/streetwear fit (S–XXL)",
        "True to size for relaxed everyday wear",
      ],
      shippingAndReturns: [
        "Dispatched within 24 hours nationwide",
        "7-day unworn size exchange",
      ],
      detailImage:
        "https://images.unsplash.com/photo-1522778119026-d647f0596c20?auto=format&fit=crop&w=1200&q=85",
    },
  },
  {
    id: "jrs-04",
    gender: "men",
    slug: "arsenal-retro-long-sleeve-classic-jersey",
    name: "Arsenal Heritage Retro Club Jersey",
    category: "Jerseys",
    subCategory: "Retro Classics",
    rating: 4.9,
    reviewCount: 96,
    price: 1990,
    originalPrice: 2800,
    discountLabel: "29% OFF",
    shortDescription:
      "Archival nineties-inspired club silhouette with contrast white sleeves, fold-over polo rib collar, and vintage woven cannon badge.",
    colors: [
      {
        name: "Crimson / Chalk White",
        hex: "#9E1B24",
        images: [
          "https://images.unsplash.com/photo-1577212017184-80cc0da11082?auto=format&fit=crop&w=1200&q=85",
          "https://images.unsplash.com/photo-1551958219-acbc608c6377?auto=format&fit=crop&w=1200&q=85",
          "https://images.unsplash.com/photo-1522778119026-d647f0596c20?auto=format&fit=crop&w=1200&q=85",
          "https://images.unsplash.com/photo-1518091043644-c1d4457512c6?auto=format&fit=crop&w=1200&q=85",
        ],
      },
    ],
    sizes: GARMENT_SIZES,
    tabs: {
      details: {
        summary:
          "Boxier archival nineties cut with tonal jacquard shadow striping and embroidered crest.",
        highlights: [
          "Structured fold-over rib polo collar",
          "Embroidered vintage crest & woven hem label",
          "Relaxed retro boxy silhouette",
        ],
      },
      materials: [
        "Heavyweight retro jacquard knit polyester (185 GSM)",
      ],
      sizeAndFit: [
        "Relaxed retro boxy fit (S–XXL)",
        "True to size",
      ],
      shippingAndReturns: [
        "Ships nationwide within 24 hours",
        "7-day hassle-free size exchange",
      ],
      detailImage:
        "https://images.unsplash.com/photo-1577212017184-80cc0da11082?auto=format&fit=crop&w=1200&q=85",
    },
  },

  // ================= CAPS =================
  {
    id: "cap-01",
    gender: "unisex",
    slug: "structured-6-panel-twill-cap",
    name: "Dreevv 6-Panel Brushed Twill Cap",
    category: "Caps",
    subCategory: "Baseball",
    badge: "Bestseller",
    rating: 4.9,
    reviewCount: 186,
    price: 1090,
    originalPrice: 1590,
    discountLabel: "31% OFF",
    shortDescription:
      "Mid-crown structured 6-panel baseball cap in heavy brushed chino twill with tonal raised embroidery and brushed metal buckle strap.",
    colors: [
      {
        name: "Washed Charcoal",
        hex: "#262729",
        images: [
          "https://images.unsplash.com/photo-1588850561407-ed78c282e89b?auto=format&fit=crop&w=1200&q=85",
          "https://images.unsplash.com/photo-1534215754734-18e55d13e346?auto=format&fit=crop&w=1200&q=85",
          "https://images.unsplash.com/photo-1521369909029-2afed882baee?auto=format&fit=crop&w=1200&q=85",
          "https://images.unsplash.com/photo-1575428652377-a2d80e2277fc?auto=format&fit=crop&w=1200&q=85",
        ],
      },
      {
        name: "Ecru Canvas",
        hex: "#EAE5DA",
        images: [
          "https://images.unsplash.com/photo-1534215754734-18e55d13e346?auto=format&fit=crop&w=1200&q=85",
          "https://images.unsplash.com/photo-1588850561407-ed78c282e89b?auto=format&fit=crop&w=1200&q=85",
          "https://images.unsplash.com/photo-1521369909029-2afed882baee?auto=format&fit=crop&w=1200&q=85",
          "https://images.unsplash.com/photo-1575428652377-a2d80e2277fc?auto=format&fit=crop&w=1200&q=85",
        ],
      },
    ],
    sizes: ONE_SIZE,
    tabs: {
      details: {
        summary:
          "Built with buckram-reinforced front panels that maintain a clean crown silhouette without collapsing, paired with a pre-curved 8-row stitched brim.",
        highlights: [
          "3D high-density tonal front embroidery",
          "Self-fabric tuck-away back strap with matte antique-silver tri-glide buckle",
          "Embroidered ventilation eyelets across all 6 panels",
          "Moisture-wicking interior cotton sweatband",
        ],
      },
      materials: [
        "Crown & Brim: 100% heavyweight 10oz brushed cotton bull twill",
        "Sweatband: Soft 100% cotton twill tape",
        "Spot clean with damp cloth and mild detergent",
      ],
      sizeAndFit: [
        "Adjustable One Size — fits head circumferences 55 cm to 60.5 cm comfortably",
        "Mid-depth crown sits naturally above the ears",
      ],
      shippingAndReturns: [
        "Shipped inside a crush-proof rigid cardboard box so the crown arrives pristine",
        "24–48h Dhaka delivery; 2–4 days nationwide",
      ],
      detailImage:
        "https://images.unsplash.com/photo-1534215754734-18e55d13e346?auto=format&fit=crop&w=1200&q=85",
    },
  },
  {
    id: "cap-02",
    gender: "men",
    slug: "archival-fitted-flat-brim-cap",
    name: "Archival Structured Fitted Cap",
    category: "Caps",
    subCategory: "Fitted",
    badge: "New Arrival",
    rating: 4.8,
    reviewCount: 64,
    price: 1290,
    originalPrice: 1790,
    discountLabel: "28% OFF",
    shortDescription:
      "Crisp wool-blend high-crown fitted silhouette with classic kelly-green undervisor and satin interior taping.",
    colors: [
      {
        name: "Midnight Navy",
        hex: "#1B2230",
        images: [
          "https://images.unsplash.com/photo-1521369909029-2afed882baee?auto=format&fit=crop&w=1200&q=85",
          "https://images.unsplash.com/photo-1588850561407-ed78c282e89b?auto=format&fit=crop&w=1200&q=85",
          "https://images.unsplash.com/photo-1575428652377-a2d80e2277fc?auto=format&fit=crop&w=1200&q=85",
          "https://images.unsplash.com/photo-1534215754734-18e55d13e346?auto=format&fit=crop&w=1200&q=85",
        ],
      },
    ],
    sizes: ONE_SIZE,
    tabs: {
      details: {
        summary:
          "Inspired by nineties stadium fitted headwear, updated with an internal flex-comfort sweatband so One Size adapts cleanly from 56 cm to 59.5 cm.",
        highlights: [
          "Structured high-profile 6-panel wool-serge crown",
          "Contrast classic archival green underbrim reduces glare",
          "Stretch-fit internal comfort band",
        ],
      },
      materials: [
        "80% acrylic wool-touch serge, 20% combed cotton",
        "Satin-taped interior seams",
      ],
      sizeAndFit: [
        "Stretch-fitted One Size (56 cm – 59.5 cm)",
        "Flat visor can be worn straight or hand-curved to preference",
      ],
      shippingAndReturns: [
        "Box-packed to prevent crown creasing in transit",
        "7-day return/exchange on unworn headwear",
      ],
      detailImage:
        "https://images.unsplash.com/photo-1575428652377-a2d80e2277fc?auto=format&fit=crop&w=1200&q=85",
    },
  },
  {
    id: "cap-03",
    gender: "women",
    slug: "ribbed-fisherman-cuff-beanie",
    name: "Heavy Ribbed Fisherman Beanie",
    category: "Caps",
    subCategory: "Beanies",
    rating: 4.8,
    reviewCount: 53,
    price: 890,
    originalPrice: 1290,
    discountLabel: "31% OFF",
    shortDescription:
      "Dense 7-gauge merino-blend ribbed cuff beanie with clean 4-dart crown shaping and minimal woven clip label.",
    colors: [
      {
        name: "Graphite",
        hex: "#3A3B3E",
        images: [
          "https://images.unsplash.com/photo-1576871337622-98d48d1cf531?auto=format&fit=crop&w=1200&q=85",
          "https://images.unsplash.com/photo-1588850561407-ed78c282e89b?auto=format&fit=crop&w=1200&q=85",
          "https://images.unsplash.com/photo-1521369909029-2afed882baee?auto=format&fit=crop&w=1200&q=85",
          "https://images.unsplash.com/photo-1534215754734-18e55d13e346?auto=format&fit=crop&w=1200&q=85",
        ],
      },
      {
        name: "Oatmeal",
        hex: "#D6CFC2",
        images: [
          "https://images.unsplash.com/photo-1534215754734-18e55d13e346?auto=format&fit=crop&w=1200&q=85",
          "https://images.unsplash.com/photo-1576871337622-98d48d1cf531?auto=format&fit=crop&w=1200&q=85",
          "https://images.unsplash.com/photo-1588850561407-ed78c282e89b?auto=format&fit=crop&w=1200&q=85",
          "https://images.unsplash.com/photo-1521369909029-2afed882baee?auto=format&fit=crop&w=1200&q=85",
        ],
      },
    ],
    sizes: ONE_SIZE,
    tabs: {
      details: {
        summary:
          "Knit on vintage circular machines with zero side seams for superior stretch recovery that never bags out.",
        highlights: [
          "Double-turn fold-over cuff for adjustable ear coverage",
          "4-point fashioning darts at crown apex",
          "Soft itch-free yarn finish",
        ],
      },
      materials: [
        "50% fine merino wool, 50% anti-pill acrylic",
        "Hand wash cold and dry flat",
      ],
      sizeAndFit: [
        "Stretch One Size fits all adult head sizes",
        "Shallow fisherman cuff silhouette",
      ],
      shippingAndReturns: [
        "Ships in sealed matte protective sleeve within 24 hours",
        "7-day exchange policy",
      ],
      detailImage:
        "https://images.unsplash.com/photo-1576871337622-98d48d1cf531?auto=format&fit=crop&w=1200&q=85",
    },
  },

  // ================= ACCESSORIES =================
  {
    id: "acc-01",
    gender: "women",
    slug: "cordura-modular-crossbody-bag",
    name: "Cordura Ballistic Crossbody Bag",
    category: "Accessories",
    subCategory: "Crossbody Bags",
    badge: "New Arrival",
    rating: 4.9,
    reviewCount: 89,
    price: 1890,
    originalPrice: 2600,
    discountLabel: "27% OFF",
    shortDescription:
      "Compact 3.5L water-resistant ballistic nylon utility bag with quick-release magnetic buckle and internal padded phone divider.",
    colors: [
      {
        name: "Matte Black",
        hex: "#141414",
        images: [
          "https://images.unsplash.com/photo-1548036328-c9fa89d128fa?auto=format&fit=crop&w=1200&q=85",
          "https://images.unsplash.com/photo-1553062407-98eeb64c6a62?auto=format&fit=crop&w=1200&q=85",
          "https://images.unsplash.com/photo-1622560480605-d83c853bc5c3?auto=format&fit=crop&w=1200&q=85",
          "https://images.unsplash.com/photo-1590874103328-eac38a683ce7?auto=format&fit=crop&w=1200&q=85",
        ],
      },
    ],
    sizes: ONE_SIZE,
    tabs: {
      details: {
        summary:
          "Sized for daily carry essentials — phone, wallet, keys, earbuds, and sunglasses — without bulk over hoodies or jackets.",
        highlights: [
          "Weather-sealed Aquaguard-style main and front zip compartments",
          "38mm jacquard seatbelt-grade adjustable shoulder strap",
          "Internal key tether clip and fleece-lined phone sleeve",
        ],
      },
      materials: [
        "Exterior: 1000D ballistic nylon with polyurethane backing",
        "Lining: 210D ripstop nylon",
      ],
      sizeAndFit: [
        "Dimensions: 23 cm (W) × 16 cm (H) × 7.5 cm (D) — 3.5L capacity",
        "Strap adjusts from 72 cm to 138 cm for high-chest or hip carry",
      ],
      shippingAndReturns: [
        "Dispatched within 24 hours across Bangladesh",
        "7-day return/exchange guarantee",
      ],
      detailImage:
        "https://images.unsplash.com/photo-1553062407-98eeb64c6a62?auto=format&fit=crop&w=1200&q=85",
    },
  },
  {
    id: "acc-02",
    gender: "unisex",
    slug: "dreevv-heavy-rib-crew-socks-3pack",
    name: "Dreevv Cushioned Rib Crew Socks (3-Pack)",
    category: "Accessories",
    subCategory: "Crew Socks",
    badge: "Bestseller",
    rating: 4.9,
    reviewCount: 152,
    price: 790,
    originalPrice: 1150,
    discountLabel: "31% OFF",
    shortDescription:
      "Thick terry-cushioned footbed crew socks with high-compression arch rib and clean tonal engineered ankle wordmark.",
    colors: [
      {
        name: "Optic White / Black Pack",
        hex: "#F2F2F0",
        images: [
          "https://images.unsplash.com/photo-1586350977771-b3b0abd50c82?auto=format&fit=crop&w=1200&q=85",
          "https://images.unsplash.com/photo-1582966772680-860e372bb558?auto=format&fit=crop&w=1200&q=85",
          "https://images.unsplash.com/photo-1600185365926-3a2ce3cdb9eb?auto=format&fit=crop&w=1200&q=85",
          "https://images.unsplash.com/photo-1595950653106-6c9ebd614d3a?auto=format&fit=crop&w=1200&q=85",
        ],
      },
    ],
    sizes: ONE_SIZE,
    tabs: {
      details: {
        summary:
          "Designed specifically to stack cleanly above low-top sneakers without sliding down the calf.",
        highlights: [
          "Includes 3 pairs per pack",
          "Plush terry-loop heel and forefoot cushioning",
          "Seamless linked toe closure prevents friction",
        ],
      },
      materials: [
        "82% combed organic cotton, 15% polyamide, 3% elastane",
        "Machine wash cold",
      ],
      sizeAndFit: [
        "Stretch One Size fits EU 39–45 comfortably",
        "Mid-calf 18 cm ribbed leg height",
      ],
      shippingAndReturns: [
        "Ships nationwide within 24 hours",
        "Unopened packs eligible for 7-day exchange",
      ],
      detailImage:
        "https://images.unsplash.com/photo-1586350977771-b3b0abd50c82?auto=format&fit=crop&w=1200&q=85",
    },
  },
  {
    id: "acc-03",
    gender: "men",
    slug: "matte-alloy-tactical-webbing-belt",
    name: "Quick-Release Heavy Webbing Belt",
    category: "Accessories",
    subCategory: "Webbing Belts",
    badge: "New Arrival",
    rating: 4.8,
    reviewCount: 61,
    price: 1190,
    originalPrice: 1650,
    discountLabel: "28% OFF",
    shortDescription:
      "High-tensile 38mm nylon webbing belt outfitted with a matte-anodized quick-release metal buckle and laser-etched DREEVV mark.",
    colors: [
      {
        name: "Gunmetal / Black",
        hex: "#1C1D20",
        images: [
          "https://images.unsplash.com/photo-1624222247344-550fb60583dc?auto=format&fit=crop&w=1200&q=85",
          "https://images.unsplash.com/photo-1553062407-98eeb64c6a62?auto=format&fit=crop&w=1200&q=85",
          "https://images.unsplash.com/photo-1548036328-c9fa89d128fa?auto=format&fit=crop&w=1200&q=85",
          "https://images.unsplash.com/photo-1590874103328-eac38a683ce7?auto=format&fit=crop&w=1200&q=85",
        ],
      },
    ],
    sizes: ONE_SIZE,
    tabs: {
      details: {
        summary:
          "Micro-adjustable zero-hole design lets you dial in exact waist tension over cargos, denim, or tailored trousers.",
        highlights: [
          "CNC-finished matte zinc-alloy quick-release buckle",
          "Heat-sealed angled metal tip prevents fraying",
          "Low-profile 38mm belt loop clearance",
        ],
      },
      materials: [
        "Strap: 100% high-density woven nylon webbing",
        "Buckle: Matte black powder-coated alloy",
      ],
      sizeAndFit: [
        "One Size — total length 125 cm (fits waists 28\" to 42\")",
      ],
      shippingAndReturns: [
        "Presented in matte black rigid gift box",
        "24–48h Dhaka delivery; 2–4 days nationwide",
      ],
      detailImage:
        "https://images.unsplash.com/photo-1624222247344-550fb60583dc?auto=format&fit=crop&w=1200&q=85",
    },
  },
  {
    id: "acc-04",
    gender: "unisex",
    slug: "suede-leather-sneaker-care-kit",
    name: "Master Suede & Leather Sneaker Care Kit",
    category: "Accessories",
    subCategory: "Care Kits",
    rating: 4.9,
    reviewCount: 74,
    price: 1290,
    originalPrice: 1750,
    discountLabel: "26% OFF",
    shortDescription:
      "Complete 4-piece cleaning and suede-revival kit formulated safely for brushed calfskin suede, nubuck, mesh, and white midsoles.",
    colors: [
      {
        name: "Studio Kit",
        hex: "#2B2B2B",
        images: [
          "https://images.unsplash.com/photo-1600185365926-3a2ce3cdb9eb?auto=format&fit=crop&w=1200&q=85",
          "https://images.unsplash.com/photo-1608231387042-66d1773070a5?auto=format&fit=crop&w=1200&q=85",
          "https://images.unsplash.com/photo-1587563871167-1ee9c731aefb?auto=format&fit=crop&w=1200&q=85",
          "https://images.unsplash.com/photo-1549298916-b41d501d3772?auto=format&fit=crop&w=1200&q=85",
        ],
      },
    ],
    sizes: ONE_SIZE,
    tabs: {
      details: {
        summary:
          "Keep your rotation box-fresh without harsh solvents or suede discoloration. Cleans up to 40 pairs per bottle.",
        highlights: [
          "150ml plant-derived foaming sneaker cleanser",
          "Dual-bristle hog-hair & brass suede nap brush + gum eraser block",
          "350GSM edgeless microfiber towel",
        ],
      },
      materials: [
        "Biodegradable coconut-derived surfactants (0% bleach or acetone)",
        "Beechwood brush handle",
      ],
      sizeAndFit: [
        "Compact travel zip pouch included (One Size)",
      ],
      shippingAndReturns: [
        "Leak-sealed packaging shipped nationwide within 24 hours",
        "7-day return on unused kits",
      ],
      detailImage:
        "https://images.unsplash.com/photo-1608231387042-66d1773070a5?auto=format&fit=crop&w=1200&q=85",
    },
  },
];

export function getProductBySlug(slug: string): Product | undefined {
  return PRODUCTS.find((item) => item.slug === slug);
}

export function getSimilarSubCategoryProducts(
  product: Product,
  count = 3
): Product[] {
  const sameSubCategory = PRODUCTS.filter(
    (item) =>
      item.id !== product.id && item.subCategory === product.subCategory
  );
  const sameCategoryFallback = PRODUCTS.filter(
    (item) =>
      item.id !== product.id &&
      item.category === product.category &&
      item.subCategory !== product.subCategory
  );
  const otherFallback = PRODUCTS.filter(
    (item) => item.id !== product.id && item.category !== product.category
  );
  return [
    ...sameSubCategory,
    ...sameCategoryFallback,
    ...otherFallback,
  ].slice(0, count);
}

export function getRelatedProducts(product: Product, count = 4): Product[] {
  const sameCategory = PRODUCTS.filter(
    (item) => item.category === product.category && item.id !== product.id
  );
  const otherCategories = PRODUCTS.filter(
    (item) => item.category !== product.category && item.id !== product.id
  );
  return [...sameCategory, ...otherCategories].slice(0, count);
}
