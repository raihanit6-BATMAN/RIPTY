"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  BarChart3,
  Barcode,
  Boxes,
  FolderTree,
  LayoutDashboard,
  LogOut,
  Package,
  Receipt,
  Settings,
  ShoppingCart,
  Sparkles,
  Store,
} from "lucide-react";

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
      { href: "/admin/settings", label: "Settings", icon: Settings },
    ],
  },
] as const;

export function AdminSidebar({
  userName,
  userRole,
}: {
  userName: string;
  userRole: string;
}) {
  const pathname = usePathname();
  const router = useRouter();

  const handleLogout = async () => {
    await fetch("/api/admin/auth/logout", { method: "POST" });
    router.push("/admin/login");
    router.refresh();
  };

  return (
    <aside className="flex w-full shrink-0 flex-col justify-between border-b border-neutral-200 bg-[#0A0A0A] text-white md:w-60 md:border-r md:border-b-0">
      <div className="overflow-y-auto">
        <div className="flex items-center justify-between border-b border-white/10 px-5 py-4">
          <Link
            href="/admin"
            className="font-brand text-lg leading-none font-extrabold tracking-[-0.02em] uppercase"
          >
            <span className="text-[#E11D2E]">DREE</span>
            <span className="text-white">VV</span>
          </Link>
          <span className="rounded-xs bg-white/10 px-2 py-0.5 font-mono text-[9px] font-bold tracking-[0.14em] text-neutral-300 uppercase">
            ADMIN
          </span>
        </div>

        <nav className="flex gap-2 overflow-x-auto p-3 md:flex-col md:gap-4">
          {NAV_GROUPS.map((group) => (
            <div key={group.title} className="flex items-center gap-1 md:block">
              <p className="mb-1.5 hidden px-3 font-mono text-[9px] font-bold tracking-[0.18em] text-neutral-500 uppercase md:block">
                {group.title}
              </p>
              <div className="flex gap-1 md:flex-col">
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
                      className={`flex shrink-0 items-center gap-2.5 rounded-md px-3 py-2 font-sans text-xs font-semibold transition-colors ${
                        active
                          ? "bg-[#E11D2E] text-white"
                          : "text-neutral-300 hover:bg-white/10 hover:text-white"
                      }`}
                    >
                      <Icon className="h-4 w-4 shrink-0" strokeWidth={1.8} />
                      <span>{item.label}</span>
                    </Link>
                  );
                })}
              </div>
            </div>
          ))}
        </nav>
      </div>

      <div className="hidden border-t border-white/10 p-4 md:block">
        <p className="truncate font-sans text-xs font-semibold text-white">
          {userName}
        </p>
        <p className="font-mono text-[10px] tracking-[0.12em] text-neutral-400 uppercase">
          {userRole}
        </p>
        <button
          type="button"
          onClick={handleLogout}
          className="mt-3 flex w-full items-center justify-center gap-2 rounded-md border border-white/15 px-3 py-2 font-mono text-[10px] font-bold tracking-[0.12em] text-neutral-300 uppercase transition-colors hover:border-[#E11D2E] hover:bg-[#E11D2E] hover:text-white"
        >
          <LogOut className="h-3.5 w-3.5" strokeWidth={2} />
          <span>Sign Out</span>
        </button>
      </div>
    </aside>
  );
}
