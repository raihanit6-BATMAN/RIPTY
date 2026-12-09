"use client";

import { useState, type ReactNode } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  BarChart3,
  Barcode,
  Boxes,
  ChevronLeft,
  ChevronRight,
  FolderTree,
  HelpCircle,
  LayoutDashboard,
  LogOut,
  Menu,
  Package,
  Plus,
  Receipt,
  Settings,
  ShoppingCart,
  Sparkles,
  Store,
  X,
} from "lucide-react";
import { PosQuickGuideModal } from "@/src/components/admin/PosQuickGuideModal";

const NAV_GROUPS = [
  {
    title: "SELL",
    items: [
      { href: "/admin", label: "Overview", icon: LayoutDashboard, exact: true },
      { href: "/admin/pos", label: "POS Counter", icon: ShoppingCart },
      { href: "/admin/orders", label: "Orders", icon: Receipt },
    ],
  },
  {
    title: "CATALOG",
    items: [
      { href: "/admin/products", label: "Products", icon: Package },
      { href: "/admin/barcodes", label: "Barcodes", icon: Barcode },
      { href: "/admin/inventory", label: "Inventory", icon: Boxes },
      { href: "/admin/categories", label: "Categories", icon: FolderTree },
      { href: "/admin/collections", label: "Collections", icon: Sparkles },
    ],
  },
  {
    title: "STORE & INSIGHTS",
    items: [
      { href: "/admin/online-store", label: "Online Store", icon: Store },
      { href: "/admin/reports", label: "Reports", icon: BarChart3 },
    ],
  },
] as const;

function getPageMeta(pathname: string): { title: string; subtitle: string } {
  if (pathname === "/admin") {
    return { title: "Overview", subtitle: "Live showroom & catalog operations" };
  }
  if (pathname === "/admin/pos") {
    return {
      title: "Create Transaction",
      subtitle: "Scan barcodes hands-free or tap items to bill",
    };
  }
  if (pathname.startsWith("/admin/orders")) {
    return {
      title: "Orders & Returns",
      subtitle: "POS receipts, online orders, and size exchanges",
    };
  }
  if (pathname === "/admin/products/new") {
    return {
      title: "Add Product",
      subtitle: "Create product, upload photos & generate barcodes",
    };
  }
  if (pathname.startsWith("/admin/products/")) {
    return {
      title: "Edit Product",
      subtitle: "Update details, photos, pricing & variant stock",
    };
  }
  if (pathname.startsWith("/admin/products")) {
    return {
      title: "Products",
      subtitle: "Manage catalog inventory, variants & storefront sync",
    };
  }
  if (pathname.startsWith("/admin/barcodes")) {
    return {
      title: "Barcode Stickers",
      subtitle: "Print thermal roll & A4 Code-128 price labels",
    };
  }
  if (pathname.startsWith("/admin/inventory")) {
    return {
      title: "Inventory Ledger",
      subtitle: "Fast stock adjustments & audit trail",
    };
  }
  if (pathname.startsWith("/admin/categories")) {
    return {
      title: "Categories",
      subtitle: "Organize navigation & homepage floor categories",
    };
  }
  if (pathname.startsWith("/admin/collections")) {
    return {
      title: "Collections",
      subtitle: "Manage seasonal drops & campaign windows",
    };
  }
  if (pathname.startsWith("/admin/online-store")) {
    return {
      title: "Online Store",
      subtitle: "Customize announcement bar, hero & lookbook hotspots",
    };
  }
  if (pathname.startsWith("/admin/reports")) {
    return {
      title: "Reports & Profit",
      subtitle: "Net profit, payment mix & China batch valuation",
    };
  }
  if (pathname.startsWith("/admin/settings")) {
    return {
      title: "Settings",
      subtitle: "Delivery fees, merchant accounts & thermal receipt footer",
    };
  }
  return { title: "DREEVV Admin", subtitle: "Store operations" };
}

export function AdminShell({
  userName,
  userRole,
  initialHasSeenPosGuide = true,
  children,
}: {
  userName: string;
  userRole: string;
  initialHasSeenPosGuide?: boolean;
  children: ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [expanded, setExpanded] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [guideOpen, setGuideOpen] = useState(!initialHasSeenPosGuide);
  const [guidePersisted, setGuidePersisted] = useState(initialHasSeenPosGuide);

  const handleDismissGuide = () => {
    setGuideOpen(false);
    if (!guidePersisted) {
      setGuidePersisted(true);
      void fetch("/api/admin/auth/onboarding", { method: "PATCH" });
    }
  };

  const isPosPage = pathname === "/admin/pos";
  const pageMeta = getPageMeta(pathname);
  const initials =
    userName
      .split(" ")
      .filter(Boolean)
      .slice(0, 2)
      .map((s) => s[0]?.toUpperCase())
      .join("") || "DV";

  const handleLogout = async () => {
    await fetch("/api/admin/auth/logout", { method: "POST" });
    router.push("/admin/login");
    router.refresh();
  };

  return (
    <div className="fixed inset-0 z-50 flex flex-col overflow-hidden bg-[#111111] text-[#111111] md:flex-row md:p-2.5 md:pl-0 print:static print:block print:bg-white print:p-0">
      {/* MOBILE TOP BAR (< md) */}
      <header className="flex h-14 shrink-0 items-center justify-between bg-[#111111] px-4 text-white md:hidden print:hidden">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => setMobileMenuOpen(true)}
            aria-label="Open navigation menu"
            className="flex h-9 w-9 items-center justify-center rounded-xl bg-white/10 text-white active:scale-95"
          >
            <Menu className="h-4.5 w-4.5" />
          </button>
          <Link
            href="/admin"
            className="font-brand text-base leading-none font-extrabold tracking-[-0.02em] uppercase"
          >
            <span className="text-[#E11D2E]">DREE</span>
            <span className="text-white">VV</span>
          </Link>
        </div>

        <div className="flex items-center gap-2">
          {!isPosPage && (
            <Link
              href="/admin/pos"
              className="inline-flex h-8 items-center gap-1.5 rounded-full bg-[#E11D2E] px-3 font-sans text-[11px] font-semibold text-white"
            >
              <ShoppingCart className="h-3.5 w-3.5" />
              <span>POS</span>
            </Link>
          )}
          <span className="flex h-8 w-8 items-center justify-center rounded-full bg-white/10 font-mono text-[11px] font-bold text-white">
            {initials}
          </span>
        </div>
      </header>

      {/* MOBILE SLIDE-OVER DRAWER (< md) */}
      {mobileMenuOpen && (
        <div
          className="fixed inset-0 z-[70] flex bg-black/65 backdrop-blur-xs md:hidden print:hidden"
          onClick={() => setMobileMenuOpen(false)}
        >
          <aside
            onClick={(e) => e.stopPropagation()}
            className="flex h-full w-72 max-w-[85vw] flex-col justify-between bg-[#111111] p-4 text-white shadow-2xl"
          >
            <div className="flex min-h-0 flex-1 flex-col">
              <div className="flex items-center justify-between border-b border-white/10 pb-4">
                <Link
                  href="/admin"
                  onClick={() => setMobileMenuOpen(false)}
                  className="font-brand text-lg leading-none font-extrabold tracking-[-0.02em] uppercase"
                >
                  <span className="text-[#E11D2E]">DREE</span>
                  <span className="text-white">VV</span>
                </Link>
                <button
                  type="button"
                  onClick={() => setMobileMenuOpen(false)}
                  aria-label="Close navigation menu"
                  className="flex h-8 w-8 items-center justify-center rounded-xl bg-white/10 text-neutral-300"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <nav className="mt-4 flex-1 space-y-5 overflow-y-auto pr-1">
                {NAV_GROUPS.map((group) => (
                  <div key={group.title}>
                    <p className="mb-2 px-3 font-mono text-[10px] font-semibold tracking-[0.16em] text-neutral-500 uppercase">
                      {group.title}
                    </p>
                    <div className="space-y-1">
                      {group.items.map((item) => {
                        const Icon = item.icon;
                        const active =
                          "exact" in item && item.exact
                            ? pathname === item.href
                            : pathname.startsWith(item.href);

                        return (
                          <Link
                            key={item.href}
                            href={item.href}
                            onClick={() => setMobileMenuOpen(false)}
                            className={`flex items-center gap-3 rounded-2xl px-3.5 py-2.5 font-sans text-xs font-semibold transition-colors ${
                              active
                                ? "bg-[#E11D2E] text-white shadow-sm"
                                : "text-[#9CA3AF] hover:bg-white/10 hover:text-white"
                            }`}
                          >
                            <Icon className="h-4.5 w-4.5 shrink-0" strokeWidth={1.9} />
                            <span>{item.label}</span>
                          </Link>
                        );
                      })}
                    </div>
                  </div>
                ))}
              </nav>
            </div>

            <div className="mt-4 space-y-2 border-t border-white/10 pt-4">
              <div className="space-y-1">
                <button
                  type="button"
                  onClick={() => {
                    setMobileMenuOpen(false);
                    setGuideOpen(true);
                  }}
                  className="flex w-full items-center gap-3 rounded-2xl px-3.5 py-2.5 font-sans text-xs font-semibold text-[#9CA3AF] transition-colors hover:bg-white/10 hover:text-white"
                >
                  <HelpCircle className="h-4.5 w-4.5 shrink-0" strokeWidth={1.9} />
                  <span>POS Guide</span>
                </button>
                <Link
                  href="/admin/settings"
                  onClick={() => setMobileMenuOpen(false)}
                  className={`flex items-center gap-3 rounded-2xl px-3.5 py-2.5 font-sans text-xs font-semibold transition-colors ${
                    pathname.startsWith("/admin/settings")
                      ? "bg-[#E11D2E] text-white shadow-sm"
                      : "text-[#9CA3AF] hover:bg-white/10 hover:text-white"
                  }`}
                >
                  <Settings className="h-4.5 w-4.5 shrink-0" strokeWidth={1.9} />
                  <span>Settings</span>
                </Link>
              </div>

              <div className="flex items-center gap-2.5 border-t border-white/10 px-2 pt-3">
                <div className="flex h-8 w-8 items-center justify-center rounded-full bg-white/10 font-mono text-xs font-bold text-white">
                  {initials}
                </div>
                <div className="min-w-0">
                  <p className="truncate font-sans text-xs font-semibold text-white">
                    {userName}
                  </p>
                  <p className="font-mono text-[10px] tracking-[0.12em] text-neutral-400 uppercase">
                    DREEVV {userRole}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={handleLogout}
                className="flex w-full items-center justify-center gap-2 rounded-2xl bg-[#E11D2E]/15 py-2.5 font-sans text-xs font-semibold text-[#E11D2E] transition-colors hover:bg-[#E11D2E] hover:text-white"
              >
                <LogOut className="h-4 w-4" />
                <span>Sign Out</span>
              </button>
            </div>
          </aside>
        </div>
      )}

      {/* DESKTOP OBSIDIAN LEFT ICON RAIL (md+) */}
      <aside
        className={`hidden shrink-0 flex-col justify-between bg-[#111111] py-3 text-white transition-[width] duration-200 md:flex print:hidden ${
          expanded ? "w-[224px] px-3" : "w-[72px] items-center px-2"
        }`}
      >
        {/* Top Brand + Collapse Toggle */}
        <div
          className={`flex w-full items-center ${
            expanded ? "justify-between px-2" : "flex-col gap-2"
          }`}
        >
          <Link
            href="/admin"
            title="DREEVV Admin Overview"
            className={`flex items-center justify-center transition-transform active:scale-95 ${
              expanded
                ? "font-brand text-lg leading-none font-extrabold tracking-[-0.02em] uppercase"
                : "h-11 w-11 rounded-2xl bg-white/[0.06] font-brand text-sm font-extrabold tracking-tight hover:bg-white/10"
            }`}
          >
            {expanded ? (
              <>
                <span className="text-[#E11D2E]">DREE</span>
                <span className="text-white">VV</span>
              </>
            ) : (
              <>
                <span className="text-[#E11D2E]">D</span>
                <span className="text-white">V</span>
              </>
            )}
          </Link>

          <button
            type="button"
            onClick={() => setExpanded((e) => !e)}
            aria-label={expanded ? "Collapse sidebar" : "Expand sidebar"}
            title={expanded ? "Collapse rail" : "Expand rail"}
            className="flex h-7 w-7 items-center justify-center rounded-xl text-[#9CA3AF] transition-colors hover:bg-white/10 hover:text-white"
          >
            {expanded ? (
              <ChevronLeft className="h-4 w-4" />
            ) : (
              <ChevronRight className="h-4 w-4" />
            )}
          </button>
        </div>

        {/* Navigation Icons / Links */}
        <nav className="my-3 flex w-full flex-1 flex-col gap-3 overflow-y-auto overflow-x-visible py-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          {NAV_GROUPS.map((group, gi) => (
            <div
              key={group.title}
              className={`flex flex-col gap-1 ${
                gi > 0 && !expanded ? "border-t border-white/10 pt-2.5" : ""
              }`}
            >
              {expanded && (
                <p className="mb-1 px-2.5 font-mono text-[9px] font-semibold tracking-[0.16em] text-neutral-500 uppercase">
                  {group.title}
                </p>
              )}
              {group.items.map((item) => {
                const Icon = item.icon;
                const active =
                  "exact" in item && item.exact
                    ? pathname === item.href
                    : pathname.startsWith(item.href);

                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    title={expanded ? undefined : item.label}
                    className={`group relative flex items-center transition-all ${
                      expanded
                        ? "h-10 gap-3 rounded-2xl px-3"
                        : "mx-auto h-11 w-11 justify-center rounded-2xl"
                    } ${
                      active
                        ? "bg-[#E11D2E] text-white shadow-[0_6px_18px_-6px_rgba(225,29,46,0.7)]"
                        : "text-[#9CA3AF] hover:bg-white/10 hover:text-white"
                    }`}
                  >
                    <Icon className="h-[18px] w-[18px] shrink-0" strokeWidth={1.9} />
                    {expanded && (
                      <span className="truncate font-sans text-xs font-semibold">
                        {item.label}
                      </span>
                    )}
                    {!expanded && (
                      <span className="pointer-events-none fixed left-[76px] z-[80] hidden -translate-y-0 rounded-xl bg-[#18181B] px-2.5 py-1.5 font-sans text-[11px] font-semibold whitespace-nowrap text-white shadow-lg ring-1 ring-white/10 group-hover:block">
                        {item.label}
                      </span>
                    )}
                  </Link>
                );
              })}
            </div>
          ))}
        </nav>

        {/* Bottom Utility Actions: POS Guide, Settings, Sign Out */}
        <div className="flex w-full flex-col gap-1.5 border-t border-white/10 pt-3">
          <button
            type="button"
            onClick={() => setGuideOpen(true)}
            title={expanded ? undefined : "POS Guide"}
            className={`group relative flex items-center text-[#9CA3AF] transition-all hover:bg-white/10 hover:text-white ${
              expanded
                ? "h-10 w-full gap-3 rounded-2xl px-3"
                : "mx-auto h-11 w-11 justify-center rounded-2xl"
            }`}
          >
            <HelpCircle className="h-[18px] w-[18px] shrink-0" strokeWidth={1.9} />
            {expanded && (
              <span className="truncate font-sans text-xs font-semibold">
                POS Guide
              </span>
            )}
            {!expanded && (
              <span className="pointer-events-none fixed left-[76px] z-[80] hidden rounded-xl bg-[#18181B] px-2.5 py-1.5 font-sans text-[11px] font-semibold whitespace-nowrap text-white shadow-lg ring-1 ring-white/10 group-hover:block">
                POS Guide
              </span>
            )}
          </button>

          <Link
            href="/admin/settings"
            title={expanded ? undefined : "Settings"}
            className={`group relative flex items-center transition-all ${
              expanded
                ? "h-10 w-full gap-3 rounded-2xl px-3"
                : "mx-auto h-11 w-11 justify-center rounded-2xl"
            } ${
              pathname.startsWith("/admin/settings")
                ? "bg-[#E11D2E] text-white shadow-[0_6px_18px_-6px_rgba(225,29,46,0.7)]"
                : "text-[#9CA3AF] hover:bg-white/10 hover:text-white"
            }`}
          >
            <Settings className="h-[18px] w-[18px] shrink-0" strokeWidth={1.9} />
            {expanded && (
              <span className="truncate font-sans text-xs font-semibold">
                Settings
              </span>
            )}
            {!expanded && (
              <span className="pointer-events-none fixed left-[76px] z-[80] hidden rounded-xl bg-[#18181B] px-2.5 py-1.5 font-sans text-[11px] font-semibold whitespace-nowrap text-white shadow-lg ring-1 ring-white/10 group-hover:block">
                Settings
              </span>
            )}
          </Link>

          <button
            type="button"
            onClick={handleLogout}
            title={expanded ? undefined : "Sign Out"}
            className={`group relative mt-1 flex items-center justify-center rounded-2xl bg-[#E11D2E]/12 text-[#E11D2E] transition-colors hover:bg-[#E11D2E] hover:text-white ${
              expanded ? "h-10 w-full gap-2.5 px-3" : "mx-auto h-11 w-11"
            }`}
          >
            <LogOut className="h-[18px] w-[18px] shrink-0" strokeWidth={1.9} />
            {expanded && (
              <span className="font-sans text-xs font-semibold">Sign Out</span>
            )}
            {!expanded && (
              <span className="pointer-events-none fixed left-[76px] z-[80] hidden rounded-xl bg-[#18181B] px-2.5 py-1.5 font-sans text-[11px] font-semibold whitespace-nowrap text-white shadow-lg ring-1 ring-white/10 group-hover:block">
                Sign Out
              </span>
            )}
          </button>
        </div>
      </aside>

      {/* INNER CRISP WHITE WORKSPACE FRAME */}
      <div className="flex min-h-0 flex-1 flex-col overflow-hidden bg-[#FFFFFF] md:rounded-[24px] md:shadow-2xl print:overflow-visible print:rounded-none print:shadow-none">
        {/* UNIFIED TOP HEADER BAR */}
        <header className="hidden h-16 shrink-0 items-center justify-between border-b border-[#ECEEF2] bg-white px-6 md:flex print:hidden">
          <div className="flex min-w-0 items-center gap-3">
            <h1 className="truncate font-sans text-lg font-bold tracking-[-0.015em] text-[#111111]">
              {pageMeta.title}
            </h1>
            <span className="hidden text-xs text-[#6B7280] xl:inline">
              · {pageMeta.subtitle}
            </span>
          </div>

          <div className="flex shrink-0 items-center gap-2.5">
            {isPosPage ? (
              <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1.5 font-sans text-[11px] font-semibold text-emerald-700">
                <span className="h-2 w-2 rounded-full bg-emerald-500" />
                Scanner Ready
              </span>
            ) : (
              <Link
                href="/admin/products/new"
                className="inline-flex h-9 items-center gap-1.5 rounded-full bg-[#E11D2E] px-4 font-sans text-xs font-semibold text-white transition-colors hover:bg-[#C81626]"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>New Product</span>
              </Link>
            )}

            {!isPosPage && (
              <Link
                href="/admin/pos"
                title="Open POS Counter"
                className="inline-flex h-9 items-center gap-1.5 rounded-full border border-[#ECEEF2] bg-[#F6F7F9] px-3.5 font-sans text-xs font-semibold text-[#111111] transition-colors hover:border-[#111111]"
              >
                <ShoppingCart className="h-3.5 w-3.5 text-[#E11D2E]" />
                <span>POS</span>
              </Link>
            )}

            <div className="flex items-center gap-2.5 rounded-full border border-[#ECEEF2] bg-[#F6F7F9] py-1 pr-3.5 pl-1.5">
              <div className="flex h-7 w-7 items-center justify-center rounded-full bg-[#111111] font-mono text-[10px] font-bold text-white">
                {initials}
              </div>
              <div className="leading-tight">
                <p className="font-sans text-[11px] font-semibold text-[#111111]">
                  {userName}
                </p>
                <p className="font-mono text-[9px] font-semibold tracking-[0.1em] text-[#6B7280] uppercase">
                  DREEVV {userRole}
                </p>
              </div>
            </div>
          </div>
        </header>

        {/* WORKSPACE CONTENT */}
        <main
          className={`min-h-0 flex-1 print:overflow-visible print:p-0 ${
            isPosPage
              ? "overflow-y-auto bg-white p-3 sm:p-4 lg:overflow-hidden lg:p-5"
              : "overflow-y-auto bg-[#F6F7F9]/60 p-4 sm:p-6 lg:p-7"
          }`}
        >
          {children}
        </main>
      </div>

      <PosQuickGuideModal open={guideOpen} onDismiss={handleDismissGuide} />
    </div>
  );
}

// Keep backward-compatible export name if referenced elsewhere
export const AdminSidebar = AdminShell;
