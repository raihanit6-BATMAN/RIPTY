"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { Barcode, Pencil, Plus, Search, Trash2 } from "lucide-react";
import { formatPrice } from "@/src/config/store";

export interface AdminProductListItem {
  id: string;
  name: string;
  slug: string;
  brand: string | null;
  gender: string;
  regularPrice: number;
  salePrice: number | null;
  isActive: boolean;
  thumbnail: string | null;
  categoryName: string;
  totalStock: number;
  variantCount: number;
  isLowStock: boolean;
}

type StatusTab = "all" | "active" | "draft" | "low" | "out";

const TABS: readonly { id: StatusTab; label: string }[] = [
  { id: "all", label: "All" },
  { id: "active", label: "Live" },
  { id: "draft", label: "Hidden" },
  { id: "low", label: "Low Stock" },
  { id: "out", label: "Out of Stock" },
];

const PAGE_SIZE = 25;

export function AdminProductsTable({
  initialProducts,
}: {
  initialProducts: AdminProductListItem[];
}) {
  const [products, setProducts] =
    useState<AdminProductListItem[]>(initialProducts);
  const [tab, setTab] = useState<StatusTab>("all");
  const [searchInput, setSearchInput] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [genderFilter, setGenderFilter] = useState("");
  const [page, setPage] = useState(1);

  // 250ms debounced search
  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedSearch(searchInput.trim().toLowerCase());
      setPage(1);
    }, 250);
    return () => window.clearTimeout(timer);
  }, [searchInput]);

  const filtered = useMemo(() => {
    return products.filter((p) => {
      if (tab === "active" && !p.isActive) return false;
      if (tab === "draft" && p.isActive) return false;
      if (tab === "low" && !(p.totalStock > 0 && p.isLowStock)) return false;
      if (tab === "out" && p.totalStock > 0) return false;
      if (genderFilter && p.gender !== genderFilter) return false;
      if (debouncedSearch) {
        const hay =
          `${p.name} ${p.brand ?? ""} ${p.slug} ${p.categoryName}`.toLowerCase();
        if (!hay.includes(debouncedSearch)) return false;
      }
      return true;
    });
  }, [products, tab, genderFilter, debouncedSearch]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const paged = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  // Optimistic Active / Draft toggle
  const toggleActive = async (id: string, current: boolean) => {
    setProducts((prev) =>
      prev.map((p) => (p.id === id ? { ...p, isActive: !current } : p))
    );
    const res = await fetch(`/api/admin/products/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ isActive: !current }),
    });
    if (!res.ok) {
      // Revert on failure
      setProducts((prev) =>
        prev.map((p) => (p.id === id ? { ...p, isActive: current } : p))
      );
    }
  };

  const deleteProduct = async (id: string, name: string) => {
    if (!window.confirm(`Delete "${name}" permanently?`)) return;
    const prev = products;
    setProducts((list) => list.filter((p) => p.id !== id));
    const res = await fetch(`/api/admin/products/${id}`, { method: "DELETE" });
    if (!res.ok) {
      setProducts(prev);
    }
  };

  return (
    <div className="mx-auto max-w-6xl space-y-5">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <span className="inline-block rounded-full bg-[#FFF1F2] px-3 py-0.5 font-mono text-[10px] font-bold tracking-[0.14em] text-[#E11D2E] uppercase">
            Catalog
          </span>
          <h2 className="mt-1 font-sans text-xl font-bold text-[#111111]">
            Products{" "}
            <span className="ml-1 rounded-full bg-[#F6F7F9] px-2.5 py-0.5 font-mono text-xs font-bold text-[#6B7280]">
              {filtered.length}
            </span>
          </h2>
        </div>
        <Link
          href="/admin/products/new"
          className="inline-flex h-10 items-center gap-1.5 rounded-full bg-[#E11D2E] px-5 font-sans text-xs font-semibold text-white transition-colors hover:bg-[#C81626]"
        >
          <Plus className="h-4 w-4" strokeWidth={2} />
          <span>Add Product</span>
        </Link>
      </div>

      {/* Card Container */}
      <div className="overflow-hidden rounded-2xl border border-[#ECEEF2] bg-white">
        {/* Top Tab Filters + Search */}
        <div className="flex flex-col gap-3 border-b border-[#ECEEF2] p-4 md:flex-row md:items-center md:justify-between">
          <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
            {TABS.map((t) => {
              const active = tab === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => {
                    setTab(t.id);
                    setPage(1);
                  }}
                  className={`shrink-0 rounded-full px-3.5 py-1.5 font-sans text-xs font-semibold transition-colors ${
                    active
                      ? "bg-[#111111] text-white"
                      : "bg-[#F6F7F9] text-[#6B7280] hover:bg-[#ECEEF2] hover:text-[#111111]"
                  }`}
                >
                  {t.label}
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-2">
            <div className="relative flex-1 md:w-64">
              <Search className="pointer-events-none absolute top-1/2 left-3.5 h-3.5 w-3.5 -translate-y-1/2 text-[#6B7280]" />
              <input
                type="search"
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                placeholder="Search products..."
                className="h-9 w-full rounded-full border border-[#ECEEF2] bg-[#F6F7F9] pr-3 pl-9 text-xs text-[#111111] focus:border-[#111111] focus:bg-white focus:outline-none"
              />
            </div>

            <select
              value={genderFilter}
              onChange={(e) => {
                setGenderFilter(e.target.value);
                setPage(1);
              }}
              className="h-9 rounded-full border border-[#ECEEF2] bg-[#F6F7F9] px-3.5 font-sans text-xs font-medium text-[#111111]"
            >
              <option value="">All (Men / Women / Unisex)</option>
              <option value="MEN">Men</option>
              <option value="WOMEN">Women</option>
              <option value="UNISEX">Unisex</option>
            </select>
          </div>
        </div>

        {/* Table */}
        <div className="overflow-x-auto">
          <table className="w-full text-left font-sans text-xs">
            <thead>
              <tr className="border-b border-[#ECEEF2] bg-[#F6F7F9] font-sans text-[11px] font-semibold text-[#6B7280]">
                <th className="px-4 py-3">Product</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Inventory</th>
                <th className="px-4 py-3">Category / Gender</th>
                <th className="px-4 py-3">Price</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {paged.length === 0 ? (
                <tr>
                  <td colSpan={6} className="p-8 text-center text-neutral-500">
                    No products match your current filter.
                  </td>
                </tr>
              ) : (
                paged.map((p) => (
                  <tr
                    key={p.id}
                    className="border-b border-neutral-100 transition-colors hover:bg-neutral-50/70"
                  >
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        <div className="h-11 w-11 shrink-0 overflow-hidden rounded-md border border-neutral-200 bg-neutral-100">
                          {p.thumbnail ? (
                            /* eslint-disable-next-line @next/next/no-img-element */
                            <img
                              src={p.thumbnail}
                              alt={p.name}
                              loading="lazy"
                              className="h-full w-full object-cover object-center"
                            />
                          ) : (
                            <div className="flex h-full w-full items-center justify-center font-mono text-[9px] text-neutral-400">
                              IMG
                            </div>
                          )}
                        </div>
                        <div className="min-w-0">
                          <Link
                            href={`/admin/products/${p.id}`}
                            className="block truncate font-semibold text-[#0A0A0A] hover:text-[#E11D2E]"
                          >
                            {p.name}
                          </Link>
                          <p className="truncate font-mono text-[10px] text-neutral-500">
                            {p.brand || "DREEVV"}
                          </p>
                        </div>
                      </div>
                    </td>

                    <td className="px-4 py-3">
                      <button
                        type="button"
                        onClick={() => toggleActive(p.id, p.isActive)}
                        className={`rounded-full px-2.5 py-0.5 font-mono text-[10px] font-bold uppercase transition-colors ${
                          p.isActive
                            ? "bg-emerald-50 text-emerald-700 hover:bg-emerald-100"
                            : "bg-neutral-200 text-neutral-600 hover:bg-neutral-300"
                        }`}
                      >
                        {p.isActive ? "Live" : "Hidden"}
                      </button>
                    </td>

                    <td className="px-4 py-3">
                      <span
                        className={`font-medium ${
                          p.totalStock === 0
                            ? "font-semibold text-[#E11D2E]"
                            : p.isLowStock
                              ? "font-semibold text-amber-700"
                              : "text-neutral-700"
                        }`}
                      >
                        {p.totalStock} in stock across {p.variantCount}{" "}
                        {p.variantCount === 1 ? "variant" : "variants"}
                      </span>
                    </td>

                    <td className="px-4 py-3">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="rounded-xs bg-neutral-100 px-2 py-0.5 font-medium text-neutral-700">
                          {p.categoryName}
                        </span>
                        <span className="rounded-xs border border-neutral-200 px-1.5 py-0.5 font-mono text-[9px] uppercase text-neutral-500">
                          {p.gender}
                        </span>
                      </div>
                    </td>

                    <td className="px-4 py-3 font-mono tabular-nums">
                      {p.salePrice ? (
                        <div className="flex flex-col">
                          <span className="font-bold text-[#E11D2E]">
                            {formatPrice(p.salePrice)}
                          </span>
                          <span className="text-[10px] text-neutral-400 line-through">
                            {formatPrice(p.regularPrice)}
                          </span>
                        </div>
                      ) : (
                        <span className="font-bold text-[#0A0A0A]">
                          {formatPrice(p.regularPrice)}
                        </span>
                      )}
                    </td>

                    <td className="px-4 py-3 text-right">
                      <div className="inline-flex items-center gap-1">
                        <Link
                          href={`/admin/products/${p.id}`}
                          className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-[#ECEEF2] bg-[#F6F7F9] text-[#6B7280] transition-colors hover:border-[#111111] hover:bg-white hover:text-[#111111]"
                          title="Edit Product"
                          aria-label={`Edit ${p.name}`}
                        >
                          <Pencil className="h-3.5 w-3.5" strokeWidth={1.8} />
                        </Link>
                        <Link
                          href={`/admin/barcodes?productId=${p.id}`}
                          className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-[#ECEEF2] bg-[#F6F7F9] text-[#6B7280] transition-colors hover:border-[#111111] hover:bg-white hover:text-[#111111]"
                          title="Print Barcode Stickers"
                          aria-label={`Print stickers for ${p.name}`}
                        >
                          <Barcode className="h-3.5 w-3.5" strokeWidth={1.8} />
                        </Link>
                        <button
                          type="button"
                          onClick={() => deleteProduct(p.id, p.name)}
                          className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-[#ECEEF2] bg-[#FFF1F2] text-[#E11D2E] transition-colors hover:bg-[#E11D2E] hover:text-white"
                          title="Delete Product"
                          aria-label={`Delete ${p.name}`}
                        >
                          <Trash2 className="h-3.5 w-3.5" strokeWidth={1.8} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination Footer */}
        {totalPages > 1 && (
          <div className="flex items-center justify-between border-t border-neutral-200 px-4 py-3 font-mono text-[11px] text-neutral-600">
            <span>
              Page {page} of {totalPages}
            </span>
            <div className="flex gap-1.5">
              <button
                type="button"
                disabled={page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="rounded-md border border-neutral-300 px-3 py-1 uppercase disabled:opacity-40"
              >
                Prev
              </button>
              <button
                type="button"
                disabled={page >= totalPages}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                className="rounded-md border border-neutral-300 px-3 py-1 uppercase disabled:opacity-40"
              >
                Next
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
