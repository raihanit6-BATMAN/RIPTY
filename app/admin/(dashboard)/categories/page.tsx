"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import { Trash2 } from "lucide-react";

interface CategoryRow {
  id: string;
  name: string;
  slug: string;
  parentId: string | null;
  parent: { id: string; name: string } | null;
  showInNavbar: boolean;
  showOnHomepage: boolean;
  sortOrder: number;
  isActive: boolean;
  _count: { products: number };
}

function slugify(str: string) {
  return str
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

export default function AdminCategoriesPage() {
  const [categories, setCategories] = useState<CategoryRow[]>([]);
  const [name, setName] = useState("");
  const [slug, setSlug] = useState("");
  const [parentId, setParentId] = useState("");
  const [sortOrder, setSortOrder] = useState("0");
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    const res = await fetch("/api/admin/categories");
    if (res.ok) {
      const data = await res.json();
      setCategories(data.categories ?? []);
    }
  }, []);

  useEffect(() => {
    const id = window.setTimeout(() => {
      void load();
    }, 0);
    return () => window.clearTimeout(id);
  }, [load]);

  const handleCreate = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    const res = await fetch("/api/admin/categories", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name,
        slug: slug || slugify(name),
        parentId: parentId || null,
        sortOrder: Number(sortOrder) || 0,
        showInNavbar: true,
        showOnHomepage: true,
        isActive: true,
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      setError(data.error || "Failed to create category");
      return;
    }
    setName("");
    setSlug("");
    setParentId("");
    setSortOrder("0");
    void load();
  };

  const patchCategory = async (
    id: string,
    patch: Partial<Pick<CategoryRow, "showInNavbar" | "showOnHomepage" | "isActive">>
  ) => {
    await fetch(`/api/admin/categories/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(patch),
    });
    void load();
  };

  const removeCategory = async (id: string) => {
    setError(null);
    const res = await fetch(`/api/admin/categories/${id}`, { method: "DELETE" });
    if (!res.ok) {
      const data = await res.json();
      setError(data.error || "Cannot delete category");
      return;
    }
    void load();
  };

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <div>
        <span className="inline-block rounded-full bg-[#FFF1F2] px-3 py-0.5 font-mono text-[10px] font-bold tracking-[0.14em] text-[#E11D2E] uppercase">
          Product Groups
        </span>
        <h2 className="mt-1 font-sans text-xl font-bold text-[#111111]">
          Categories
        </h2>
      </div>

      {error && (
        <div className="rounded-2xl border border-[#E11D2E]/30 bg-[#FFF1F2] p-3.5 text-xs font-medium text-[#C81626]">
          {error}
        </div>
      )}

      {/* Create Form */}
      <form
        onSubmit={handleCreate}
        className="grid grid-cols-1 gap-3 rounded-2xl border border-[#ECEEF2] bg-white p-4 sm:grid-cols-5"
      >
        <input
          type="text"
          required
          placeholder="Category Name (e.g. Hoodies)"
          value={name}
          onChange={(e) => {
            setName(e.target.value);
            setSlug(slugify(e.target.value));
          }}
          className="h-10 rounded-full border border-[#ECEEF2] bg-[#F6F7F9] px-4 text-xs focus:border-[#111111] focus:bg-white focus:outline-none"
        />
        <input
          type="text"
          required
          placeholder="slug"
          value={slug}
          onChange={(e) => setSlug(slugify(e.target.value))}
          className="h-10 rounded-full border border-[#ECEEF2] bg-[#F6F7F9] px-4 font-mono text-xs focus:border-[#111111] focus:bg-white focus:outline-none"
        />
        <select
          value={parentId}
          onChange={(e) => setParentId(e.target.value)}
          className="h-10 rounded-full border border-[#ECEEF2] bg-[#F6F7F9] px-4 text-xs"
        >
          <option value="">Top-Level Category</option>
          {categories.map((c) => (
            <option key={c.id} value={c.id}>
              Sub of: {c.name}
            </option>
          ))}
        </select>
        <input
          type="number"
          value={sortOrder}
          onChange={(e) => setSortOrder(e.target.value)}
          placeholder="Order"
          className="h-10 rounded-full border border-[#ECEEF2] bg-[#F6F7F9] px-4 font-mono text-xs"
        />
        <button
          type="submit"
          className="h-10 rounded-full bg-[#E11D2E] font-sans text-xs font-semibold text-white transition-colors hover:bg-[#C81626]"
        >
          + Add Category
        </button>
      </form>

      {/* Categories Table */}
      <div className="overflow-hidden rounded-2xl border border-[#ECEEF2] bg-white">
        <div className="overflow-x-auto">
        <table className="w-full text-left font-sans text-xs">
          <thead>
            <tr className="border-b border-[#ECEEF2] bg-[#F6F7F9] font-sans text-[11px] font-semibold text-[#6B7280]">
              <th className="px-4 py-3">Name</th>
              <th className="px-4 py-3">Parent</th>
              <th className="px-4 py-3">Products</th>
              <th className="px-4 py-3">Navbar</th>
              <th className="px-4 py-3">Homepage</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3 text-right">Delete</th>
            </tr>
          </thead>
          <tbody>
            {categories.map((c) => (
              <tr key={c.id} className="border-b border-neutral-100">
                <td className="px-4 py-3">
                  <p className="font-semibold text-[#0A0A0A]">{c.name}</p>
                  <p className="font-mono text-[10px] text-neutral-500">
                    /{c.slug}
                  </p>
                </td>
                <td className="px-4 py-3 text-neutral-600">
                  {c.parent?.name ?? "—"}
                </td>
                <td className="px-4 py-3 font-mono tabular-nums">
                  {c._count.products}
                </td>
                <td className="px-4 py-3">
                  <button
                    type="button"
                    onClick={() =>
                      patchCategory(c.id, { showInNavbar: !c.showInNavbar })
                    }
                    className={`rounded-full px-2.5 py-0.5 font-sans text-[10px] font-semibold ${
                      c.showInNavbar
                        ? "bg-[#111111] text-white"
                        : "bg-[#F6F7F9] text-[#6B7280]"
                    }`}
                  >
                    {c.showInNavbar ? "Shown" : "Hidden"}
                  </button>
                </td>
                <td className="px-4 py-3">
                  <button
                    type="button"
                    onClick={() =>
                      patchCategory(c.id, { showOnHomepage: !c.showOnHomepage })
                    }
                    className={`rounded-full px-2.5 py-0.5 font-sans text-[10px] font-semibold ${
                      c.showOnHomepage
                        ? "bg-[#111111] text-white"
                        : "bg-[#F6F7F9] text-[#6B7280]"
                    }`}
                  >
                    {c.showOnHomepage ? "Shown" : "Hidden"}
                  </button>
                </td>
                <td className="px-4 py-3">
                  <button
                    type="button"
                    onClick={() =>
                      patchCategory(c.id, { isActive: !c.isActive })
                    }
                    className={`rounded-full px-2.5 py-0.5 font-sans text-[10px] font-semibold ${
                      c.isActive
                        ? "bg-emerald-50 text-emerald-700"
                        : "bg-[#F6F7F9] text-[#6B7280]"
                    }`}
                  >
                    {c.isActive ? "Live" : "Hidden"}
                  </button>
                </td>
                <td className="px-4 py-3 text-right">
                  <button
                    type="button"
                    onClick={() => removeCategory(c.id)}
                    className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-[#FFF1F2] text-[#E11D2E] transition-colors hover:bg-[#E11D2E] hover:text-white"
                    aria-label={`Delete ${c.name}`}
                  >
                    <Trash2 className="h-3.5 w-3.5" strokeWidth={1.8} />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        </div>
      </div>
    </div>
  );
}
