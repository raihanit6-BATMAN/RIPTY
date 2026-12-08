"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { Barcode, Pencil, Plus, Trash2 } from "lucide-react";
import { formatPrice } from "@/src/config/store";

interface AdminProductRow {
  id: string;
  name: string;
  slug: string;
  brand: string;
  gender: string;
  regularPrice: number;
  salePrice: number | null;
  isActive: boolean;
  category: { id: string; name: string };
  collection: { id: string; name: string } | null;
  variants: { stock: number; lowStockThreshold: number }[];
}

export default function AdminProductsPage() {
  const [products, setProducts] = useState<AdminProductRow[]>([]);
  const [q, setQ] = useState("");
  const [gender, setGender] = useState("");
  const [loading, setLoading] = useState(true);

  const loadProducts = useCallback(async () => {
    setLoading(true);
    const params = new URLSearchParams();
    if (q.trim()) params.set("q", q.trim());
    if (gender) params.set("gender", gender);

    const res = await fetch(`/api/admin/products?${params.toString()}`);
    if (res.ok) {
      const data = await res.json();
      setProducts(data.products ?? []);
    }
    setLoading(false);
  }, [q, gender]);

  useEffect(() => {
    void loadProducts();
  }, [loadProducts]);

  const toggleActive = async (id: string, current: boolean) => {
    await fetch(`/api/admin/products/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ isActive: !current }),
    });
    void loadProducts();
  };

  const deleteProduct = async (id: string) => {
    if (!window.confirm("Delete this product permanently?")) return;
    await fetch(`/api/admin/products/${id}`, { method: "DELETE" });
    void loadProducts();
  };

  return (
    <div className="mx-auto max-w-6xl space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="font-mono text-[10px] font-bold tracking-[0.18em] text-[#E11D2E] uppercase">
            CATALOG
          </p>
          <h1 className="mt-1 font-display text-4xl leading-none font-black uppercase">
            PRODUCTS
          </h1>
        </div>
        <Link
          href="/admin/products/new"
          className="inline-flex items-center gap-1.5 bg-[#0A0A0A] px-4 py-2.5 font-mono text-xs font-bold tracking-[0.12em] text-white uppercase hover:bg-[#E11D2E]"
        >
          <Plus className="h-4 w-4" strokeWidth={2} />
          <span>Add Product</span>
        </Link>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap gap-2.5 border border-neutral-200 bg-white p-3.5">
        <input
          type="search"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Search name, brand, slug..."
          className="h-9 flex-1 border border-neutral-300 px-3 text-xs focus:border-[#0A0A0A] focus:outline-none"
        />
        <select
          value={gender}
          onChange={(e) => setGender(e.target.value)}
          className="h-9 border border-neutral-300 bg-white px-3 font-mono text-xs uppercase"
        >
          <option value="">All Genders</option>
          <option value="MEN">Men</option>
          <option value="WOMEN">Women</option>
          <option value="UNISEX">Unisex</option>
        </select>
      </div>

      {/* Table */}
      <div className="overflow-x-auto border border-neutral-200 bg-white">
        <table className="w-full text-left font-sans text-xs">
          <thead>
            <tr className="border-b border-neutral-200 bg-neutral-50 font-mono text-[10px] tracking-[0.12em] text-neutral-500 uppercase">
              <th className="px-4 py-3">Product</th>
              <th className="px-4 py-3">Category</th>
              <th className="px-4 py-3">Gender</th>
              <th className="px-4 py-3">Price</th>
              <th className="px-4 py-3">Stock</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr>
                <td colSpan={7} className="p-6 text-center text-neutral-500">
                  Loading products...
                </td>
              </tr>
            ) : products.length === 0 ? (
              <tr>
                <td colSpan={7} className="p-6 text-center text-neutral-500">
                  No products found.
                </td>
              </tr>
            ) : (
              products.map((p) => {
                const totalStock = p.variants.reduce((s, v) => s + v.stock, 0);
                const isLow =
                  totalStock > 0 &&
                  p.variants.some((v) => v.stock <= v.lowStockThreshold);

                return (
                  <tr key={p.id} className="border-b border-neutral-100">
                    <td className="px-4 py-3">
                      <p className="font-semibold text-[#0A0A0A]">{p.name}</p>
                      <p className="font-mono text-[10px] text-neutral-500">
                        {p.brand} · {p.variants.length} variants
                      </p>
                    </td>
                    <td className="px-4 py-3 text-neutral-700">
                      {p.category.name}
                    </td>
                    <td className="px-4 py-3 font-mono text-[10px] uppercase">
                      {p.gender}
                    </td>
                    <td className="px-4 py-3 font-mono font-bold tabular-nums">
                      {formatPrice(p.salePrice ?? p.regularPrice)}
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={`inline-block px-2 py-0.5 font-mono text-[10px] font-bold uppercase ${
                          totalStock === 0
                            ? "bg-neutral-200 text-neutral-600"
                            : isLow
                              ? "bg-[#FFF0F2] text-[#E11D2E]"
                              : "bg-emerald-50 text-emerald-700"
                        }`}
                      >
                        {totalStock === 0
                          ? "Out of Stock"
                          : isLow
                            ? `Low (${totalStock})`
                            : `In Stock (${totalStock})`}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <button
                        type="button"
                        onClick={() => toggleActive(p.id, p.isActive)}
                        className={`px-2 py-0.5 font-mono text-[10px] font-bold uppercase ${
                          p.isActive
                            ? "bg-[#0A0A0A] text-white"
                            : "bg-neutral-200 text-neutral-600"
                        }`}
                      >
                        {p.isActive ? "Active" : "Draft"}
                      </button>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        <Link
                          href={`/admin/barcodes?productId=${p.id}`}
                          className="inline-flex h-8 w-8 items-center justify-center border border-neutral-200 text-neutral-600 hover:border-[#0A0A0A] hover:text-[#0A0A0A]"
                          aria-label={`Print stickers for ${p.name}`}
                          title="Print Stickers"
                        >
                          <Barcode className="h-3.5 w-3.5" strokeWidth={1.8} />
                        </Link>
                        <Link
                          href={`/admin/products/${p.id}`}
                          className="inline-flex h-8 w-8 items-center justify-center border border-neutral-200 hover:border-[#0A0A0A]"
                          aria-label={`Edit ${p.name}`}
                        >
                          <Pencil className="h-3.5 w-3.5" strokeWidth={1.8} />
                        </Link>
                        <button
                          type="button"
                          onClick={() => deleteProduct(p.id)}
                          className="inline-flex h-8 w-8 items-center justify-center border border-neutral-200 text-neutral-500 hover:border-[#E11D2E] hover:text-[#E11D2E]"
                          aria-label={`Delete ${p.name}`}
                        >
                          <Trash2 className="h-3.5 w-3.5" strokeWidth={1.8} />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
