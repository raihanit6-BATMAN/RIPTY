"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  AnimatePresence,
  animate,
  motion,
  useMotionValue,
  useReducedMotion,
  useTransform,
  type PanInfo,
} from "framer-motion";
import {
  ArrowRight,
  ChevronRight,
  Heart,
  Menu,
  Search,
  ShoppingBag,
  User,
  X,
} from "lucide-react";
import { useCart } from "@/src/context/CartContext";
import { announcementConfig } from "@/src/config/announcement";
import { formatPrice, type StoreCategory } from "@/src/config/store";
import type { Product } from "@/src/data/products";
import {
  dispatchCatalogSelection,
  setPendingCatalogSelection,
  type CatalogNavigationPayload,
} from "@/src/lib/catalogNavigation";
import { DreevvDominoLogo } from "@/src/components/layout/DreevvDominoLogo";

type NavMenuKey = "new" | "men" | "women" | "sale";
type MobileDrillKey = NavMenuKey | "riding-gear";

type ProductWithOptionalStock = Product & {
  inStock?: boolean;
  stock?: number;
};

interface SubCategoryItem {
  id: string;
  label: string;
  href: string;
  viewAllLabel: string;
  tagline: string;
  tagBadge?: string;
  catalogPayload?: CatalogNavigationPayload;
  filter: (product: Product) => boolean;
  preferSaleSort?: boolean;
}

interface FeaturedEditorialSpec {
  id: string;
  eyebrow: string;
  title: string;
  subtitle: string;
  href: string;
  editorialImage: string;
  filter: (product: Product) => boolean;
}

interface TopNavItem {
  id: NavMenuKey;
  label: string;
  href: string;
  isAccent?: boolean;
  shopAllLabel: string;
  shopAllHref: string;
  subCategories: readonly SubCategoryItem[];
  featuredSpecs: readonly [FeaturedEditorialSpec, FeaturedEditorialSpec];
}

const SLOT_EASE: [number, number, number, number] = [0.22, 1, 0.36, 1];
const HOVER_CLOSE_DELAY_MS = 120;

const HEART_PARTICLES = [
  { angle: 0, distance: 18 },
  { angle: 60, distance: 19 },
  { angle: 120, distance: 18 },
  { angle: 180, distance: 19 },
  { angle: 240, distance: 18 },
  { angle: 300, distance: 19 },
] as const;

function isProductInStock(product: Product): boolean {
  const candidate = product as ProductWithOptionalStock;
  if (candidate.inStock === false) return false;
  if (typeof candidate.stock === "number" && candidate.stock <= 0) return false;
  return true;
}

function getDiscountSavings(product: Product): number {
  if (!product.originalPrice || product.originalPrice <= product.price) {
    return 0;
  }
  return product.originalPrice - product.price;
}

function isNewArrivalProduct(product: Product): boolean {
  return Boolean(product.badge?.toLowerCase().includes("new"));
}

function isSaleProduct(product: Product): boolean {
  return Boolean(
    (product.originalPrice && product.originalPrice > product.price) ||
      product.discountLabel
  );
}

let cachedLiveNavProducts: Product[] | null = null;

function queryLiveProducts(
  pool: readonly Product[],
  predicate: (product: Product) => boolean,
  count: number,
  preferSaleSort = false
): Product[] {
  const sourcePool = pool.filter((p) =>
    Boolean(p.colors[0]?.images?.some(Boolean))
  );
  if (sourcePool.length === 0) return [];
  const inStockPool = sourcePool.filter(isProductInStock);
  const fallbackPool = sourcePool.filter((p) => !isProductInStock(p));

  const sortPool = (list: Product[]) => {
    if (!preferSaleSort) return list;
    return [...list].sort(
      (a, b) => getDiscountSavings(b) - getDiscountSavings(a)
    );
  };

  const primaryMatches = sortPool(inStockPool.filter(predicate));
  if (primaryMatches.length >= count) {
    return primaryMatches.slice(0, count);
  }

  const pickedIds = new Set(primaryMatches.map((p) => p.id));
  const secondaryInStock = sortPool(
    inStockPool.filter((p) => !pickedIds.has(p.id))
  );

  const combined = [...primaryMatches];
  for (const item of secondaryInStock) {
    if (combined.length >= count) break;
    combined.push(item);
    pickedIds.add(item.id);
  }

  if (combined.length < count) {
    for (const item of fallbackPool.filter(predicate)) {
      if (combined.length >= count) break;
      if (!pickedIds.has(item.id)) {
        combined.push(item);
        pickedIds.add(item.id);
      }
    }
  }

  return combined.slice(0, count);
}

const TOP_NAV_ITEMS: readonly TopNavItem[] = [
  {
    id: "new",
    label: "New",
    href: "/shop?collection=new",
    shopAllLabel: "Shop All New",
    shopAllHref: "/shop?collection=new",
    subCategories: [
      {
        id: "new-arrivals",
        label: "New Arrivals",
        tagBadge: "New",
        href: "/shop?collection=new",
        viewAllLabel: "View all New Arrivals",
        tagline: "Freshly landed Drop 01 sneakers, heels, slides, bags & riding gear.",
        filter: (p) => isNewArrivalProduct(p),
      },
      {
        id: "new-sneakers",
        label: "Grail Sneakers",
        href: "/shop?category=sneakers",
        viewAllLabel: "View all Sneakers",
        tagline: "Travis Scott, Jordan, Yeezy, New Balance, ASICS & LV silhouettes.",
        filter: (p) => p.category === "Sneakers",
      },
      {
        id: "new-heels",
        label: "Women's Heels Edit",
        tagBadge: "New",
        href: "/shop?category=heels",
        viewAllLabel: "View all Heels",
        tagline: "Stiletto pumps, YSL & Jimmy Choo sandals, and pointed ankle boots.",
        filter: (p) => p.category === "Heels",
      },
      {
        id: "new-slides",
        label: "Slides & Clogs",
        href: "/shop?category=slides",
        viewAllLabel: "View all Slides & Clogs",
        tagline: "LV Pool Pillow, Nike Rejuven8, Crocs Echo & Adidas slides.",
        filter: (p) => p.category === "Slides",
      },
      {
        id: "new-bags",
        label: "Bags & Carry",
        href: "/shop?category=bags",
        viewAllLabel: "View all Bags",
        tagline: "Designer side bags, chest slings, gym & travel duffles.",
        filter: (p) => p.category === "Bags",
      },
      {
        id: "new-shop-fit",
        label: "Shop The Fit",
        href: "/#shop-the-fit",
        viewAllLabel: "Explore Shop The Fit",
        tagline: "Complete head-to-toe studio looks curated on one floor.",
        filter: (p) =>
          p.category === "Garments" || p.category === "Sneakers",
      },
    ],
    featuredSpecs: [
      {
        id: "feat-new-1",
        eyebrow: "DROP 01 · 2026",
        title: "Latest Flagship Landings",
        subtitle: "Hand-inspected sneakers, bags & studio releases ready to ship.",
        href: "/shop?collection=new",
        editorialImage: "/images/flagship/card-new.jpg",
        filter: (p) => isNewArrivalProduct(p),
      },
      {
        id: "feat-new-2",
        eyebrow: "FOOTWEAR VAULT",
        title: "Master-Grade Sneaker Rotation",
        subtitle: "Layered suede, mesh & terrace court silhouettes.",
        href: "/shop?category=sneakers",
        editorialImage: "/images/editorial/card-sneakers.jpg",
        filter: (p) => p.category === "Sneakers",
      },
    ],
  },
  {
    id: "men",
    label: "Men",
    href: "/shop?gender=men",
    shopAllLabel: "Shop All Men",
    shopAllHref: "/shop?gender=men",
    subCategories: [
      {
        id: "men-all",
        label: "All Men",
        href: "/shop?gender=men",
        viewAllLabel: "View all Men",
        tagline: "Complete men's & unisex rotation across footwear, bags & riding gear.",
        filter: (p) => p.gender === "men" || p.gender === "unisex",
      },
      {
        id: "men-sneakers",
        label: "Sneakers",
        href: "/shop?gender=men&category=sneakers",
        viewAllLabel: "View all Men's Sneakers",
        tagline: "Jordan, Travis Scott, Yeezy, New Balance, ASICS & Samba classics.",
        filter: (p) =>
          (p.gender === "men" || p.gender === "unisex") &&
          p.category === "Sneakers",
      },
      {
        id: "men-slides",
        label: "Slides & Clogs",
        href: "/shop?gender=men&category=slides",
        viewAllLabel: "View all Slides & Clogs",
        tagline: "Nike Rejuven8, Calm Slides, Crocs Echo & Adidas comfort slides.",
        filter: (p) =>
          (p.gender === "men" || p.gender === "unisex") &&
          p.category === "Slides",
      },
      {
        id: "men-boots",
        label: "Boots",
        href: "/shop?gender=men&category=boots",
        viewAllLabel: "View all Boots",
        tagline: "Polished Chelsea boots & classic Western silhouettes.",
        filter: (p) =>
          (p.gender === "men" || p.gender === "unisex") &&
          p.category === "Boots",
      },
      {
        id: "men-bags",
        label: "Bags",
        href: "/shop?gender=men&category=bags",
        viewAllLabel: "View all Bags",
        tagline: "Chest slings, side bags, Nike/Adidas gym & travel duffles.",
        filter: (p) =>
          (p.gender === "men" || p.gender === "unisex") &&
          p.category === "Bags",
      },
      {
        id: "men-riding-gear",
        label: "Riding Gear",
        tagBadge: "New",
        href: "/shop?gender=men&category=riding-gear",
        viewAllLabel: "View all Riding Gear",
        tagline: "Alpinestars Level 2 protective riding jackets, pants & moto gear.",
        filter: (p) =>
          (p.gender === "men" || p.gender === "unisex") &&
          p.category === "Riding Gear",
      },
      {
        id: "men-accessories",
        label: "Belts & Shoe Care",
        href: "/shop?gender=men&category=accessories",
        viewAllLabel: "View all Accessories",
        tagline: "Designer leather belts, sunglasses & sneaker care cleaners.",
        filter: (p) =>
          (p.gender === "men" || p.gender === "unisex") &&
          (p.category === "Caps" || p.category === "Accessories"),
      },
      {
        id: "men-clothing",
        label: "Clothing & Jerseys",
        href: "/shop?gender=men&category=clothing",
        viewAllLabel: "View all Clothing",
        tagline: "480GSM boxy hoodies, tees & matchday football jerseys.",
        filter: (p) =>
          (p.gender === "men" || p.gender === "unisex") &&
          (p.category === "Garments" || p.category === "Jerseys"),
      },
    ],
    featuredSpecs: [
      {
        id: "feat-men-1",
        eyebrow: "MEN'S ROTATION",
        title: "Men's Streetwear & Footwear",
        subtitle: "Sneakers, Chelsea boots, slides & architectural studio drape.",
        href: "/shop?gender=men",
        editorialImage: "/images/flagship/card-men.jpg",
        filter: (p) =>
          (p.gender === "men" || p.gender === "unisex") &&
          (p.category === "Sneakers" || p.category === "Garments"),
      },
      {
        id: "feat-men-2",
        eyebrow: "MOTO VAULT",
        title: "Armored Riding Gear & Jackets",
        subtitle: "Alpinestars Level 2 riding jackets, pants & moto gear.",
        href: "/shop?gender=men&category=riding-gear",
        editorialImage: "/images/editorial/card-riding.jpg",
        filter: (p) =>
          (p.gender === "men" || p.gender === "unisex") &&
          p.category === "Riding Gear",
      },
    ],
  },
  {
    id: "women",
    label: "Women",
    href: "/shop?gender=women",
    shopAllLabel: "Shop All Women",
    shopAllHref: "/shop?gender=women",
    subCategories: [
      {
        id: "women-all",
        label: "All Women",
        href: "/shop?gender=women",
        viewAllLabel: "View all Women",
        tagline: "Women's heels, ankle boots, unisex sneakers, slides & designer bags.",
        filter: (p) => p.gender === "women" || p.gender === "unisex",
      },
      {
        id: "women-heels",
        label: "Heels & Stilettos",
        tagBadge: "New",
        href: "/shop?gender=women&category=heels",
        viewAllLabel: "View all Heels",
        tagline: "Slingback stilettos, YSL Opyum, Jimmy Choo & Louboutin silhouettes.",
        filter: (p) => p.category === "Heels",
      },
      {
        id: "women-boots",
        label: "Ankle Boots & Sandals",
        href: "/shop?gender=women&category=boots",
        viewAllLabel: "View all Boots",
        tagline: "Patent pointed-toe ankle boots, sock boots & square-toe sandals.",
        filter: (p) =>
          (p.gender === "women" || p.gender === "unisex") &&
          p.category === "Boots",
      },
      {
        id: "women-sneakers",
        label: "Women's Sneakers",
        href: "/shop?gender=women&category=sneakers",
        viewAllLabel: "View all Women's Sneakers",
        tagline: "Travis Scott Shy Pink AJ1, sculpted runners & unisex icons.",
        filter: (p) =>
          (p.gender === "women" || p.gender === "unisex") &&
          p.category === "Sneakers",
      },
      {
        id: "women-bags",
        label: "Designer Side Bags",
        href: "/shop?gender=women&category=bags",
        viewAllLabel: "View all Bags",
        tagline: "Dior, Gucci & Louis Vuitton side bags and everyday carry.",
        filter: (p) =>
          (p.gender === "women" || p.gender === "unisex") &&
          p.category === "Bags",
      },
      {
        id: "women-slides",
        label: "Slides & Clogs",
        href: "/shop?gender=women&category=slides",
        viewAllLabel: "View all Slides & Clogs",
        tagline: "LV Pool Pillow mules, Nike Calm & Crocs Echo comfort pairs.",
        filter: (p) =>
          (p.gender === "women" || p.gender === "unisex") &&
          p.category === "Slides",
      },
      {
        id: "women-accessories",
        label: "Accessories",
        href: "/shop?gender=women&category=accessories",
        viewAllLabel: "View all Accessories",
        tagline: "Belts, sunglasses, headwear & shoe care essentials.",
        filter: (p) =>
          (p.gender === "women" || p.gender === "unisex") &&
          (p.category === "Accessories" || p.category === "Caps"),
      },
    ],
    featuredSpecs: [
      {
        id: "feat-women-1",
        eyebrow: "WOMEN'S FOOTWEAR",
        title: "Heels, Stilettos & Sandals",
        subtitle: "Satin slingbacks, YSL Opyum & pointed ankle boots (EU 36–39).",
        href: "/shop?gender=women&category=heels",
        editorialImage: "/images/flagship/card-heels.jpg",
        filter: (p) => p.category === "Heels",
      },
      {
        id: "feat-women-2",
        eyebrow: "CARRY & ESSENTIALS",
        title: "Designer Side Bags & Carry",
        subtitle: "Dior, Gucci & LV side bags paired with minimalist everyday carry.",
        href: "/shop?gender=women&category=bags",
        editorialImage: "/images/flagship/card-bags.jpg",
        filter: (p) => p.category === "Bags",
      },
    ],
  },
  {
    id: "sale",
    label: "Sale",
    href: "/shop?sale=true",
    isAccent: true,
    shopAllLabel: "Shop All Sale",
    shopAllHref: "/shop?sale=true",
    subCategories: [
      {
        id: "sale-all",
        label: "All Sale",
        href: "/shop?sale=true",
        viewAllLabel: "View all Sale",
        tagline: "Limited-time markdowns across sneakers, slides, bags & heels.",
        filter: (p) => isSaleProduct(p),
        preferSaleSort: true,
      },
      {
        id: "sale-sneakers",
        label: "Sneakers Sale",
        href: "/shop?sale=true&category=sneakers",
        viewAllLabel: "View all Sneakers Sale",
        tagline: "Special pricing on master-grade sneakers while sizes last.",
        filter: (p) => isSaleProduct(p) && p.category === "Sneakers",
        preferSaleSort: true,
      },
      {
        id: "sale-heels",
        label: "Women's Footwear Sale",
        href: "/shop?sale=true&category=heels",
        viewAllLabel: "View all Heels Sale",
        tagline: "Selected heels, sandals & ankle boots at archive value.",
        filter: (p) =>
          isSaleProduct(p) &&
          (p.category === "Heels" || p.gender === "women"),
        preferSaleSort: true,
      },
      {
        id: "sale-bags-slides",
        label: "Bags & Slides Sale",
        href: "/shop?sale=true&category=bags",
        viewAllLabel: "View all Bags Sale",
        tagline: "Savings on side bags, chest slings, gym bags & slides.",
        filter: (p) =>
          isSaleProduct(p) &&
          (p.category === "Bags" || p.category === "Slides"),
        preferSaleSort: true,
      },
    ],
    featuredSpecs: [
      {
        id: "feat-sale-1",
        eyebrow: "ARCHIVE MARKDOWNS",
        title: "Slides & Clogs Value Edit",
        subtitle: "Sculpted comfort slides & everyday clogs while stock lasts.",
        href: "/shop?category=slides",
        editorialImage: "/images/flagship/card-slides.jpg",
        filter: (p) => p.category === "Slides",
      },
      {
        id: "feat-sale-2",
        eyebrow: "BOOTS & CARRY",
        title: "Chelsea Boots & Bags Archive",
        subtitle: "Limited stock markdowns across boots and everyday bags.",
        href: "/shop?sale=true",
        editorialImage: "/images/flagship/card-boots.jpg",
        filter: (p) => p.category === "Boots" || p.category === "Bags",
      },
    ],
  },
];

function isNavItemRouteActive(item: TopNavItem, pathname: string): boolean {
  if (item.id === "new") {
    return pathname === "/shop/new-collection";
  }
  if (item.id === "men") {
    return pathname === "/shop/men";
  }
  if (item.id === "women") {
    return pathname === "/shop/women";
  }
  if (item.id === "sale") {
    return pathname === "/shop/sale";
  }
  return false;
}

interface TopNavTriggerProps {
  item: TopNavItem;
  isRouteActive: boolean;
  isMenuOpen: boolean;
  prefersReducedMotion: boolean | null;
  onEnter: () => void;
  onClickNavigate: () => void;
}

function TopNavTrigger({
  item,
  isRouteActive,
  isMenuOpen,
  prefersReducedMotion,
  onEnter,
  onClickNavigate,
}: TopNavTriggerProps) {
  const [isHovered, setIsHovered] = useState(false);

  // Always high-contrast light-on-dark (transparent hero top OR dark frosted-glass scrolled bar)
  const baseColorClass = item.isAccent
    ? "text-white"
    : isRouteActive || isMenuOpen
      ? "text-[#FF4D5E]"
      : "text-white";

  const hoverDuplicateColorClass = item.isAccent
    ? "text-white"
    : "text-[#FF4D5E]";

  return (
    <motion.div
      whileTap={prefersReducedMotion ? undefined : { scale: 0.94 }}
      transition={{ type: "spring", stiffness: 520, damping: 24 }}
      onMouseEnter={() => {
        setIsHovered(true);
        onEnter();
      }}
      onMouseLeave={() => setIsHovered(false)}
      className="relative flex h-full items-center"
    >
      <Link
        href={item.href}
        onFocus={onEnter}
        onClick={onClickNavigate}
        aria-expanded={isMenuOpen}
        aria-haspopup="true"
        className={`group relative inline-flex items-center gap-1.5 py-1 font-display text-base font-extrabold tracking-[0.04em] uppercase focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white ${
          item.isAccent
            ? "rounded-full bg-[#E11D2E] px-[11px] py-[3px] text-white"
            : ""
        }`}
      >
        <span className="relative block overflow-hidden leading-[1.15]">
          <motion.span
            animate={
              prefersReducedMotion
                ? undefined
                : { y: isHovered || isMenuOpen ? "-100%" : "0%" }
            }
            transition={{ duration: 0.28, ease: SLOT_EASE }}
            className={`block transition-colors duration-150 ${baseColorClass}`}
          >
            {item.label}
          </motion.span>
          {!prefersReducedMotion && (
            <motion.span
              aria-hidden="true"
              initial={{ y: "100%" }}
              animate={{ y: isHovered || isMenuOpen ? "0%" : "100%" }}
              transition={{ duration: 0.28, ease: SLOT_EASE }}
              className={`absolute inset-0 block ${hoverDuplicateColorClass}`}
            >
              {item.label}
            </motion.span>
          )}
        </span>

        {/* Crimson underline sliding in from left */}
        {!item.isAccent && (
          <motion.span
            aria-hidden="true"
            initial={false}
            animate={{
              scaleX: isRouteActive || isMenuOpen || isHovered ? 1 : 0,
            }}
            transition={{ duration: 0.28, ease: SLOT_EASE }}
            style={{ originX: 0 }}
            className="pointer-events-none absolute inset-x-0 bottom-0.5 h-[2px] bg-[#E11D2E]"
          />
        )}
      </Link>
    </motion.div>
  );
}

const MOBILE_DRILL_MENUS: Record<
  MobileDrillKey,
  {
    title: string;
    links: readonly { label: string; href: string }[];
  }
> = {
  new: {
    title: "New",
    links: [
      { label: "New Arrivals", href: "/shop?collection=new" },
      { label: "Sneakers", href: "/shop?category=sneakers" },
      { label: "Heels & Women's Footwear", href: "/shop?category=heels" },
      { label: "Slides & Clogs", href: "/shop?category=slides" },
      { label: "Bags & Carry", href: "/shop?category=bags" },
    ],
  },
  men: {
    title: "Men",
    links: [
      { label: "Sneakers", href: "/shop?gender=men&category=sneakers" },
      { label: "Slides & Clogs", href: "/shop?gender=men&category=slides" },
      { label: "Boots", href: "/shop?gender=men&category=boots" },
      { label: "Bags", href: "/shop?gender=men&category=bags" },
      { label: "Riding Gear", href: "/shop?gender=men&category=riding-gear" },
      { label: "Accessories & Care", href: "/shop?gender=men&category=accessories" },
      { label: "Clothing & Jerseys", href: "/shop?gender=men&category=clothing" },
      { label: "Shop All Men", href: "/shop?gender=men" },
    ],
  },
  women: {
    title: "Women",
    links: [
      { label: "Heels & Stilettos", href: "/shop?gender=women&category=heels" },
      { label: "Ankle Boots & Sandals", href: "/shop?gender=women&category=boots" },
      { label: "Sneakers", href: "/shop?gender=women&category=sneakers" },
      { label: "Designer Side Bags", href: "/shop?gender=women&category=bags" },
      { label: "Slides & Clogs", href: "/shop?gender=women&category=slides" },
      { label: "Accessories", href: "/shop?gender=women&category=accessories" },
      { label: "Shop All Women", href: "/shop?gender=women" },
    ],
  },
  "riding-gear": {
    title: "Riding Gear",
    links: [
      { label: "All Riding Gear", href: "/shop?category=riding-gear" },
      {
        label: "Riding Jackets",
        href: "/shop?category=riding-gear&sub=Riding%20Jackets",
      },
      {
        label: "Riding Pants",
        href: "/shop?category=riding-gear&sub=Riding%20Pants",
      },
      {
        label: "Riding Shoes & Gloves",
        href: "/shop?category=riding-gear&sub=Riding%20Shoes",
      },
    ],
  },
  sale: {
    title: "Sale",
    links: [
      { label: "All Sale", href: "/shop?sale=true" },
      { label: "Sneakers on Sale", href: "/shop?sale=true&category=sneakers" },
      { label: "Women's Footwear on Sale", href: "/shop?sale=true&category=heels" },
      { label: "Bags & Slides on Sale", href: "/shop?sale=true&category=bags" },
    ],
  },
};

export interface NavbarProps {
  liveAnnouncement?: {
    enabled: boolean;
    items: string[];
    href?: string;
  };
  liveProducts?: Product[];
}

export function Navbar({ liveAnnouncement, liveProducts }: NavbarProps = {}) {
  const pathname = usePathname();
  const isHomePage = pathname === "/";
  const prefersReducedMotion = useReducedMotion();

  const [isScrolled, setIsScrolled] = useState(false);
  const [isPastHero, setIsPastHero] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [expandedMobileSection, setExpandedMobileSection] =
    useState<MobileDrillKey | null>(null);
  const [fetchedProducts, setFetchedProducts] = useState<Product[] | null>(
    () => cachedLiveNavProducts
  );
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [isAccountOpen, setIsAccountOpen] = useState(false);
  const [isWishlistOpen, setIsWishlistOpen] = useState(false);

  // Desktop Mega-Menu Hover State
  const [activeMenuId, setActiveMenuId] = useState<NavMenuKey | null>(null);
  const [hoveredSubId, setHoveredSubId] = useState<string | null>(null);
  const closeMenuTimerRef = useRef<number | null>(null);

  // Expressive icon click animation counters
  const [searchPulseKey, setSearchPulseKey] = useState(0);
  const [userPulseKey, setUserPulseKey] = useState(0);
  const [heartBurstKey, setHeartBurstKey] = useState(0);
  const [isHeartFlashing, setIsHeartFlashing] = useState(false);
  const [cartWiggleKey, setCartWiggleKey] = useState(0);

  const { cartCount, wishlistIds, openCart } = useCart();
  const searchInputRef = useRef<HTMLInputElement>(null);
  const heartTimerRef = useRef<number | null>(null);

  const mobileDrawerX = useMotionValue(0);
  const mobileBackdropOpacity = useTransform(mobileDrawerX, [0, 320], [1, 0]);

  const cancelMegaMenuClose = useCallback(() => {
    if (closeMenuTimerRef.current !== null) {
      window.clearTimeout(closeMenuTimerRef.current);
      closeMenuTimerRef.current = null;
    }
  }, []);

  const closeMegaMenuImmediate = useCallback(() => {
    cancelMegaMenuClose();
    setActiveMenuId(null);
    setHoveredSubId(null);
  }, [cancelMegaMenuClose]);

  const scheduleMegaMenuClose = useCallback(() => {
    cancelMegaMenuClose();
    closeMenuTimerRef.current = window.setTimeout(() => {
      setActiveMenuId(null);
      setHoveredSubId(null);
    }, HOVER_CLOSE_DELAY_MS);
  }, [cancelMegaMenuClose]);

  const openMegaMenuFor = useCallback(
    (menuId: NavMenuKey) => {
      cancelMegaMenuClose();
      setIsSearchOpen(false);
      setIsAccountOpen(false);
      setIsWishlistOpen(false);
      setActiveMenuId((prev) => {
        if (prev !== menuId) {
          setHoveredSubId(null);
        }
        return menuId;
      });
    },
    [cancelMegaMenuClose]
  );

  const handleCatalogLinkActivation = useCallback(
    (payload?: CatalogNavigationPayload) => {
      if (payload) {
        setPendingCatalogSelection(payload);
        dispatchCatalogSelection(payload);
      }
      closeMegaMenuImmediate();
      setIsMobileMenuOpen(false);
    },
    [closeMegaMenuImmediate]
  );

  const handleMobileDrawerDragEnd = (
    _: MouseEvent | TouchEvent | PointerEvent,
    info: PanInfo
  ) => {
    if (info.offset.x > 90 || info.velocity.x > 450) {
      setIsMobileMenuOpen(false);
    } else {
      animate(mobileDrawerX, 0, {
        type: "spring",
        bounce: 0.15,
        duration: 0.35,
        velocity: info.velocity.x,
      });
    }
  };

  useEffect(() => {
    return () => {
      if (heartTimerRef.current) {
        window.clearTimeout(heartTimerRef.current);
      }
      if (closeMenuTimerRef.current) {
        window.clearTimeout(closeMenuTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    const handleScroll = () => {
      const y = window.scrollY;
      setIsScrolled(y > 20);
      setIsPastHero(y > window.innerHeight - 90);
    };

    handleScroll();
    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, [pathname]);

  useEffect(() => {
    if (isSearchOpen) {
      searchInputRef.current?.focus();
    }
  }, [isSearchOpen]);

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        closeMegaMenuImmediate();
        setIsMobileMenuOpen(false);
        setIsSearchOpen(false);
        setIsAccountOpen(false);
        setIsWishlistOpen(false);
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [closeMegaMenuImmediate]);

  useEffect(() => {
    if (!isMobileMenuOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, [isMobileMenuOpen]);

  // Hydrate live Neon DB products once for Mega-Menu subcategory previews across all routes
  useEffect(() => {
    if (Array.isArray(liveProducts)) {
      cachedLiveNavProducts = liveProducts;
      setFetchedProducts(liveProducts);
      return;
    }
    if (cachedLiveNavProducts !== null) {
      return;
    }

    let cancelled = false;
    fetch("/api/catalog/preview")
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { products?: Product[] } | null) => {
        if (!cancelled && Array.isArray(data?.products)) {
          cachedLiveNavProducts = data.products;
          setFetchedProducts(data.products);
        }
      })
      .catch(() => {});

    return () => {
      cancelled = true;
    };
  }, [liveProducts]);

  const handleSearchClick = () => {
    closeMegaMenuImmediate();
    setSearchPulseKey((prev) => prev + 1);
    setIsAccountOpen(false);
    setIsWishlistOpen(false);
    setIsSearchOpen((prev) => !prev);
  };

  const handleUserClick = () => {
    closeMegaMenuImmediate();
    setUserPulseKey((prev) => prev + 1);
    setIsSearchOpen(false);
    setIsWishlistOpen(false);
    setIsAccountOpen((prev) => !prev);
  };

  const handleWishlistClick = () => {
    closeMegaMenuImmediate();
    setHeartBurstKey((prev) => prev + 1);
    setIsHeartFlashing(true);
    if (heartTimerRef.current) {
      window.clearTimeout(heartTimerRef.current);
    }
    heartTimerRef.current = window.setTimeout(() => {
      setIsHeartFlashing(false);
    }, 520);

    setIsSearchOpen(false);
    setIsAccountOpen(false);
    setIsWishlistOpen((prev) => !prev);
  };

  const handleCartClick = () => {
    closeMegaMenuImmediate();
    setCartWiggleKey((prev) => prev + 1);
    setIsSearchOpen(false);
    setIsAccountOpen(false);
    setIsWishlistOpen(false);
    openCart();
  };

  const activeMenu = useMemo(
    () => TOP_NAV_ITEMS.find((item) => item.id === activeMenuId) ?? null,
    [activeMenuId]
  );

  const activeSubCategory = useMemo(() => {
    if (!activeMenu || !hoveredSubId) return null;
    return (
      activeMenu.subCategories.find((sub) => sub.id === hoveredSubId) ?? null
    );
  }, [activeMenu, hoveredSubId]);

  const catalogPool = useMemo(
    () => liveProducts ?? fetchedProducts ?? [],
    [liveProducts, fetchedProducts]
  );

  const featuredEditorialCards = useMemo(() => {
    if (!activeMenu) return [];
    return activeMenu.featuredSpecs.map((spec) => ({
      ...spec,
      image: spec.editorialImage,
    }));
  }, [activeMenu]);

  const subCategoryPreviewProducts = useMemo(() => {
    if (!activeSubCategory) return [];
    return queryLiveProducts(
      catalogPool,
      activeSubCategory.filter,
      3,
      Boolean(activeSubCategory.preferSaleSort)
    );
  }, [activeSubCategory, catalogPool]);

  const annEnabled = liveAnnouncement
    ? liveAnnouncement.enabled
    : announcementConfig.enabled;
  const annItems =
    liveAnnouncement && liveAnnouncement.items.length > 0
      ? liveAnnouncement.items
      : announcementConfig.items;
  const annHref = liveAnnouncement?.href || "/shop";

  const showAnnouncementBar =
    annEnabled && annItems.length > 0 && isHomePage && !isPastHero;

  // Crisp White & Crimson Red luxury bar everywhere except initial transparent Hero top
  const isWhiteSurface =
    !isHomePage ||
    isScrolled ||
    isPastHero ||
    Boolean(activeMenu) ||
    isSearchOpen ||
    isAccountOpen ||
    isWishlistOpen;

  const trackItems = [...annItems, ...annItems, ...annItems];

  const getProductLiveBadge = (
    product: Product,
    isSaleContext: boolean
  ): { text: string; isCrimson: boolean } | null => {
    if (isSaleContext && product.discountLabel) {
      return { text: product.discountLabel, isCrimson: true };
    }
    if (product.badge?.toLowerCase().includes("new")) {
      return { text: "New", isCrimson: false };
    }
    if (product.discountLabel) {
      return { text: "Sale", isCrimson: true };
    }
    if (product.badge) {
      return { text: product.badge, isCrimson: false };
    }
    return null;
  };

  const formatCategoryLabel = (category: StoreCategory) =>
    category === "Jerseys" ? "Football Jerseys" : category;

  const iconButtonClass =
    "text-white hover:bg-white/15 focus-visible:outline-white";

  return (
    <>
      {/* Dimmed Page Backdrop When Desktop Mega-Menu Is Open */}
      <AnimatePresence>
        {activeMenu && (
          <motion.div
            key="megamenu-page-backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.24, ease: SLOT_EASE }}
            onClick={closeMegaMenuImmediate}
            onMouseEnter={scheduleMegaMenuClose}
            aria-hidden="true"
            className="fixed inset-0 z-30 hidden bg-[#0A0A0A]/35 backdrop-blur-[2px] lg:block"
          />
        )}
      </AnimatePresence>

      <div className="fixed inset-x-0 top-0 z-40 flex flex-col pt-[env(safe-area-inset-top,0px)]">
        {/* Hero-Only Solid DREEVV Crimson Red Announcement Marquee */}
        <div
          role="region"
          aria-label="Store announcements"
          aria-hidden={!showAnnouncementBar}
          className={`w-full overflow-hidden bg-[linear-gradient(90deg,#E6195C_0%,#F23847_50%,#FF6B3D_100%)] text-white transition-all duration-300 ease-out ${
            showAnnouncementBar
              ? "h-9 opacity-100"
              : "pointer-events-none h-0 opacity-0"
          }`}
        >
          <Link
            href={annHref}
            tabIndex={showAnnouncementBar ? 0 : -1}
            className="flex h-9 w-full items-center"
          >
            <div className="animate-dreevv-marquee flex items-center">
              {[0, 1].map((trackIdx) => (
                <div
                  key={trackIdx}
                  aria-hidden={trackIdx === 1 ? "true" : undefined}
                  className="flex shrink-0 items-center"
                >
                  {trackItems.map((item, idx) => (
                    <div
                      key={`${trackIdx}-${idx}`}
                      className="flex shrink-0 items-center"
                    >
                      <span className="px-5 font-sans text-[11px] font-bold tracking-[0.16em] text-white uppercase md:text-xs">
                        {item}
                      </span>
                      <span
                        aria-hidden="true"
                        className="text-[10px] font-bold text-white/75 select-none"
                      >
                        ✦
                      </span>
                    </div>
                  ))}
                </div>
              ))}
            </div>
          </Link>
        </div>

        {/* Main Navbar: Transparent over Hero Video -> Full-Width Refractive Liquid-Glass on Scroll */}
        <header
          onMouseLeave={scheduleMegaMenuClose}
          className={`relative h-11 w-full rounded-none transition-[background-color,border-color,box-shadow,backdrop-filter] duration-300 ease-out sm:h-12 ${
            isWhiteSurface
              ? "border-b border-white/15 bg-black/25 text-white shadow-[0_8px_32px_rgba(0,0,0,0.18)] backdrop-blur-2xl backdrop-saturate-[180%]"
              : "border-b border-transparent bg-transparent text-white"
          }`}
        >
          {/* Subtle Glossy Liquid-Glass Sheen Overlay */}
          {isWhiteSurface && (
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 bg-gradient-to-b from-white/15 via-white/5 to-transparent"
            />
          )}

          <div className="relative flex h-full w-full items-center justify-between px-4 drop-shadow-[0_1px_2px_rgba(0,0,0,0.45)] sm:px-6 md:px-12">
            {/* Left: Official DREEVV Wordmark Logo */}
            <Link
              href="/"
              onClick={closeMegaMenuImmediate}
              aria-label="Dreevv Home"
              className="group inline-flex items-center transition-transform duration-200 active:scale-[0.97]"
            >
              <DreevvDominoLogo
                variant="light"
                className="h-[14px] sm:h-[16px]"
              />
            </Link>

            {/* Dead Center (Desktop): Simplified 4-Item Condensed Display Navigation */}
            <nav
              aria-label="Primary categories"
              onMouseEnter={cancelMegaMenuClose}
              className="hidden h-full items-center gap-8 lg:absolute lg:left-1/2 lg:flex lg:-translate-x-1/2 xl:gap-11"
            >
              {TOP_NAV_ITEMS.map((item) => (
                <TopNavTrigger
                  key={item.id}
                  item={item}
                  isRouteActive={isNavItemRouteActive(item, pathname)}
                  isMenuOpen={activeMenuId === item.id}
                  prefersReducedMotion={prefersReducedMotion}
                  onEnter={() => openMegaMenuFor(item.id)}
                  onClickNavigate={() => closeMegaMenuImmediate()}
                />
              ))}
            </nav>

            {/* Far Right: Expressive Animated Utility Icons + Mobile Drawer Trigger */}
            <div className="flex items-center gap-1 sm:gap-2">
              {/* 1. Search Icon */}
              <motion.button
                type="button"
                whileHover={prefersReducedMotion ? undefined : { scale: 1.08 }}
                whileTap={prefersReducedMotion ? undefined : { scale: 0.9 }}
                transition={{ type: "spring", stiffness: 480, damping: 22 }}
                onClick={handleSearchClick}
                aria-label="Toggle product search"
                aria-expanded={isSearchOpen}
                className={`relative flex h-9 w-9 items-center justify-center rounded-full transition-colors duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 ${iconButtonClass}`}
              >
                <motion.span
                  key={searchPulseKey}
                  initial={false}
                  animate={
                    searchPulseKey > 0 && !prefersReducedMotion
                      ? { rotate: [-12, 4, 0], scale: [0.88, 1.14, 1] }
                      : { rotate: 0, scale: 1 }
                  }
                  transition={{ duration: 0.36, ease: SLOT_EASE }}
                  className="flex items-center justify-center"
                >
                  <Search className="h-5 w-5" strokeWidth={1.8} />
                </motion.span>
              </motion.button>

              {/* 2. User Icon */}
              <motion.button
                type="button"
                whileHover={prefersReducedMotion ? undefined : { scale: 1.08 }}
                whileTap={prefersReducedMotion ? undefined : { scale: 0.88 }}
                transition={{ type: "spring", stiffness: 480, damping: 22 }}
                onClick={handleUserClick}
                aria-label="Account"
                aria-expanded={isAccountOpen}
                className={`relative hidden h-9 w-9 items-center justify-center rounded-full transition-colors duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 sm:flex ${iconButtonClass}`}
              >
                {userPulseKey > 0 && !prefersReducedMotion && (
                  <motion.span
                    key={`user-ripple-${userPulseKey}`}
                    aria-hidden="true"
                    initial={{ scale: 0.55, opacity: 0.65 }}
                    animate={{ scale: 1.85, opacity: 0 }}
                    transition={{ duration: 0.45, ease: SLOT_EASE }}
                    className="pointer-events-none absolute inset-1 rounded-full bg-[#E11D2E]/25"
                  />
                )}
                <motion.span
                  key={userPulseKey}
                  initial={false}
                  animate={
                    userPulseKey > 0 && !prefersReducedMotion
                      ? { scale: [0.85, 1.12, 1] }
                      : { scale: 1 }
                  }
                  transition={{ duration: 0.34, ease: SLOT_EASE }}
                  className="relative z-10 flex items-center justify-center"
                >
                  <User className="h-5 w-5" strokeWidth={1.8} />
                </motion.span>
              </motion.button>

              {/* 3. Love / Wishlist Icon */}
              <motion.button
                type="button"
                whileHover={prefersReducedMotion ? undefined : { scale: 1.08 }}
                whileTap={prefersReducedMotion ? undefined : { scale: 0.88 }}
                transition={{ type: "spring", stiffness: 480, damping: 22 }}
                onClick={handleWishlistClick}
                aria-label={`Wishlist (${wishlistIds.length} saved)`}
                aria-expanded={isWishlistOpen}
                className={`relative hidden h-9 w-9 items-center justify-center rounded-full transition-colors duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 sm:flex ${iconButtonClass}`}
              >
                {heartBurstKey > 0 && !prefersReducedMotion && (
                  <span
                    key={`heart-burst-${heartBurstKey}`}
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 flex items-center justify-center"
                  >
                    {HEART_PARTICLES.map((p, idx) => {
                      const rad = (p.angle * Math.PI) / 180;
                      const tx = Math.cos(rad) * p.distance;
                      const ty = Math.sin(rad) * p.distance;
                      return (
                        <motion.span
                          key={idx}
                          initial={{ x: 0, y: 0, scale: 0.9, opacity: 1 }}
                          animate={{ x: tx, y: ty, scale: 0, opacity: 0 }}
                          transition={{ duration: 0.48, ease: SLOT_EASE }}
                          className="absolute h-1.5 w-1.5 rounded-full bg-[#E11D2E]"
                        />
                      );
                    })}
                  </span>
                )}

                <motion.span
                  key={heartBurstKey}
                  initial={false}
                  animate={
                    heartBurstKey > 0 && !prefersReducedMotion
                      ? { scale: [1, 1.35, 0.92, 1] }
                      : { scale: 1 }
                  }
                  transition={{ duration: 0.4, ease: SLOT_EASE }}
                  className="relative z-10 flex items-center justify-center"
                >
                  <Heart
                    className={`h-5 w-5 transition-colors duration-200 ${
                      isHeartFlashing || isWishlistOpen ? "text-[#E11D2E]" : ""
                    }`}
                    strokeWidth={1.8}
                    fill={
                      isHeartFlashing || isWishlistOpen ? "#E11D2E" : "none"
                    }
                  />
                </motion.span>

                {wishlistIds.length > 0 && (
                  <span className="absolute top-1.5 right-1.5 h-2 w-2 rounded-full bg-[#E11D2E]" />
                )}
              </motion.button>

              {/* 4. Cart Icon */}
              <motion.button
                type="button"
                whileHover={prefersReducedMotion ? undefined : { scale: 1.08 }}
                whileTap={prefersReducedMotion ? undefined : { scale: 0.88 }}
                transition={{ type: "spring", stiffness: 480, damping: 22 }}
                onClick={handleCartClick}
                aria-label={`Open shopping bag with ${cartCount} items`}
                className={`relative flex h-9 w-9 items-center justify-center rounded-full transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 ${iconButtonClass}`}
              >
                <motion.span
                  key={cartWiggleKey}
                  initial={false}
                  animate={
                    cartWiggleKey > 0 && !prefersReducedMotion
                      ? {
                          rotate: [0, -10, 10, -4, 0],
                          scale: [1, 1.15, 1],
                        }
                      : { rotate: 0, scale: 1 }
                  }
                  transition={{ duration: 0.42, ease: SLOT_EASE }}
                  className="flex items-center justify-center"
                >
                  <ShoppingBag className="h-5 w-5" strokeWidth={1.8} />
                </motion.span>
                {cartCount > 0 && (
                  <motion.span
                    key={`${cartCount}-${cartWiggleKey}`}
                    initial={prefersReducedMotion ? false : { scale: 0.5 }}
                    animate={{ scale: 1 }}
                    transition={{
                      type: "spring",
                      stiffness: 560,
                      damping: 17,
                    }}
                    className="absolute top-1 right-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-[#E11D2E] px-1 font-mono text-[10px] leading-none font-bold text-white shadow-xs"
                  >
                    {cartCount}
                  </motion.span>
                )}
              </motion.button>

              {/* Mobile Menu Trigger */}
              <motion.button
                type="button"
                whileTap={prefersReducedMotion ? undefined : { scale: 0.88 }}
                onClick={() => {
                  closeMegaMenuImmediate();
                  setIsSearchOpen(false);
                  setIsAccountOpen(false);
                  setIsWishlistOpen(false);
                  mobileDrawerX.set(0);
                  setIsMobileMenuOpen(true);
                }}
                aria-label="Open navigation menu"
                aria-expanded={isMobileMenuOpen}
                className={`ml-1 flex h-9 w-9 items-center justify-center rounded-full transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 lg:hidden ${iconButtonClass}`}
              >
                <Menu className="h-5 w-5" strokeWidth={1.85} />
              </motion.button>
            </div>
          </div>

          {/* FULL-WIDTH ANIMATED DESKTOP MEGA-MENU (PURE WHITE & CRIMSON RED STUDIO THEME) */}
          <AnimatePresence>
            {activeMenu && (
              <motion.div
                key="desktop-mega-menu"
                role="region"
                aria-label={`${activeMenu.label} menu`}
                onMouseEnter={cancelMegaMenuClose}
                onMouseLeave={scheduleMegaMenuClose}
                initial={
                  prefersReducedMotion
                    ? { opacity: 0 }
                    : { opacity: 0, y: -12, clipPath: "inset(0% 0% 100% 0%)" }
                }
                animate={
                  prefersReducedMotion
                    ? { opacity: 1 }
                    : { opacity: 1, y: 0, clipPath: "inset(0% 0% 0% 0%)" }
                }
                exit={
                  prefersReducedMotion
                    ? { opacity: 0 }
                    : { opacity: 0, y: -8, clipPath: "inset(0% 0% 100% 0%)" }
                }
                transition={
                  prefersReducedMotion
                    ? { duration: 0.14 }
                    : { duration: 0.32, ease: SLOT_EASE }
                }
                className="absolute inset-x-0 top-full hidden border-b-2 border-[#E11D2E] bg-[#FFFFFF] text-[#0A0A0A] shadow-[0_28px_72px_rgba(10,10,10,0.22)] lg:block"
              >
                {/* Seamless Hover Grace Bridge */}
                <div
                  aria-hidden="true"
                  className="absolute inset-x-0 -top-3 h-3 bg-transparent"
                />

                <AnimatePresence mode="wait" initial={false}>
                  <motion.div
                    key={activeMenu.id}
                    initial={
                      prefersReducedMotion
                        ? { opacity: 0 }
                        : { opacity: 0, y: 6 }
                    }
                    animate={{ opacity: 1, y: 0 }}
                    exit={
                      prefersReducedMotion
                        ? { opacity: 0 }
                        : { opacity: 0, y: -4 }
                    }
                    transition={{ duration: 0.2, ease: SLOT_EASE }}
                    className="mx-auto grid w-full max-w-[1620px] grid-cols-12 gap-8 px-10 py-10 xl:px-16"
                  >
                  {/* LEFT COLUMN (4 Cols): Myriad-Style Clean White Editorial Directory (Preserved Stagger & Hover Animations) */}
                  <div className="col-span-4 flex flex-col justify-between py-1 pr-6">
                    <div>
                      <ul className="flex flex-col gap-1">
                        {activeMenu.subCategories.map((sub, subIdx) => {
                          const isSubHovered = hoveredSubId === sub.id;
                          const isDimmed =
                            hoveredSubId !== null && !isSubHovered;

                          return (
                            <motion.li
                              key={sub.id}
                              initial={
                                prefersReducedMotion
                                  ? false
                                  : { opacity: 0, y: 8 }
                              }
                              animate={{ opacity: 1, y: 0 }}
                              transition={{
                                duration: 0.22,
                                delay: prefersReducedMotion
                                  ? 0
                                  : 0.04 + subIdx * 0.035,
                                ease: SLOT_EASE,
                              }}
                            >
                              <Link
                                href={sub.href}
                                onMouseEnter={() => setHoveredSubId(sub.id)}
                                onFocus={() => setHoveredSubId(sub.id)}
                                onClick={() =>
                                  handleCatalogLinkActivation(
                                    sub.catalogPayload
                                  )
                                }
                                className={`group flex items-baseline justify-between py-1 font-sans text-[21px] leading-[1.32] font-light tracking-[-0.015em] transition-opacity duration-200 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#E11D2E] xl:text-[25px] ${
                                  isDimmed ? "opacity-32" : "opacity-100"
                                }`}
                              >
                                <span className="inline-flex items-baseline gap-2.5">
                                  <span
                                    className={`transition-all duration-200 ${
                                      isSubHovered
                                        ? "translate-x-1 text-[#111111]"
                                        : "text-[#111111] group-hover:translate-x-1"
                                    }`}
                                  >
                                    {sub.label}
                                  </span>
                                  {sub.tagBadge && (
                                    <span className="rounded-xs bg-[#F4F4F5] px-1.5 py-0.5 align-middle font-sans text-[10px] leading-none font-medium tracking-normal text-[#767677]">
                                      {sub.tagBadge}
                                    </span>
                                  )}
                                </span>
                                <ArrowRight
                                  className={`h-4 w-4 shrink-0 self-center transition-all duration-200 ${
                                    isSubHovered
                                      ? "translate-x-0 text-[#E11D2E] opacity-100"
                                      : "-translate-x-2 text-[#E11D2E] opacity-0 group-hover:translate-x-0 group-hover:opacity-100"
                                  }`}
                                  strokeWidth={1.9}
                                />
                              </Link>
                            </motion.li>
                          );
                        })}
                      </ul>
                    </div>

                    {/* Bottom Clean Editorial Utility Block (Myriad Proportions) */}
                    <div className="mt-10 flex flex-col gap-1.5 pt-4">
                      <Link
                        href={activeMenu.shopAllHref}
                        onClick={() => closeMegaMenuImmediate()}
                        className="group inline-flex w-fit items-center gap-1.5 font-sans text-[13.5px] font-medium text-[#111111] transition-colors hover:text-[#E11D2E]"
                      >
                        <span>{activeMenu.shopAllLabel}</span>
                        <ArrowRight
                          className="h-3.5 w-3.5 transition-transform duration-200 group-hover:translate-x-0.5"
                          strokeWidth={1.8}
                        />
                      </Link>
                      <Link
                        href="/#shop-the-fit"
                        onClick={() => closeMegaMenuImmediate()}
                        className="w-fit font-sans text-[13.5px] font-normal text-[#52525B] transition-colors hover:text-[#111111]"
                      >
                        Try the Look
                      </Link>
                      <Link
                        href="/shop"
                        onClick={() => closeMegaMenuImmediate()}
                        className="w-fit font-sans text-[13.5px] font-normal text-[#52525B] transition-colors hover:text-[#111111]"
                      >
                        Khulna Showroom
                      </Link>
                      <p className="mt-1.5 font-sans text-[11.5px] text-[#767677]">
                        3-Point QC — Curated to last
                      </p>
                    </div>
                  </div>

                  {/* RIGHT PANEL (8 Cols): Myriad-Proportion 2-Card Portrait Stage OR 3-Card Live DB Product Preview */}
                  <div className="col-span-8 min-h-[340px]">
                    <AnimatePresence mode="wait" initial={false}>
                      {activeSubCategory && subCategoryPreviewProducts.length > 0 ? (
                        /* STATE B: Subcategory Hover -> Tagline + Solid CTA + 3 Live Neon DB Product Cards */
                        <motion.div
                          key={`sub-preview-${activeSubCategory.id}`}
                          initial={
                            prefersReducedMotion
                              ? { opacity: 0 }
                              : { opacity: 0, y: 8 }
                          }
                          animate={
                            prefersReducedMotion
                              ? { opacity: 1 }
                              : { opacity: 1, y: 0 }
                          }
                          exit={
                            prefersReducedMotion
                              ? { opacity: 0 }
                              : { opacity: 0, y: -6 }
                          }
                          transition={{ duration: 0.2, ease: SLOT_EASE }}
                          className="ml-auto flex h-full max-w-[780px] flex-col justify-between"
                        >
                          <div className="mb-5 flex flex-col items-start gap-3">
                            <p className="font-sans text-[18px] leading-snug font-light tracking-[-0.01em] text-[#111111]">
                              {activeSubCategory.tagline}
                            </p>
                            <Link
                              href={activeSubCategory.href}
                              onClick={() =>
                                handleCatalogLinkActivation(
                                  activeSubCategory.catalogPayload
                                )
                              }
                              className="inline-flex items-center gap-2 bg-[#111111] px-4 py-2 font-sans text-[12px] font-medium text-white transition-colors duration-200 hover:bg-[#E11D2E]"
                            >
                              <span>{activeSubCategory.viewAllLabel}</span>
                            </Link>
                          </div>

                          <div className="grid grid-cols-3 gap-4">
                            {subCategoryPreviewProducts.map((product) => {
                              const thumb =
                                product.colors[0]?.images[0] ?? "";
                              const badge = getProductLiveBadge(
                                product,
                                activeMenu.id === "sale"
                              );

                              return (
                                <Link
                                  key={product.id}
                                  href={`/product/${product.slug}`}
                                  onClick={() => closeMegaMenuImmediate()}
                                  className="group flex min-w-0 flex-col"
                                >
                                  <div className="relative aspect-[4/4.6] w-full overflow-hidden bg-[#ECEFF1]">
                                    <span className="pointer-events-none absolute top-2.5 left-2.5 z-10 inline-flex items-center gap-1 bg-white/92 px-1.5 py-0.5 font-sans text-[10px] font-medium text-[#111111] tabular-nums">
                                      <span>★</span>
                                      <span>
                                        {(product.rating || 4.9).toFixed(1)}
                                      </span>
                                    </span>
                                    {badge && (
                                      <span
                                        className={`pointer-events-none absolute top-2.5 right-2.5 z-10 px-2 py-0.5 font-sans text-[10px] font-medium ${
                                          badge.isCrimson
                                            ? "bg-[#E11D2E] text-white"
                                            : "bg-white/92 text-[#111111]"
                                        }`}
                                      >
                                        {badge.text}
                                      </span>
                                    )}
                                    <div className="pointer-events-none absolute inset-0 flex items-center justify-center select-none">
                                      <span className="font-display text-[13px] font-black tracking-[0.22em] text-[#111111]/20 uppercase">
                                        DREEVV
                                      </span>
                                    </div>
                                    {thumb && (
                                      /* eslint-disable-next-line @next/next/no-img-element */
                                      <img
                                        src={thumb}
                                        alt={product.name}
                                        loading="lazy"
                                        decoding="async"
                                        onError={(e) => {
                                          e.currentTarget.style.display = "none";
                                        }}
                                        className="relative z-[1] h-full w-full object-cover object-center transition-transform duration-500 ease-out group-hover:scale-[1.04]"
                                      />
                                    )}
                                  </div>

                                  <div className="mt-2.5 flex flex-col gap-0.5">
                                    <h4 className="truncate font-sans text-[12.5px] font-normal text-[#111111] transition-colors group-hover:text-[#E11D2E]">
                                      {product.name}
                                    </h4>
                                    <span className="truncate font-sans text-[11px] text-[#767677]">
                                      {formatCategoryLabel(product.category)}
                                    </span>
                                    <div className="mt-0.5 flex items-baseline gap-1.5 tabular-nums">
                                      <span className="font-sans text-[12.5px] font-medium text-[#111111]">
                                        {formatPrice(product.price)}
                                      </span>
                                      {product.originalPrice &&
                                        product.originalPrice >
                                          product.price && (
                                          <span className="font-sans text-[11px] font-normal text-[#767677] line-through">
                                            {formatPrice(product.originalPrice)}
                                          </span>
                                        )}
                                    </div>
                                  </div>
                                </Link>
                              );
                            })}
                          </div>
                        </motion.div>
                      ) : (
                        /* STATE A: Default Top-Nav Hover -> 2 Clean Myriad-Proportion Studio Portrait Photo Cards */
                        <motion.div
                          key={`featured-preview-${activeMenu.id}`}
                          initial={
                            prefersReducedMotion
                              ? { opacity: 0 }
                              : { opacity: 0, y: 8 }
                          }
                          animate={
                            prefersReducedMotion
                              ? { opacity: 1 }
                              : { opacity: 1, y: 0 }
                          }
                          exit={
                            prefersReducedMotion
                              ? { opacity: 0 }
                              : { opacity: 0, y: -6 }
                          }
                          transition={{ duration: 0.2, ease: SLOT_EASE }}
                          className="ml-auto grid max-w-[680px] grid-cols-2 gap-5"
                        >
                          {featuredEditorialCards.map((card) => (
                            <Link
                              key={card.id}
                              href={card.href}
                              onClick={() => closeMegaMenuImmediate()}
                              className="group flex min-w-0 flex-col"
                            >
                              <div className="relative aspect-[4/4.8] w-full overflow-hidden rounded-none bg-[#ECEFF1]">
                                {card.image && (
                                  /* eslint-disable-next-line @next/next/no-img-element */
                                  <img
                                    src={card.image}
                                    alt={card.title}
                                    loading="eager"
                                    decoding="async"
                                    className="h-full w-full object-cover object-center transition-transform duration-500 ease-out group-hover:scale-[1.035]"
                                  />
                                )}
                              </div>

                              <div className="mt-2.5 flex flex-col gap-0.5">
                                <h4 className="truncate font-sans text-[13.5px] font-normal text-[#111111] transition-colors duration-200 group-hover:text-[#E11D2E]">
                                  {card.title}
                                </h4>
                                <p className="line-clamp-1 font-sans text-[11.5px] text-[#767677]">
                                  {card.subtitle}
                                </p>
                              </div>
                            </Link>
                          ))}
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>
                </motion.div>
                </AnimatePresence>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Clean White & Crimson Search Panel */}
          <AnimatePresence>
            {isSearchOpen && (
              <motion.div
                initial={
                  prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: -12 }
                }
                animate={
                  prefersReducedMotion ? { opacity: 1 } : { opacity: 1, y: 0 }
                }
                exit={
                  prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: -10 }
                }
                transition={
                  prefersReducedMotion
                    ? { duration: 0.16 }
                    : { type: "spring", bounce: 0, duration: 0.34 }
                }
                className="absolute inset-x-0 top-full border-b-2 border-[#E11D2E] bg-[#FFFFFF] text-[#0A0A0A] shadow-xl"
              >
                <div className="flex w-full items-center gap-3 px-4 py-4 sm:px-6 md:px-12">
                  <Search
                    className="h-4 w-4 shrink-0 text-[#E11D2E]"
                    strokeWidth={2}
                  />
                  <input
                    ref={searchInputRef}
                    type="search"
                    enterKeyHint="search"
                    placeholder="Search sneakers, jerseys, heavyweight hoodies, caps..."
                    aria-label="Search products"
                    className="w-full bg-transparent font-sans text-base text-[#0A0A0A] placeholder:text-neutral-400 focus:outline-none md:text-sm"
                  />
                  <button
                    type="button"
                    onClick={() => setIsSearchOpen(false)}
                    aria-label="Close search"
                    className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-neutral-500 transition-colors hover:bg-[#FFF0F2] hover:text-[#E11D2E] active:scale-90"
                  >
                    <X className="h-4 w-4" strokeWidth={2} />
                  </button>
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Clean White & Crimson Account Popover */}
          <AnimatePresence>
            {isAccountOpen && (
              <motion.div
                initial={
                  prefersReducedMotion
                    ? { opacity: 0 }
                    : { opacity: 0, y: -8, scale: 0.97 }
                }
                animate={
                  prefersReducedMotion
                    ? { opacity: 1 }
                    : { opacity: 1, y: 0, scale: 1 }
                }
                exit={
                  prefersReducedMotion
                    ? { opacity: 0 }
                    : { opacity: 0, y: -6, scale: 0.97 }
                }
                transition={
                  prefersReducedMotion
                    ? { duration: 0.16 }
                    : { type: "spring", bounce: 0, duration: 0.3 }
                }
                className="absolute top-full right-4 mt-2 w-72 overflow-hidden rounded-xl border border-[#E11D2E]/20 bg-[#FFFFFF] p-5 text-[#0A0A0A] shadow-2xl sm:right-6 md:right-12"
              >
                <div className="flex items-center justify-between border-b border-neutral-200 pb-3">
                  <span className="font-mono text-[11px] font-bold tracking-[0.14em] text-[#E11D2E] uppercase">
                    DREEVV Member
                  </span>
                  <button
                    type="button"
                    onClick={() => setIsAccountOpen(false)}
                    aria-label="Close account panel"
                    className="flex h-7 w-7 items-center justify-center rounded-full text-neutral-500 hover:bg-[#FFF0F2] hover:text-[#E11D2E]"
                  >
                    <X className="h-3.5 w-3.5" strokeWidth={2} />
                  </button>
                </div>
                <p className="mt-3 font-sans text-sm text-neutral-600">
                  Track your orders, manage saved drops, and access early
                  releases.
                </p>
                <div className="mt-4 flex flex-col gap-2">
                  <Link
                    href="/shop"
                    onClick={() => setIsAccountOpen(false)}
                    className="flex items-center justify-between rounded-md bg-[#E11D2E] px-4 py-2.5 font-sans text-xs font-bold tracking-wider text-white uppercase transition-colors hover:bg-[#0A0A0A] active:scale-[0.98]"
                  >
                    <span>Explore Latest Drops</span>
                    <ArrowRight className="h-3.5 w-3.5" strokeWidth={2} />
                  </Link>
                  <button
                    type="button"
                    onClick={() => {
                      setIsAccountOpen(false);
                      openCart();
                    }}
                    className="flex items-center justify-between rounded-md border border-neutral-200 bg-[#FFF5F6] px-4 py-2.5 font-sans text-xs font-bold tracking-wider text-[#0A0A0A] uppercase transition-colors hover:border-[#E11D2E] hover:text-[#E11D2E] active:scale-[0.98]"
                  >
                    <span>Open Shopping Bag ({cartCount})</span>
                    <ShoppingBag className="h-3.5 w-3.5" strokeWidth={1.8} />
                  </button>
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Clean White & Crimson Wishlist Popover */}
          <AnimatePresence>
            {isWishlistOpen && (
              <motion.div
                initial={
                  prefersReducedMotion
                    ? { opacity: 0 }
                    : { opacity: 0, y: -8, scale: 0.97 }
                }
                animate={
                  prefersReducedMotion
                    ? { opacity: 1 }
                    : { opacity: 1, y: 0, scale: 1 }
                }
                exit={
                  prefersReducedMotion
                    ? { opacity: 0 }
                    : { opacity: 0, y: -6, scale: 0.97 }
                }
                transition={
                  prefersReducedMotion
                    ? { duration: 0.16 }
                    : { type: "spring", bounce: 0, duration: 0.3 }
                }
                className="absolute top-full right-4 mt-2 w-72 overflow-hidden rounded-xl border border-[#E11D2E]/20 bg-[#FFFFFF] p-5 text-[#0A0A0A] shadow-2xl sm:right-6 md:right-12"
              >
                <div className="flex items-center justify-between border-b border-neutral-200 pb-3">
                  <span className="font-mono text-[11px] font-bold tracking-[0.14em] text-[#E11D2E] uppercase">
                    Saved Rotation ({wishlistIds.length})
                  </span>
                  <button
                    type="button"
                    onClick={() => setIsWishlistOpen(false)}
                    aria-label="Close wishlist panel"
                    className="flex h-7 w-7 items-center justify-center rounded-full text-neutral-500 hover:bg-[#FFF0F2] hover:text-[#E11D2E]"
                  >
                    <X className="h-3.5 w-3.5" strokeWidth={2} />
                  </button>
                </div>
                <p className="mt-3 font-sans text-sm text-neutral-600">
                  {wishlistIds.length > 0
                    ? `You have ${wishlistIds.length} saved ${wishlistIds.length === 1 ? "piece" : "pieces"} in your wishlist.`
                    : "Tap the heart on any sneaker, jersey, or fit to save it for later."}
                </p>
                <Link
                  href="/shop"
                  onClick={() => setIsWishlistOpen(false)}
                  className="mt-4 flex items-center justify-between rounded-md bg-[#E11D2E] px-4 py-2.5 font-sans text-xs font-bold tracking-wider text-white uppercase transition-colors hover:bg-[#0A0A0A] active:scale-[0.98]"
                >
                  <span>Browse Collection</span>
                  <ArrowRight className="h-3.5 w-3.5" strokeWidth={2} />
                </Link>
              </motion.div>
            )}
          </AnimatePresence>
        </header>
      </div>

      {/* Mobile Slide-Out Pure Solid White Drawer with Inline Accordion Dropdowns (< lg ONLY) */}
      <AnimatePresence>
        {isMobileMenuOpen && (
          <>
            <motion.div
              key="mobile-backdrop"
              style={{ opacity: mobileBackdropOpacity }}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2 }}
              onClick={() => {
                setIsMobileMenuOpen(false);
                setExpandedMobileSection(null);
              }}
              aria-hidden="true"
              className="fixed inset-0 z-50 bg-black/40 lg:hidden"
            />

            <motion.aside
              key="mobile-drawer"
              role="dialog"
              aria-modal="true"
              aria-label="Mobile navigation"
              drag={prefersReducedMotion ? false : "x"}
              dragConstraints={{ left: 0 }}
              dragElastic={{ left: 0.06, right: 0.35 }}
              dragMomentum={false}
              onDragEnd={handleMobileDrawerDragEnd}
              style={{
                x: mobileDrawerX,
                touchAction: "pan-y",
              }}
              initial={prefersReducedMotion ? { opacity: 0 } : { x: "100%" }}
              animate={prefersReducedMotion ? { opacity: 1 } : { x: 0 }}
              exit={prefersReducedMotion ? { opacity: 0 } : { x: "100%" }}
              transition={
                prefersReducedMotion
                  ? { duration: 0.16 }
                  : { type: "spring", bounce: 0, duration: 0.34 }
              }
              className="fixed inset-y-0 right-0 z-50 flex h-[100dvh] w-[84vw] max-w-[330px] flex-col overflow-hidden border-l border-neutral-200 bg-[#FFFFFF] text-[#111111] shadow-2xl lg:hidden"
            >
              {/* Top Bar */}
              <div className="relative z-10 flex shrink-0 items-center justify-between border-b border-neutral-200 px-6 pt-[calc(1rem+env(safe-area-inset-top,0px))] pb-3.5">
                <Link
                  href="/"
                  onClick={() => {
                    setIsMobileMenuOpen(false);
                    setExpandedMobileSection(null);
                  }}
                  aria-label="Dreevv Home"
                  className="inline-flex items-center"
                >
                  <DreevvDominoLogo variant="dark" className="h-[15px]" />
                </Link>
                <button
                  type="button"
                  onClick={() => {
                    setIsMobileMenuOpen(false);
                    setExpandedMobileSection(null);
                  }}
                  aria-label="Close navigation menu"
                  className="flex h-8 w-8 items-center justify-center rounded-full text-[#111111] transition-colors hover:bg-neutral-100 hover:text-[#E11D2E] active:scale-90"
                >
                  <X className="h-5 w-5" strokeWidth={2} />
                </button>
              </div>

              {/* Clean Borderless Inline Accordion Dropdown Navigation on Pure White */}
              <div className="relative z-10 flex flex-1 flex-col justify-between overflow-x-hidden overflow-y-auto overscroll-contain px-6 py-4">
                <nav
                  aria-label="Mobile categories"
                  className="divide-y divide-neutral-100"
                >
                  {(
                    [
                      { id: "new", label: "New", hot: false },
                      { id: "men", label: "Men", hot: false },
                      { id: "women", label: "Women", hot: false },
                      { id: "riding-gear", label: "Riding Gear", hot: false },
                      { id: "sale", label: "Sale", hot: true },
                    ] as const
                  ).map((row) => {
                    const isExpanded = expandedMobileSection === row.id;
                    const menuData = MOBILE_DRILL_MENUS[row.id];

                    return (
                      <div key={row.id} className="py-1">
                        <motion.button
                          type="button"
                          aria-expanded={isExpanded}
                          whileHover={
                            prefersReducedMotion
                              ? undefined
                              : { scale: 1.02, x: 4 }
                          }
                          whileTap={
                            prefersReducedMotion
                              ? undefined
                              : { scale: 1.04, x: 5 }
                          }
                          transition={{
                            type: "spring",
                            stiffness: 460,
                            damping: 24,
                          }}
                          onClick={() =>
                            setExpandedMobileSection((prev) =>
                              prev === row.id ? null : row.id
                            )
                          }
                          className={`flex w-full origin-left items-center justify-between py-3 text-left font-sans text-[20px] font-medium tracking-[-0.015em] transition-colors duration-200 ${
                            isExpanded
                              ? "text-[#E11D2E]"
                              : "text-[#111111] hover:text-[#E11D2E]"
                          }`}
                        >
                          <span className="flex items-center gap-2.5">
                            <span>{row.label}</span>
                            {row.hot && (
                              <span className="rounded-full bg-[#E11D2E] px-2 py-0.5 font-sans text-[10px] font-bold tracking-[0.06em] text-white uppercase">
                                HOT
                              </span>
                            )}
                          </span>
                          <motion.span
                            aria-hidden="true"
                            animate={{ rotate: isExpanded ? 90 : 0 }}
                            transition={
                              prefersReducedMotion
                                ? { duration: 0 }
                                : { duration: 0.24, ease: SLOT_EASE }
                            }
                            className="inline-flex items-center justify-center text-neutral-500"
                          >
                            <ChevronRight className="h-5 w-5" strokeWidth={2} />
                          </motion.span>
                        </motion.button>

                        {/* Clean Inline Dropdown Sub-List on Soft #F7F7F8 Shade */}
                        <AnimatePresence initial={false}>
                          {isExpanded && (
                            <motion.div
                              key={`dropdown-${row.id}`}
                              initial={
                                prefersReducedMotion
                                  ? { opacity: 0 }
                                  : { height: 0, opacity: 0 }
                              }
                              animate={
                                prefersReducedMotion
                                  ? { opacity: 1 }
                                  : { height: "auto", opacity: 1 }
                              }
                              exit={
                                prefersReducedMotion
                                  ? { opacity: 0 }
                                  : { height: 0, opacity: 0 }
                              }
                              transition={{ duration: 0.24, ease: SLOT_EASE }}
                              className="overflow-hidden"
                            >
                              <ul className="mb-3 space-y-0.5 rounded-xl bg-[#F7F7F8] px-3.5 py-2">
                                {menuData.links.map((subLink) => (
                                  <motion.li
                                    key={subLink.href + subLink.label}
                                    whileHover={
                                      prefersReducedMotion
                                        ? undefined
                                        : { scale: 1.02, x: 4 }
                                    }
                                    whileTap={
                                      prefersReducedMotion
                                        ? undefined
                                        : { scale: 1.04, x: 5 }
                                    }
                                    transition={{
                                      type: "spring",
                                      stiffness: 460,
                                      damping: 24,
                                    }}
                                    className="origin-left"
                                  >
                                    <Link
                                      href={subLink.href}
                                      onClick={() => {
                                        setIsMobileMenuOpen(false);
                                        setExpandedMobileSection(null);
                                      }}
                                      className="group flex items-center justify-between py-2 font-sans text-[16.5px] font-normal text-[#111111] transition-colors hover:text-[#E11D2E] active:text-[#E11D2E]"
                                    >
                                      <span>{subLink.label}</span>
                                      <ChevronRight
                                        className="h-4 w-4 shrink-0 text-neutral-400 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:text-[#E11D2E]"
                                        strokeWidth={2}
                                      />
                                    </Link>
                                  </motion.li>
                                ))}
                              </ul>
                            </motion.div>
                          )}
                        </AnimatePresence>
                      </div>
                    );
                  })}
                </nav>

                {/* Bottom Clean Utility Links */}
                <div className="mt-6 space-y-1 border-t border-neutral-200 pt-4 pb-[env(safe-area-inset-bottom,0px)]">
                  <Link
                    href="/shop"
                    onClick={() => {
                      setIsMobileMenuOpen(false);
                      setExpandedMobileSection(null);
                    }}
                    className="mb-2 flex h-10 w-full items-center justify-between rounded-full bg-[#111111] px-5 font-sans text-[13px] font-semibold text-white transition-colors hover:bg-[#E11D2E] active:scale-[0.98]"
                  >
                    <span>Shop Full Catalog</span>
                    <ArrowRight className="h-4 w-4" strokeWidth={2} />
                  </Link>
                  <motion.button
                    type="button"
                    whileHover={
                      prefersReducedMotion ? undefined : { scale: 1.02, x: 4 }
                    }
                    whileTap={
                      prefersReducedMotion ? undefined : { scale: 1.04, x: 5 }
                    }
                    transition={{ type: "spring", stiffness: 460, damping: 24 }}
                    onClick={() => {
                      setIsMobileMenuOpen(false);
                      setExpandedMobileSection(null);
                      openCart();
                    }}
                    className="flex w-full origin-left items-center justify-between py-2.5 font-sans text-[15px] font-medium text-[#111111] transition-colors hover:text-[#E11D2E]"
                  >
                    <span className="flex items-center gap-2.5">
                      <ShoppingBag
                        className="h-4 w-4 text-[#E11D2E]"
                        strokeWidth={1.9}
                      />
                      <span>Shopping Bag</span>
                    </span>
                    <span className="font-mono text-xs font-semibold text-neutral-500">
                      {cartCount}
                    </span>
                  </motion.button>
                  <motion.div
                    whileHover={
                      prefersReducedMotion ? undefined : { scale: 1.02, x: 4 }
                    }
                    whileTap={
                      prefersReducedMotion ? undefined : { scale: 1.04, x: 5 }
                    }
                    transition={{ type: "spring", stiffness: 460, damping: 24 }}
                    className="origin-left"
                  >
                    <Link
                      href="/shop"
                      onClick={() => {
                        setIsMobileMenuOpen(false);
                        setExpandedMobileSection(null);
                      }}
                      className="flex w-full items-center justify-between py-2.5 font-sans text-[15px] font-medium text-neutral-700 transition-colors hover:text-[#111111]"
                    >
                      <span className="flex items-center gap-2.5">
                        <User className="h-4 w-4" strokeWidth={1.9} />
                        <span>Track Order &amp; Account</span>
                      </span>
                      <ChevronRight
                        className="h-4 w-4 text-neutral-400"
                        strokeWidth={2}
                      />
                    </Link>
                  </motion.div>
                </div>
              </div>
            </motion.aside>
          </>
        )}
      </AnimatePresence>
    </>
  );
}
