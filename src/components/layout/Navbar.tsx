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
  ArrowUpRight,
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
import { PRODUCTS, type Product } from "@/src/data/products";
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

function queryLiveProducts(
  predicate: (product: Product) => boolean,
  count: number,
  preferSaleSort = false
): Product[] {
  const inStockPool = PRODUCTS.filter(isProductInStock);
  const fallbackPool = PRODUCTS.filter((p) => !isProductInStock(p));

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
        href: "/shop?collection=new",
        viewAllLabel: "View all New Arrivals",
        tagline: "Freshly landed Drop 01 sneakers, garments & matchday kits.",
        filter: (p) => isNewArrivalProduct(p),
      },
      {
        id: "new-drop-01",
        label: "Drop 01",
        href: "/shop?collection=new&sort=newest",
        viewAllLabel: "View all Drop 01",
        tagline: "Signature Drop 01 silhouettes from the DREEVV studio vault.",
        filter: (p) => isNewArrivalProduct(p) || p.category === "Sneakers",
      },
      {
        id: "new-best-sellers",
        label: "Best Sellers",
        href: "/shop?sort=featured",
        viewAllLabel: "View all Best Sellers",
        tagline: "Most-requested studio staples cleared by 3-point QC.",
        filter: (p) => p.rating >= 4.8,
      },
      {
        id: "new-unisex",
        label: "Unisex Essentials",
        href: "/shop?gender=unisex",
        viewAllLabel: "View all Unisex Essentials",
        tagline: "Heavyweight boxy fleece, drop-shoulder tees & everyday icons.",
        filter: (p) => p.gender === "unisex",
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
        title: "Latest Studio Landings",
        subtitle: "Hand-inspected limited releases ready for immediate dispatch.",
        href: "/shop?collection=new",
        filter: (p) => isNewArrivalProduct(p),
      },
      {
        id: "feat-new-2",
        eyebrow: "UNISEX ROTATION",
        title: "480GSM Heavyweight Essentials",
        subtitle: "Engineered boxy drape built for modern daily rotation.",
        href: "/shop?gender=unisex",
        filter: (p) => p.gender === "unisex" && p.category === "Garments",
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
        tagline: "Complete men's & unisex rotation across apparel, kits & sneakers.",
        filter: (p) => p.gender === "men" || p.gender === "unisex",
      },
      {
        id: "men-garments",
        label: "Garments & Tees",
        href: "/shop?gender=men&category=garments",
        viewAllLabel: "View all Garments & Tees",
        tagline: "280GSM drop-shoulder tees & structured studio garments.",
        filter: (p) =>
          (p.gender === "men" || p.gender === "unisex") &&
          p.category === "Garments",
      },
      {
        id: "men-hoodies",
        label: "Hoodies & Layers",
        href: "/shop?gender=men&category=garments&sub=Hoodies",
        viewAllLabel: "View all Hoodies & Layers",
        tagline: "480GSM boxy hoodies & technical matte nylon outerwear.",
        filter: (p) =>
          (p.gender === "men" || p.gender === "unisex") &&
          p.category === "Garments" &&
          (p.subCategory === "Hoodies" || p.subCategory === "Jackets"),
      },
      {
        id: "men-jerseys",
        label: "Jerseys",
        href: "/shop?gender=men&category=jerseys",
        viewAllLabel: "View all Jerseys",
        tagline: "Player-issue club kits & archival terrace football jerseys.",
        filter: (p) =>
          (p.gender === "men" || p.gender === "unisex") &&
          p.category === "Jerseys",
      },
      {
        id: "men-caps-acc",
        label: "Caps & Accessories",
        href: "/shop?gender=men&category=caps",
        viewAllLabel: "View all Caps & Accessories",
        tagline: "Structured 6-panel caps, fitteds, webbing belts & crew socks.",
        filter: (p) =>
          (p.gender === "men" || p.gender === "unisex") &&
          (p.category === "Caps" || p.category === "Accessories"),
      },
      {
        id: "men-sneakers",
        label: "Men's Sneakers",
        href: "/shop?gender=men&category=sneakers",
        viewAllLabel: "View all Men's Sneakers",
        tagline: "Master-grade monochrome dunks, terrace suede & crisp leather.",
        filter: (p) =>
          (p.gender === "men" || p.gender === "unisex") &&
          p.category === "Sneakers",
      },
      {
        id: "men-riding-gear",
        label: "Riding Gear",
        href: "/shop?gender=men&category=riding-gear",
        viewAllLabel: "View all Riding Gear",
        tagline: "Protective bike riding jackets, riding shoes & moto gear.",
        filter: (p) =>
          (p.gender === "men" || p.gender === "unisex") &&
          p.category === "Riding Gear",
      },
      {
        id: "men-unisex",
        label: "Unisex",
        href: "/shop?gender=unisex",
        viewAllLabel: "View all Unisex",
        tagline: "Core unisex streetwear staples built for any rotation.",
        filter: (p) => p.gender === "unisex",
      },
    ],
    featuredSpecs: [
      {
        id: "feat-men-1",
        eyebrow: "MEN'S ROTATION",
        title: "Technical Outerwear & Kits",
        subtitle: "Matte nylon silhouettes & player-issue European club jerseys.",
        href: "/shop?gender=men&category=jerseys",
        filter: (p) =>
          (p.gender === "men" || p.gender === "unisex") &&
          p.category === "Jerseys",
      },
      {
        id: "feat-men-2",
        eyebrow: "FOOTWEAR VAULT",
        title: "Men's Master-Grade Sneakers",
        subtitle: "3-point QC inspected court icons & gum-sole terrace classics.",
        href: "/shop?gender=men&category=sneakers",
        filter: (p) =>
          (p.gender === "men" || p.gender === "unisex") &&
          p.category === "Sneakers",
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
        tagline: "Curated women's & unisex streetwear, sculpted runners & bags.",
        filter: (p) => p.gender === "women" || p.gender === "unisex",
      },
      {
        id: "women-tops",
        label: "Tops & Tees",
        href: "/shop?gender=women&category=garments",
        viewAllLabel: "View all Tops & Tees",
        tagline: "Drop-shoulder heavyweight tees & terrace club jerseys.",
        filter: (p) =>
          (p.gender === "women" || p.gender === "unisex") &&
          (p.category === "Garments" || p.category === "Jerseys"),
      },
      {
        id: "women-hoodies",
        label: "Hoodies & Layers",
        href: "/shop?gender=women&category=garments&sub=Hoodies",
        viewAllLabel: "View all Hoodies & Layers",
        tagline: "480GSM boxy fleece built for effortless oversized layering.",
        filter: (p) =>
          (p.gender === "women" || p.gender === "unisex") &&
          p.category === "Garments" &&
          p.subCategory === "Hoodies",
      },
      {
        id: "women-bottoms",
        label: "Bottoms",
        href: "/shop?gender=women&category=garments&sub=Track%20Pants",
        viewAllLabel: "View all Bottoms",
        tagline: "Wide-leg architectural track pants & relaxed studio drape.",
        filter: (p) =>
          (p.gender === "women" || p.gender === "unisex") &&
          p.subCategory === "Track Pants",
      },
      {
        id: "women-bags",
        label: "Bags & Accessories",
        href: "/shop?gender=women&category=accessories",
        viewAllLabel: "View all Bags & Accessories",
        tagline: "Cordura crossbody bags, ribbed beanies & everyday hardware.",
        filter: (p) =>
          (p.gender === "women" || p.gender === "unisex") &&
          (p.category === "Accessories" || p.category === "Caps"),
      },
      {
        id: "women-sneakers",
        label: "Women's Sneakers",
        href: "/shop?gender=women&category=sneakers",
        viewAllLabel: "View all Women's Sneakers",
        tagline: "Sculpted 9060 runners, Grey Fog dunks & suede classics.",
        filter: (p) =>
          (p.gender === "women" || p.gender === "unisex") &&
          p.category === "Sneakers",
      },
      {
        id: "women-unisex",
        label: "Unisex",
        href: "/shop?gender=unisex",
        viewAllLabel: "View all Unisex",
        tagline: "Core unisex streetwear staples built for any rotation.",
        filter: (p) => p.gender === "unisex",
      },
    ],
    featuredSpecs: [
      {
        id: "feat-women-1",
        eyebrow: "SCULPTED RUNNERS",
        title: "Women's Footwear Edit",
        subtitle: "Layered tonal mesh & suede silhouettes for daily comfort.",
        href: "/shop?gender=women&category=sneakers",
        filter: (p) =>
          (p.gender === "women" || p.gender === "unisex") &&
          p.category === "Sneakers",
      },
      {
        id: "feat-women-2",
        eyebrow: "STUDIO DRAPE",
        title: "Wide-Leg & Carry Hardware",
        subtitle: "Architectural track pants paired with Cordura crossbody bags.",
        href: "/shop?gender=women&category=accessories",
        filter: (p) =>
          p.gender === "women" &&
          (p.category === "Accessories" || p.category === "Garments"),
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
        tagline: "Up to 33% off archive sneakers, heavyweight fleece & kits.",
        filter: (p) => isSaleProduct(p),
        preferSaleSort: true,
      },
      {
        id: "sale-men",
        label: "Men's Sale",
        href: "/shop?sale=true&gender=men",
        viewAllLabel: "View all Men's Sale",
        tagline: "Limited-time markdowns across men's & unisex rotation.",
        filter: (p) =>
          isSaleProduct(p) && (p.gender === "men" || p.gender === "unisex"),
        preferSaleSort: true,
      },
      {
        id: "sale-women",
        label: "Women's Sale",
        href: "/shop?sale=true&gender=women",
        viewAllLabel: "View all Women's Sale",
        tagline: "Special studio pricing on women's & unisex pieces.",
        filter: (p) =>
          isSaleProduct(p) && (p.gender === "women" || p.gender === "unisex"),
        preferSaleSort: true,
      },
      {
        id: "sale-sneakers",
        label: "Sneakers Sale",
        href: "/shop?sale=true&category=sneakers",
        viewAllLabel: "View all Sneakers Sale",
        tagline: "Up to 33% off master-grade sneakers while studio sizes last.",
        filter: (p) => isSaleProduct(p) && p.category === "Sneakers",
        preferSaleSort: true,
      },
    ],
    featuredSpecs: [
      {
        id: "feat-sale-1",
        eyebrow: "UP TO 33% OFF",
        title: "Archive Footwear Markdowns",
        subtitle: "Selected core sneakers at limited-time studio archive pricing.",
        href: "/shop?sale=true&category=sneakers",
        filter: (p) => p.category === "Sneakers" && isSaleProduct(p),
      },
      {
        id: "feat-sale-2",
        eyebrow: "ROTATION VALUE",
        title: "Heavyweight Fits on Offer",
        subtitle: "Save on 480GSM fleece & matchday jerseys before restock reset.",
        href: "/shop?sale=true",
        filter: (p) => p.category === "Garments" && isSaleProduct(p),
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
      { label: "Best Sellers", href: "/shop?sort=featured" },
      { label: "Shoes / Sneakers", href: "/shop?collection=new&category=sneakers" },
      { label: "Clothing", href: "/shop?collection=new&category=clothing" },
      { label: "Accessories", href: "/shop?collection=new&category=accessories" },
    ],
  },
  men: {
    title: "Men",
    links: [
      { label: "New Arrivals", href: "/shop?gender=men&collection=new" },
      { label: "Shoes", href: "/shop?gender=men&category=sneakers" },
      { label: "Clothing", href: "/shop?gender=men&category=clothing" },
      { label: "Riding Gear", href: "/shop?gender=men&category=riding-gear" },
      { label: "Accessories", href: "/shop?gender=men&category=accessories" },
      { label: "Shop All Men", href: "/shop?gender=men" },
    ],
  },
  women: {
    title: "Women",
    links: [
      { label: "New Arrivals", href: "/shop?gender=women&collection=new" },
      { label: "Shoes", href: "/shop?gender=women&category=sneakers" },
      { label: "Clothing", href: "/shop?gender=women&category=clothing" },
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
        label: "Riding Shoes & Boots",
        href: "/shop?category=riding-gear&sub=Riding%20Shoes",
      },
      {
        label: "Riding Gloves & Gear",
        href: "/shop?category=riding-gear&sub=Riding%20Gloves",
      },
    ],
  },
  sale: {
    title: "Sale",
    links: [
      { label: "All Sale", href: "/shop?sale=true" },
      { label: "Shoes on Sale", href: "/shop?sale=true&category=sneakers" },
      { label: "Clothing on Sale", href: "/shop?sale=true&category=clothing" },
    ],
  },
};

export interface NavbarProps {
  liveAnnouncement?: {
    enabled: boolean;
    items: string[];
    href?: string;
  };
}

export function Navbar({ liveAnnouncement }: NavbarProps = {}) {
  const pathname = usePathname();
  const isHomePage = pathname === "/";
  const prefersReducedMotion = useReducedMotion();

  const [isScrolled, setIsScrolled] = useState(false);
  const [isPastHero, setIsPastHero] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [expandedMobileSection, setExpandedMobileSection] =
    useState<MobileDrillKey | null>(null);
  const [isDrawerOverDark, setIsDrawerOverDark] = useState(false);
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

  // Real-time background-synced contrast for the transparent mobile liquid-glass drawer
  useEffect(() => {
    if (!isMobileMenuOpen) return;

    const evaluateDrawerBackdropTone = () => {
      const vh = window.innerHeight;
      const sampleY = vh * 0.48;

      // 1. Over homepage dark video Hero
      if (isHomePage && window.scrollY < vh * 0.65) {
        setIsDrawerOverDark(true);
        return;
      }

      // 2. Over crimson red Footer
      const footerEl = document.querySelector("footer");
      if (footerEl) {
        const rect = footerEl.getBoundingClientRect();
        if (rect.top < vh * 0.58 && rect.bottom > vh * 0.22) {
          setIsDrawerOverDark(true);
          return;
        }
      }

      // 3. Over any tall full-bleed dark video section (e.g. SplitVideoShowcase)
      const videos = document.querySelectorAll("video");
      for (const vid of videos) {
        const rect = vid.getBoundingClientRect();
        if (
          rect.height > 200 &&
          rect.top <= sampleY &&
          rect.bottom >= sampleY
        ) {
          setIsDrawerOverDark(true);
          return;
        }
      }

      setIsDrawerOverDark(false);
    };

    evaluateDrawerBackdropTone();
    window.addEventListener("scroll", evaluateDrawerBackdropTone, {
      passive: true,
    });
    window.addEventListener("resize", evaluateDrawerBackdropTone, {
      passive: true,
    });

    return () => {
      window.removeEventListener("scroll", evaluateDrawerBackdropTone);
      window.removeEventListener("resize", evaluateDrawerBackdropTone);
    };
  }, [isMobileMenuOpen, isHomePage, pathname]);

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

  const featuredEditorialCards = useMemo(() => {
    if (!activeMenu) return [];
    const usedProductIds = new Set<string>();

    return activeMenu.featuredSpecs.map((spec) => {
      const candidates = queryLiveProducts(
        (p) => spec.filter(p) && !usedProductIds.has(p.id),
        1,
        activeMenu.id === "sale"
      );
      const fallback =
        candidates[0] ??
        queryLiveProducts((p) => !usedProductIds.has(p.id), 1)[0] ??
        PRODUCTS[0];

      if (fallback) {
        usedProductIds.add(fallback.id);
      }

      const image = fallback?.colors[0]?.images[0] ?? "";
      const liveMeta = fallback
        ? activeMenu.id === "sale" && fallback.discountLabel
          ? `${fallback.discountLabel} · From ${formatPrice(fallback.price)}`
          : `Featured · ${fallback.name} (${formatPrice(fallback.price)})`
        : spec.eyebrow;

      return {
        ...spec,
        image,
        liveMeta,
      };
    });
  }, [activeMenu]);

  const subCategoryPreviewProducts = useMemo(() => {
    if (!activeSubCategory) return [];
    return queryLiveProducts(
      activeSubCategory.filter,
      3,
      Boolean(activeSubCategory.preferSaleSort)
    );
  }, [activeSubCategory]);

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
                    className="mx-auto grid w-full max-w-[1680px] grid-cols-12 gap-8 px-8 py-9 xl:px-12"
                  >
                  {/* LEFT COLUMN (4 Cols): Blush-White Editorial Directory + Large Condensed Subcategories */}
                  <div className="col-span-4 flex flex-col justify-between rounded-xl border border-[#E11D2E]/15 bg-[#FFF6F7] p-6">
                    <div>
                      <p className="inline-flex items-center font-mono text-[10px] font-bold tracking-[0.2em] text-[#E11D2E] uppercase">
                        <span>
                          {activeMenu.isAccent
                            ? "LIMITED ARCHIVE OFFERS"
                            : `${activeMenu.label} DIRECTORY`}
                        </span>
                      </p>

                      <ul className="mt-4 flex flex-col gap-1">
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
                                  : 0.04 + subIdx * 0.04,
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
                                className={`group flex items-center justify-between py-1.5 font-display text-3xl leading-[0.95] font-black tracking-[-0.01em] uppercase transition-all duration-200 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#E11D2E] xl:text-4xl ${
                                  isDimmed ? "opacity-30" : "opacity-100"
                                }`}
                              >
                                <span
                                  className={`transition-all duration-200 ${
                                    isSubHovered
                                      ? "translate-x-1.5 text-[#E11D2E]"
                                      : "text-[#0A0A0A] group-hover:translate-x-1.5 group-hover:text-[#E11D2E]"
                                  }`}
                                >
                                  {sub.label}
                                </span>
                                <ArrowRight
                                  className={`h-5 w-5 shrink-0 transition-all duration-200 ${
                                    isSubHovered
                                      ? "translate-x-0 text-[#E11D2E] opacity-100"
                                      : "-translate-x-2 text-[#E11D2E] opacity-0 group-hover:translate-x-0 group-hover:opacity-100"
                                  }`}
                                  strokeWidth={2.2}
                                />
                                </Link>
                              </motion.li>
                            );
                          })}
                      </ul>
                    </div>

                    {/* Bottom Shop All Button */}
                    <div className="mt-6 border-t border-[#E11D2E]/15 pt-4">
                      <Link
                        href={activeMenu.shopAllHref}
                        onClick={() => closeMegaMenuImmediate()}
                        className="group inline-flex items-center gap-2 rounded-full bg-[#E11D2E] px-4 py-2 font-sans text-xs font-bold tracking-[0.12em] text-white uppercase transition-colors duration-200 hover:bg-[#0A0A0A]"
                      >
                        <span>{activeMenu.shopAllLabel}</span>
                        <ArrowRight
                          className="h-3.5 w-3.5 transition-transform duration-200 group-hover:translate-x-1"
                          strokeWidth={2}
                        />
                      </Link>
                    </div>
                  </div>

                  {/* RIGHT PANEL (8 Cols): Dynamic Live Preview Stage */}
                  <div className="col-span-8 min-h-[305px]">
                    <AnimatePresence mode="wait" initial={false}>
                      {activeSubCategory ? (
                        /* STATE B: Subcategory Hover -> Live 3-Product Auto-Synced Grid */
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
                          className="flex h-full flex-col justify-between"
                        >
                          <div className="mb-5 flex items-center justify-between gap-4 border-b border-neutral-200 pb-3.5">
                            <p className="truncate font-sans text-xs font-medium text-neutral-600 sm:text-sm">
                              {activeSubCategory.tagline}
                            </p>
                            <Link
                              href={activeSubCategory.href}
                              onClick={() =>
                                handleCatalogLinkActivation(
                                  activeSubCategory.catalogPayload
                                )
                              }
                              className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-[#E11D2E] bg-[#FFF5F6] px-4 py-1.5 font-sans text-xs font-bold tracking-[0.06em] text-[#E11D2E] uppercase transition-colors duration-200 hover:bg-[#E11D2E] hover:text-white"
                            >
                              <span>{activeSubCategory.viewAllLabel}</span>
                              <ArrowRight
                                className="h-3.5 w-3.5"
                                strokeWidth={2}
                              />
                            </Link>
                          </div>

                          <div className="grid grid-cols-3 gap-4">
                            {subCategoryPreviewProducts.map((product) => {
                              const thumb = product.colors[0]?.images[0] ?? "";
                              const badge = getProductLiveBadge(
                                product,
                                activeMenu.id === "sale"
                              );

                              return (
                                <Link
                                  key={product.id}
                                  href={`/product/${product.slug}`}
                                  onClick={() => closeMegaMenuImmediate()}
                                  className="group flex min-w-0 flex-col border border-neutral-200 bg-[#FFFFFF] p-2.5 transition-colors duration-200 hover:border-[#E11D2E]"
                                >
                                  <div className="relative aspect-[4/4.3] w-full overflow-hidden bg-[#F6F6F6]">
                                    {badge && (
                                      <span
                                        className={`pointer-events-none absolute top-2.5 left-2.5 z-10 px-2 py-0.5 font-sans text-[10px] font-semibold tracking-[0.07em] uppercase ${
                                          badge.isCrimson
                                            ? "bg-[#E11D2E] text-white"
                                            : "bg-[#111111] text-white"
                                        }`}
                                      >
                                        {badge.text}
                                      </span>
                                    )}
                                    {/* eslint-disable-next-line @next/next/no-img-element */}
                                    <img
                                      src={thumb}
                                      alt={product.name}
                                      loading="lazy"
                                      decoding="async"
                                      className="h-full w-full object-cover object-center transition-transform duration-500 ease-out group-hover:scale-[1.04]"
                                    />
                                  </div>

                                  <div className="mt-3 flex flex-col gap-0.5 px-0.5">
                                    <span className="font-sans text-[10px] font-medium tracking-[0.08em] text-[#E11D2E] uppercase">
                                      {formatCategoryLabel(product.category)}
                                    </span>
                                    <h4 className="truncate font-sans text-[13px] font-medium text-[#111111] group-hover:text-[#E11D2E]">
                                      {product.name}
                                    </h4>
                                    <div className="mt-0.5 flex items-baseline gap-2 tabular-nums">
                                      <span className="font-sans text-[13px] font-semibold text-[#111111]">
                                        {formatPrice(product.price)}
                                      </span>
                                      {product.originalPrice && (
                                        <span className="font-sans text-[11px] font-normal text-neutral-400 line-through">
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
                        /* STATE A: Default Top-Nav Hover -> 2 Large Featured Editorial Photo Cards */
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
                          className="grid h-full grid-cols-2 gap-5"
                        >
                          {featuredEditorialCards.map((card) => (
                            <Link
                              key={card.id}
                              href={card.href}
                              onClick={() => closeMegaMenuImmediate()}
                              className="group relative flex min-h-[295px] flex-col justify-end overflow-hidden rounded-xl border border-neutral-200 bg-[#F4F4F4] p-6 transition-colors hover:border-[#E11D2E]"
                            >
                              {card.image && (
                                /* eslint-disable-next-line @next/next/no-img-element */
                                <img
                                  src={card.image}
                                  alt={card.title}
                                  loading="lazy"
                                  decoding="async"
                                  className="absolute inset-0 h-full w-full object-cover object-center transition-transform duration-500 ease-out group-hover:scale-[1.03]"
                                />
                              )}
                              <div
                                aria-hidden="true"
                                className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/85 via-black/30 to-transparent"
                              />

                              <div className="relative z-10 flex items-end justify-between gap-4">
                                <div className="min-w-0">
                                  <span className="inline-block rounded-full bg-[#E11D2E] px-2.5 py-0.5 font-mono text-[10px] font-bold tracking-[0.12em] text-white uppercase">
                                    {card.liveMeta}
                                  </span>
                                  <h4 className="mt-2 font-display text-3xl leading-none font-black tracking-[-0.01em] text-white uppercase">
                                    {card.title}
                                  </h4>
                                  <p className="mt-1 line-clamp-1 font-sans text-xs text-white/85">
                                    {card.subtitle}
                                  </p>
                                </div>

                                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-white text-[#0A0A0A] transition-colors duration-200 group-hover:bg-[#E11D2E] group-hover:text-white">
                                  <ArrowUpRight
                                    className="h-4 w-4"
                                    strokeWidth={2.2}
                                  />
                                </span>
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

      {/* Mobile Slide-Out Real Transparent Liquid-Glass Crimson Drawer (< lg ONLY) */}
      <AnimatePresence>
        {isMobileMenuOpen && (
          <>
            {/* SVG Liquid-Glass Refraction Filter (bends live page lines behind the glass) */}
            <svg
              aria-hidden="true"
              width="0"
              height="0"
              className="pointer-events-none fixed h-0 w-0"
            >
              <defs>
                <filter
                  id="dreevv-liquid-glass-refract"
                  x="-10%"
                  y="-10%"
                  width="120%"
                  height="120%"
                  colorInterpolationFilters="sRGB"
                >
                  <feTurbulence
                    type="fractalNoise"
                    baseFrequency="0.011 0.016"
                    numOctaves="2"
                    seed="7"
                    result="noise"
                  />
                  <feGaussianBlur
                    in="noise"
                    stdDeviation="2.4"
                    result="smoothNoise"
                  />
                  <feDisplacementMap
                    in="SourceGraphic"
                    in2="smoothNoise"
                    scale="16"
                    xChannelSelector="R"
                    yChannelSelector="G"
                  />
                </filter>
              </defs>
            </svg>

            {/* Crystal-Clear Non-Foggy Backdrop so products behind remain sharp & visible */}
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
              className="fixed inset-0 z-50 bg-black/10 lg:hidden"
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
                background: isDrawerOverDark
                  ? "linear-gradient(160deg, rgba(225,29,46,0.22) 0%, rgba(16,6,9,0.34) 48%, rgba(190,18,42,0.26) 100%)"
                  : "linear-gradient(160deg, rgba(225,29,46,0.16) 0%, rgba(255,255,255,0.22) 48%, rgba(200,16,46,0.18) 100%)",
                backdropFilter:
                  "url(#dreevv-liquid-glass-refract) blur(1.5px) saturate(175%) contrast(1.08)",
                WebkitBackdropFilter: "blur(3px) saturate(185%) contrast(1.06)",
                boxShadow:
                  "-16px 0 42px rgba(0,0,0,0.25), inset 1.5px 0 0 rgba(255,255,255,0.62), inset 4px 0 14px rgba(225,29,46,0.26), inset 0 1px 0 rgba(255,255,255,0.38)",
              }}
              initial={prefersReducedMotion ? { opacity: 0 } : { x: "100%" }}
              animate={prefersReducedMotion ? { opacity: 1 } : { x: 0 }}
              exit={prefersReducedMotion ? { opacity: 0 } : { x: "100%" }}
              transition={
                prefersReducedMotion
                  ? { duration: 0.16 }
                  : { type: "spring", bounce: 0, duration: 0.34 }
              }
              className={`fixed inset-y-0 right-0 z-50 flex h-[100dvh] w-[84vw] max-w-[330px] flex-col overflow-hidden border-l border-white/60 transition-colors duration-300 lg:hidden ${
                isDrawerOverDark ? "text-white" : "text-[#0A0A0A]"
              }`}
            >
              {/* Hard Refractive Prism Edge & Specular Sheen */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 overflow-hidden"
              >
                {/* Chromatic dispersion rim right along the sharp left glass edge */}
                <div
                  className="absolute inset-y-0 left-0 w-[6px]"
                  style={{
                    background:
                      "linear-gradient(90deg, rgba(255,255,255,0.56) 0%, rgba(255,95,120,0.38) 45%, rgba(120,210,255,0.18) 78%, rgba(255,255,255,0) 100%)",
                  }}
                />
                {/* Subtle glossy top reflection */}
                <div
                  className={`absolute inset-0 bg-gradient-to-b ${
                    isDrawerOverDark
                      ? "from-white/[0.16] via-transparent to-black/25"
                      : "from-white/[0.28] via-transparent to-[#E11D2E]/[0.08]"
                  }`}
                />
              </div>

              {/* Top Bar */}
              <div
                className={`relative z-10 flex shrink-0 items-center justify-between border-b px-6 pt-[calc(1rem+env(safe-area-inset-top,0px))] pb-3.5 transition-colors duration-300 ${
                  isDrawerOverDark ? "border-white/20" : "border-black/15"
                }`}
              >
                <Link
                  href="/"
                  onClick={() => {
                    setIsMobileMenuOpen(false);
                    setExpandedMobileSection(null);
                  }}
                  aria-label="Dreevv Home"
                  className={`inline-flex items-center ${
                    isDrawerOverDark
                      ? "drop-shadow-[0_1px_6px_rgba(0,0,0,0.6)]"
                      : "drop-shadow-[0_1px_6px_rgba(255,255,255,0.85)]"
                  }`}
                >
                  <DreevvDominoLogo
                    variant={isDrawerOverDark ? "light" : "dark"}
                    className="h-[15px]"
                  />
                </Link>
                <button
                  type="button"
                  onClick={() => {
                    setIsMobileMenuOpen(false);
                    setExpandedMobileSection(null);
                  }}
                  aria-label="Close navigation menu"
                  className={`flex h-8 w-8 items-center justify-center rounded-full transition-transform hover:text-[#E11D2E] active:scale-90 ${
                    isDrawerOverDark
                      ? "text-white drop-shadow-[0_1px_4px_rgba(0,0,0,0.65)]"
                      : "text-[#0A0A0A] drop-shadow-[0_1px_4px_rgba(255,255,255,0.85)]"
                  }`}
                >
                  <X className="h-5 w-5" strokeWidth={2.2} />
                </button>
              </div>

              {/* Clean Borderless Inline Accordion Dropdown Navigation */}
              <div className="relative z-10 flex flex-1 flex-col justify-between overflow-x-hidden overflow-y-auto overscroll-contain px-6 py-4">
                <nav
                  aria-label="Mobile categories"
                  className={`divide-y transition-colors duration-300 ${
                    isDrawerOverDark ? "divide-white/18" : "divide-black/12"
                  }`}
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
                              : { scale: 1.03, x: 5 }
                          }
                          whileTap={
                            prefersReducedMotion
                              ? undefined
                              : { scale: 1.05, x: 6 }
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
                          className={`flex w-full origin-left items-center justify-between py-3 text-left font-sans text-[21px] font-semibold tracking-[-0.015em] transition-colors duration-200 ${
                            isDrawerOverDark
                              ? isExpanded
                                ? "text-[#FF7A88] [text-shadow:0_1px_10px_rgba(0,0,0,0.75)]"
                                : "text-white [text-shadow:0_1px_10px_rgba(0,0,0,0.72)] hover:text-[#FF7A88]"
                              : isExpanded
                                ? "text-[#E11D2E] [text-shadow:0_1px_8px_rgba(255,255,255,0.9)]"
                                : "text-[#0A0A0A] [text-shadow:0_1px_10px_rgba(255,255,255,0.92)] hover:text-[#E11D2E]"
                          }`}
                        >
                          <span className="flex items-center gap-2.5">
                            <span>{row.label}</span>
                            {row.hot && (
                              <span className="rounded-full bg-[#E11D2E] px-2 py-0.5 font-sans text-[10px] font-bold tracking-[0.06em] text-white uppercase [text-shadow:none] shadow-[0_2px_10px_rgba(225,29,46,0.55)]">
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
                            className={`inline-flex items-center justify-center ${
                              isDrawerOverDark
                                ? "text-white/90 drop-shadow-[0_1px_6px_rgba(0,0,0,0.65)]"
                                : "text-[#0A0A0A]/85 drop-shadow-[0_1px_6px_rgba(255,255,255,0.9)]"
                            }`}
                          >
                            <ChevronRight className="h-5 w-5" strokeWidth={2.2} />
                          </motion.span>
                        </motion.button>

                        {/* Clean Borderless Inline Dropdown Sub-List (Zero Left Bar, Larger Text, Tactile Pop-Up) */}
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
                              <ul
                                className={`mb-3 space-y-0.5 rounded-2xl px-3.5 py-2 backdrop-blur-[4px] transition-colors duration-300 ${
                                  isDrawerOverDark
                                    ? "bg-black/28"
                                    : "bg-white/48 shadow-[inset_0_1px_0_rgba(255,255,255,0.65)]"
                                }`}
                              >
                                {menuData.links.map((subLink) => (
                                  <motion.li
                                    key={subLink.href + subLink.label}
                                    whileHover={
                                      prefersReducedMotion
                                        ? undefined
                                        : { scale: 1.03, x: 5 }
                                    }
                                    whileTap={
                                      prefersReducedMotion
                                        ? undefined
                                        : { scale: 1.05, x: 6 }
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
                                      className={`group flex items-center justify-between py-2 font-sans text-[17px] font-medium transition-colors ${
                                        isDrawerOverDark
                                          ? "text-white/95 [text-shadow:0_1px_8px_rgba(0,0,0,0.75)] hover:text-[#FF7A88] active:text-[#FF7A88]"
                                          : "text-[#0A0A0A] [text-shadow:0_1px_10px_rgba(255,255,255,0.94)] hover:text-[#E11D2E] active:text-[#E11D2E]"
                                      }`}
                                    >
                                      <span>{subLink.label}</span>
                                      <ChevronRight
                                        className={`h-4.5 w-4.5 shrink-0 transition-transform duration-200 group-hover:translate-x-1 ${
                                          isDrawerOverDark
                                            ? "text-white/85 group-hover:text-[#FF7A88]"
                                            : "text-[#0A0A0A]/75 group-hover:text-[#E11D2E]"
                                        }`}
                                        strokeWidth={2.2}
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
                <div
                  className={`mt-6 space-y-1 border-t pt-4 pb-[env(safe-area-inset-bottom,0px)] transition-colors duration-300 ${
                    isDrawerOverDark ? "border-white/20" : "border-black/15"
                  }`}
                >
                  <Link
                    href="/shop"
                    onClick={() => {
                      setIsMobileMenuOpen(false);
                      setExpandedMobileSection(null);
                    }}
                    className="mb-2 flex h-10 w-full items-center justify-between rounded-full border border-white/35 bg-[#E11D2E]/90 px-5 font-sans text-[13px] font-semibold text-white shadow-[0_8px_24px_rgba(225,29,46,0.42)] transition-colors hover:bg-[#E11D2E] active:scale-[0.98]"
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
                    className={`flex w-full origin-left items-center justify-between py-2.5 font-sans text-[15px] font-semibold transition-colors ${
                      isDrawerOverDark
                        ? "text-white [text-shadow:0_1px_8px_rgba(0,0,0,0.7)] hover:text-[#FF7A88]"
                        : "text-[#0A0A0A] [text-shadow:0_1px_10px_rgba(255,255,255,0.94)] hover:text-[#E11D2E]"
                    }`}
                  >
                    <span className="flex items-center gap-2.5">
                      <ShoppingBag
                        className={`h-4 w-4 ${
                          isDrawerOverDark ? "text-[#FF7A88]" : "text-[#E11D2E]"
                        }`}
                        strokeWidth={2}
                      />
                      <span>Shopping Bag</span>
                    </span>
                    <span className="font-mono text-xs font-bold">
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
                      className={`flex w-full items-center justify-between py-2.5 font-sans text-[15px] font-semibold transition-colors ${
                        isDrawerOverDark
                          ? "text-white/95 [text-shadow:0_1px_8px_rgba(0,0,0,0.7)] hover:text-white"
                          : "text-[#0A0A0A]/90 [text-shadow:0_1px_10px_rgba(255,255,255,0.94)] hover:text-[#E11D2E]"
                      }`}
                    >
                      <span className="flex items-center gap-2.5">
                        <User className="h-4 w-4" strokeWidth={2} />
                        <span>Track Order &amp; Account</span>
                      </span>
                      <ChevronRight className="h-4 w-4" strokeWidth={2.2} />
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
