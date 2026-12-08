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
    void load();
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
        <p className="font-mono text-[10px] font-bold tracking-[0.18em] text-[#E11D2E] uppercase">
          TAXONOMY
        </p>
        <h1 className="mt-1 font-display text-4xl leading-none font-black uppercase">
          CATEGORIES
        </h1>
      </div>

      {error && (
        <div className="border border-[#E11D2E]/40 bg-[#FFF5F6] p-3 text-xs text-[#C8102E]">
          {error}
        </div>
      )}

      {/* Create Form */}
      <form
        onSubmit={handleCreate}
        className="grid grid-cols-1 gap-3 border border-neutral-200 bg-white p-4 sm:grid-cols-5"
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
          className="h-10 border border-neutral-300 px-3 text-xs"
        />
        <input
          type="text"
          required
          placeholder="slug"
          value={slug}
          onChange={(e) => setSlug(slugify(e.target.value))}
          className="h-10 border border-neutral-300 px-3 font-mono text-xs"
        />
        <select
          value={parentId}
          onChange={(e) => setParentId(e.target.value)}
          className="h-10 border border-neutral-300 bg-white px-3 text-xs"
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
          className="h-10 border border-neutral-300 px-3 font-mono text-xs"
        />
        <button
          type="submit"
          className="h-10 bg-[#0A0A0A] font-mono text-xs font-bold tracking-[0.12em] text-white uppercase hover:bg-[#E11D2E]"
        >
          + Add Category
        </button>
      </form>

      {/* Categories Table */}
      <div className="overflow-x-auto border border-neutral-200 bg-white">
        <table className="w-full text-left font-sans text-xs">
          <thead>
            <tr className="border-b border-neutral-200 bg-neutral-50 font-mono text-[10px] tracking-[0.12em] text-neutral-500 uppercase">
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
                    className={`px-2 py-0.5 font-mono text-[10px] font-bold uppercase ${
                      c.showInNavbar
                        ? "bg-[#0A0A0A] text-white"
                        : "bg-neutral-200 text-neutral-600"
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
                    className={`px-2 py-0.5 font-mono text-[10px] font-bold uppercase ${
                      c.showOnHomepage
                        ? "bg-[#0A0A0A] text-white"
                        : "bg-neutral-200 text-neutral-600"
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
                    className={`px-2 py-0.5 font-mono text-[10px] font-bold uppercase ${
                      c.isActive
                        ? "bg-emerald-600 text-white"
                        : "bg-neutral-200 text-neutral-600"
                    }`}
                  >
                    {c.isActive ? "Active" : "Hidden"}
                  </button>
                </td>
                <td className="px-4 py-3 text-right">
                  <button
                    type="button"
                    onClick={() => removeCategory(c.id)}
                    className="inline-flex h-8 w-8 items-center justify-center border border-neutral-200 text-neutral-500 hover:border-[#E11D2E] hover:text-[#E11D2E]"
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
  );
}
