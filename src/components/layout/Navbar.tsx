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
  ChevronDown,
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

type NavMenuKey = "clothing" | "sneakers" | "new-collection" | "sale";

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
    id: "clothing",
    label: "Clothing",
    href: "/shop/garments",
    shopAllLabel: "Shop All Clothing",
    shopAllHref: "/shop",
    subCategories: [
      {
        id: "clothing-garments",
        label: "Garments",
        href: "/shop/garments",
        viewAllLabel: "View all Garments",
        tagline:
          "480GSM boxy hoodies, 280GSM drop-shoulder tees & technical outerwear.",
        catalogPayload: { category: "Garments" },
        filter: (p) => p.category === "Garments",
      },
      {
        id: "clothing-jerseys",
        label: "Jerseys",
        href: "/shop/jerseys",
        viewAllLabel: "View all Jerseys",
        tagline: "Player-issue club kits & archival terrace football jerseys.",
        catalogPayload: { category: "Jerseys" },
        filter: (p) => p.category === "Jerseys",
      },
      {
        id: "clothing-caps",
        label: "Caps",
        href: "/shop/caps",
        viewAllLabel: "View all Caps",
        tagline:
          "Structured 6-panel twill caps, archival fitteds & heavy rib beanies.",
        catalogPayload: { category: "Caps" },
        filter: (p) => p.category === "Caps",
      },
      {
        id: "clothing-accessories",
        label: "Accessories",
        href: "/shop/accessories",
        viewAllLabel: "View all Accessories",
        tagline:
          "Cordura crossbody bags, tactical webbing belts & daily rotation hardware.",
        catalogPayload: { category: "Accessories" },
        filter: (p) => p.category === "Accessories",
      },
    ],
    featuredSpecs: [
      {
        id: "feat-clothing-1",
        eyebrow: "HEAVYWEIGHT FLEECE",
        title: "480GSM Studio Garments",
        subtitle: "Engineered boxy drape built for daily streetwear rotation.",
        href: "/shop/garments",
        filter: (p) => p.category === "Garments",
      },
      {
        id: "feat-clothing-2",
        eyebrow: "TERRACE ARCHIVE",
        title: "Player-Issue Football Kits",
        subtitle: "Iconic European club jerseys with breathable jacquard mesh.",
        href: "/shop/jerseys",
        filter: (p) => p.category === "Jerseys",
      },
    ],
  },
  {
    id: "sneakers",
    label: "Sneakers",
    href: "/shop/sneakers",
    shopAllLabel: "Shop All Sneakers",
    shopAllHref: "/shop/sneakers",
    subCategories: [
      {
        id: "sneakers-featured",
        label: "Featured Drops",
        href: "/shop/sneakers?sub=Nike",
        viewAllLabel: "View all Featured Drops",
        tagline:
          "High-demand monochrome dunks & court icons cleared by 3-point QC.",
        catalogPayload: { category: "Sneakers", subCategory: "Nike" },
        filter: (p) =>
          p.category === "Sneakers" &&
          (p.subCategory === "Nike" || isNewArrivalProduct(p)),
      },
      {
        id: "sneakers-everyday",
        label: "Everyday Rotation",
        href: "/shop/sneakers?sub=Adidas",
        viewAllLabel: "View all Everyday Rotation",
        tagline:
          "Low-profile suede gum-sole classics & crisp leather daily staples.",
        catalogPayload: { category: "Sneakers", subCategory: "Adidas" },
        filter: (p) =>
          p.category === "Sneakers" &&
          (p.subCategory === "Adidas" || p.subCategory === "Classics"),
      },
      {
        id: "sneakers-limited",
        label: "Limited Edition",
        href: "/shop/sneakers?sub=New%20Balance",
        viewAllLabel: "View all Limited Edition",
        tagline:
          "Sculpted runner silhouettes & collector-grade suede colorways.",
        catalogPayload: { category: "Sneakers", subCategory: "New Balance" },
        filter: (p) =>
          p.category === "Sneakers" &&
          (p.subCategory === "New Balance" || isNewArrivalProduct(p)),
      },
      {
        id: "sneakers-all",
        label: "All Sneakers",
        href: "/shop/sneakers",
        viewAllLabel: "View all Sneakers",
        tagline: "Complete 1:1 master-grade footwear rotation in EU 40–45.",
        catalogPayload: { category: "Sneakers" },
        filter: (p) => p.category === "Sneakers",
      },
    ],
    featuredSpecs: [
      {
        id: "feat-sneakers-1",
        eyebrow: "TERRACE SUEDE",
        title: "Gum-Sole Classics",
        subtitle:
          "Brushed calfskin suede uppers with calibrated low-profile cupsoles.",
        href: "/shop/sneakers?sub=Adidas",
        filter: (p) => p.category === "Sneakers" && p.subCategory === "Adidas",
      },
      {
        id: "feat-sneakers-2",
        eyebrow: "SCULPTED RUNNERS",
        title: "Next-Gen Rotation",
        subtitle:
          "Layered tonal mesh & suede runners built for all-day comfort.",
        href: "/shop/sneakers?sub=New%20Balance",
        filter: (p) =>
          p.category === "Sneakers" && p.subCategory === "New Balance",
      },
    ],
  },
  {
    id: "new-collection",
    label: "New Collection",
    href: "/shop",
    shopAllLabel: "Shop All New Arrivals",
    shopAllHref: "/shop",
    subCategories: [
      {
        id: "new-drop-01",
        label: "Drop 01 Releases",
        href: "/shop",
        viewAllLabel: "View all Drop 01",
        tagline: "Freshly landed Drop 01 sneakers, garments & matchday kits.",
        catalogPayload: { category: "All" },
        filter: (p) => isNewArrivalProduct(p),
      },
      {
        id: "new-footwear",
        label: "New In Sneakers",
        href: "/shop/sneakers",
        viewAllLabel: "View all Sneakers",
        tagline:
          "Latest footwear silhouettes added to the DREEVV studio vault.",
        catalogPayload: { category: "Sneakers" },
        filter: (p) => p.category === "Sneakers" && isNewArrivalProduct(p),
      },
      {
        id: "new-apparel",
        label: "New In Apparel",
        href: "/shop/garments",
        viewAllLabel: "View all Garments",
        tagline: "New-season boxy fleece, matte nylon track jackets & club kits.",
        catalogPayload: { category: "Garments" },
        filter: (p) =>
          (p.category === "Garments" || p.category === "Jerseys") &&
          isNewArrivalProduct(p),
      },
      {
        id: "new-headwear",
        label: "Headwear & Hardware",
        href: "/shop/accessories",
        viewAllLabel: "View all Accessories",
        tagline:
          "Newly released fitted caps, ballistic bags & quick-release belts.",
        catalogPayload: { category: "Accessories" },
        filter: (p) =>
          (p.category === "Caps" || p.category === "Accessories") &&
          isNewArrivalProduct(p),
      },
    ],
    featuredSpecs: [
      {
        id: "feat-new-1",
        eyebrow: "DROP 01 • 2026",
        title: "Latest Footwear Landings",
        subtitle:
          "Hand-inspected limited colorways ready for immediate dispatch.",
        href: "/shop/sneakers",
        filter: (p) => p.category === "Sneakers" && isNewArrivalProduct(p),
      },
      {
        id: "feat-new-2",
        eyebrow: "STUDIO EDITION",
        title: "Technical Outerwear & Kits",
        subtitle: "Matte nylon silhouettes & new-season player-issue jerseys.",
        href: "/shop/garments",
        filter: (p) => p.category === "Garments" && p.slug.includes("jacket"),
      },
    ],
  },
  {
    id: "sale",
    label: "Sale",
    href: "/shop",
    isAccent: true,
    shopAllLabel: "Shop All Sale Items",
    shopAllHref: "/shop",
    subCategories: [
      {
        id: "sale-sneakers",
        label: "Sneaker Markdowns",
        href: "/shop/sneakers",
        viewAllLabel: "View all Sneaker Deals",
        tagline: "Up to 33% off master-grade sneakers while studio sizes last.",
        catalogPayload: { category: "Sneakers" },
        filter: (p) => p.category === "Sneakers" && isSaleProduct(p),
        preferSaleSort: true,
      },
      {
        id: "sale-garments",
        label: "Apparel Offers",
        href: "/shop/garments",
        viewAllLabel: "View all Garments",
        tagline: "Special pricing on 480GSM boxy hoodies, tees & track pants.",
        catalogPayload: { category: "Garments" },
        filter: (p) => p.category === "Garments" && isSaleProduct(p),
        preferSaleSort: true,
      },
      {
        id: "sale-jerseys",
        label: "Jersey Specials",
        href: "/shop/jerseys",
        viewAllLabel: "View all Jerseys",
        tagline:
          "Collector pricing on Real Madrid, Barcelona & Premier League kits.",
        catalogPayload: { category: "Jerseys" },
        filter: (p) => p.category === "Jerseys" && isSaleProduct(p),
        preferSaleSort: true,
      },
      {
        id: "sale-accessories",
        label: "Caps & Essentials",
        href: "/shop/accessories",
        viewAllLabel: "View all Accessories",
        tagline:
          "Seasonal markdowns across headwear, bags & rotation care kits.",
        catalogPayload: { category: "Accessories" },
        filter: (p) =>
          (p.category === "Caps" || p.category === "Accessories") &&
          isSaleProduct(p),
        preferSaleSort: true,
      },
    ],
    featuredSpecs: [
      {
        id: "feat-sale-1",
        eyebrow: "UP TO 33% OFF",
        title: "Archive Footwear Markdowns",
        subtitle:
          "Selected core sneakers at limited-time studio archive pricing.",
        href: "/shop/sneakers",
        filter: (p) =>
          p.category === "Sneakers" && p.slug === "nike-dunk-low-retro-panda",
      },
      {
        id: "feat-sale-2",
        eyebrow: "ROTATION VALUE",
        title: "Heavyweight Fits on Offer",
        subtitle:
          "Save on 480GSM fleece & matchday jerseys before restock reset.",
        href: "/shop/garments",
        filter: (p) =>
          p.category === "Garments" && p.slug === "dreevv-480gsm-boxy-hoodie",
      },
    ],
  },
];

function isNavItemRouteActive(item: TopNavItem, pathname: string): boolean {
  if (item.id === "clothing") {
    return (
      pathname.startsWith("/shop/garments") ||
      pathname.startsWith("/shop/jerseys") ||
      pathname.startsWith("/shop/caps") ||
      pathname.startsWith("/shop/accessories")
    );
  }
  if (item.id === "sneakers") {
    return pathname.startsWith("/shop/sneakers");
  }
  if (item.id === "new-collection") {
    return pathname === "/shop";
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

export function Navbar() {
  const pathname = usePathname();
  const isHomePage = pathname === "/";
  const prefersReducedMotion = useReducedMotion();

  const [isScrolled, setIsScrolled] = useState(false);
  const [isPastHero, setIsPastHero] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [expandedMobileSection, setExpandedMobileSection] =
    useState<NavMenuKey | null>("clothing");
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

  const showAnnouncementBar =
    announcementConfig.enabled &&
    announcementConfig.items.length > 0 &&
    isHomePage &&
    !isPastHero;

  // Crisp White & Crimson Red luxury bar everywhere except initial transparent Hero top
  const isWhiteSurface =
    !isHomePage ||
    isScrolled ||
    isPastHero ||
    Boolean(activeMenu) ||
    isSearchOpen ||
    isAccountOpen ||
    isWishlistOpen;

  const trackItems = [
    ...announcementConfig.items,
    ...announcementConfig.items,
    ...announcementConfig.items,
  ];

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
            href="/shop"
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
            {/* Left: Bold Two-Tone Wide Geometric DREEVV Wordmark */}
            <Link
              href="/"
              onClick={closeMegaMenuImmediate}
              aria-label="Dreevv Home"
              className="group inline-flex items-center font-brand text-xl leading-none font-extrabold tracking-[-0.02em] uppercase transition-transform duration-200 active:scale-[0.97] sm:text-2xl"
            >
              <span className="text-[#E11D2E]">DREE</span>
              <span className="text-white">VV</span>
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
                      <p className="inline-flex items-center gap-2 font-mono text-[10px] font-bold tracking-[0.2em] text-[#E11D2E] uppercase">
                        <span
                          aria-hidden="true"
                          className="h-1.5 w-1.5 rounded-full bg-[#E11D2E]"
                        />
                        <span>
                          {activeMenu.isAccent
                            ? "LIMITED ARCHIVE OFFERS"
                            : `${activeMenu.label} DIRECTORY`}
                        </span>
                      </p>

                      <ul
                        onMouseLeave={() => setHoveredSubId(null)}
                        className="mt-4 flex flex-col gap-1"
                      >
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
                                        className={`pointer-events-none absolute top-2.5 left-2.5 z-10 px-2 py-0.5 font-mono text-[10px] font-bold tracking-[0.08em] uppercase ${
                                          badge.isCrimson
                                            ? "bg-[#E11D2E] text-white"
                                            : "bg-[#0A0A0A] text-white"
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
                                    <span className="font-mono text-[10px] font-semibold tracking-[0.12em] text-[#E11D2E] uppercase">
                                      {formatCategoryLabel(product.category)}
                                    </span>
                                    <h4 className="truncate font-sans text-xs font-semibold text-[#0A0A0A] group-hover:text-[#E11D2E] sm:text-[13px]">
                                      {product.name}
                                    </h4>
                                    <div className="mt-0.5 flex items-baseline gap-2 tabular-nums">
                                      <span className="font-sans text-xs font-bold text-[#0A0A0A] sm:text-[13px]">
                                        {formatPrice(product.price)}
                                      </span>
                                      {product.originalPrice && (
                                        <span className="font-sans text-[11px] text-neutral-400 line-through">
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

      {/* Mobile Slide-Out Poster Drawer (Bold DREEVV Crimson Red + Giant White Condensed Links + White Close Pill) */}
      <AnimatePresence>
        {isMobileMenuOpen && (
          <>
            <motion.div
              key="mobile-backdrop"
              style={{ opacity: mobileBackdropOpacity }}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.22 }}
              onClick={() => setIsMobileMenuOpen(false)}
              aria-hidden="true"
              className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs lg:hidden"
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
              style={{ x: mobileDrawerX, touchAction: "pan-y" }}
              initial={prefersReducedMotion ? { opacity: 0 } : { x: "100%" }}
              animate={prefersReducedMotion ? { opacity: 1 } : { x: 0 }}
              exit={prefersReducedMotion ? { opacity: 0 } : { x: "100%" }}
              transition={
                prefersReducedMotion
                  ? { duration: 0.18 }
                  : { type: "spring", bounce: 0, duration: 0.38 }
              }
              className="fixed inset-y-0 right-0 z-50 flex h-[100dvh] w-full max-w-sm flex-col justify-between overflow-x-hidden overflow-y-auto overscroll-contain bg-[#C8102E] px-5 pt-[calc(1.5rem+env(safe-area-inset-top,0px))] pb-[calc(1.5rem+env(safe-area-inset-bottom,0px))] text-white shadow-2xl sm:px-7 lg:hidden"
            >
              <div>
                {/* Poster Header: White DREEVV + Crisp White "× Close" Pill Button */}
                <div className="flex items-center justify-between border-b border-white/20 pb-5">
                  <Link
                    href="/"
                    onClick={() => setIsMobileMenuOpen(false)}
                    className="font-display text-3xl leading-none font-black tracking-[-0.02em] text-white uppercase"
                  >
                    DREEVV
                  </Link>
                  <button
                    type="button"
                    onClick={() => setIsMobileMenuOpen(false)}
                    aria-label="Close navigation menu"
                    className="inline-flex items-center gap-1.5 rounded-full bg-white px-4 py-1.5 font-sans text-xs font-bold text-[#C8102E] shadow-sm transition-transform active:scale-95"
                  >
                    <X className="h-3.5 w-3.5" strokeWidth={2.4} />
                    <span>Close</span>
                  </button>
                </div>

                {/* Giant Stacked White Condensed Accordion Categories */}
                <nav
                  aria-label="Mobile categories"
                  className="mt-5 flex flex-col"
                >
                  {TOP_NAV_ITEMS.map((section, idx) => {
                    const isExpanded = expandedMobileSection === section.id;

                    return (
                      <motion.div
                        key={section.id}
                        initial={
                          prefersReducedMotion ? false : { opacity: 0, x: 14 }
                        }
                        animate={{ opacity: 1, x: 0 }}
                        transition={{
                          duration: 0.28,
                          delay: 0.04 + idx * 0.04,
                          ease: SLOT_EASE,
                        }}
                        className="border-b border-white/20"
                      >
                        <button
                          type="button"
                          onClick={() =>
                            setExpandedMobileSection((prev) =>
                              prev === section.id ? null : section.id
                            )
                          }
                          aria-expanded={isExpanded}
                          className="flex w-full items-center justify-between py-3.5 text-left"
                        >
                          <span className="flex items-center gap-2.5 font-display text-4xl leading-[0.95] font-black tracking-[-0.01em] text-white uppercase">
                            <span>{section.label}</span>
                            {section.isAccent && (
                              <span className="rounded-full bg-white px-2.5 py-0.5 font-sans text-[10px] font-bold tracking-wider text-[#C8102E]">
                                HOT
                              </span>
                            )}
                          </span>
                          <ChevronDown
                            className={`h-5 w-5 shrink-0 text-white/80 transition-transform duration-200 ${
                              isExpanded ? "rotate-180 text-white" : ""
                            }`}
                            strokeWidth={2}
                          />
                        </button>

                        <AnimatePresence initial={false}>
                          {isExpanded && (
                            <motion.div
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
                              <ul className="flex flex-col gap-1 pb-4 pl-1">
                                {section.subCategories.map((sub) => (
                                  <li key={sub.id}>
                                    <Link
                                      href={sub.href}
                                      onClick={() =>
                                        handleCatalogLinkActivation(
                                          sub.catalogPayload
                                        )
                                      }
                                      className="flex items-center justify-between rounded-sm py-2 pr-2 font-sans text-sm font-semibold text-white/90 transition-colors hover:text-white"
                                    >
                                      <span>{sub.label}</span>
                                      <ArrowRight
                                        className="h-3.5 w-3.5 opacity-70"
                                        strokeWidth={2}
                                      />
                                    </Link>
                                  </li>
                                ))}

                                <li className="mt-1.5 pt-1">
                                  <Link
                                    href={section.shopAllHref}
                                    onClick={() => setIsMobileMenuOpen(false)}
                                    className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 font-mono text-[11px] font-bold tracking-[0.12em] text-white uppercase"
                                  >
                                    <span>{section.shopAllLabel}</span>
                                    <ArrowRight
                                      className="h-3 w-3"
                                      strokeWidth={2}
                                    />
                                  </Link>
                                </li>
                              </ul>
                            </motion.div>
                          )}
                        </AnimatePresence>
                      </motion.div>
                    );
                  })}
                </nav>
              </div>

              <div className="mt-6 space-y-4 border-t border-white/20 pt-5">
                <Link
                  href="/shop"
                  onClick={() => setIsMobileMenuOpen(false)}
                  className="flex w-full items-center justify-between rounded-full bg-white px-5 py-3.5 font-sans text-xs font-bold tracking-[0.14em] text-[#C8102E] uppercase shadow-md transition-colors hover:bg-[#0A0A0A] hover:text-white active:scale-[0.98]"
                >
                  <span>Shop Full Catalog</span>
                  <ArrowRight className="h-4 w-4" strokeWidth={2} />
                </Link>
                <p className="font-sans text-xs text-white/80">
                  Express nationwide delivery · Easy 7-day size swap
                </p>
              </div>
            </motion.aside>
          </>
        )}
      </AnimatePresence>
    </>
  );
}
