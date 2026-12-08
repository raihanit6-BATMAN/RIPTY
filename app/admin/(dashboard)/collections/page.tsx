"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import { Trash2 } from "lucide-react";

interface CollectionRow {
  id: string;
  name: string;
  slug: string;
  season: string;
  status: "ACTIVE" | "SCHEDULED" | "ARCHIVED";
  startsAt: string | null;
  endsAt: string | null;
  _count: { products: number };
}

function slugify(str: string) {
  return str
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

export default function AdminCollectionsPage() {
  const [collections, setCollections] = useState<CollectionRow[]>([]);
  const [name, setName] = useState("");
  const [slug, setSlug] = useState("");
  const [season, setSeason] = useState("WINTER");
  const [status, setStatus] = useState<"ACTIVE" | "SCHEDULED" | "ARCHIVED">(
    "ACTIVE"
  );
  const [startsAt, setStartsAt] = useState("");
  const [endsAt, setEndsAt] = useState("");
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    const res = await fetch("/api/admin/collections");
    if (res.ok) {
      const data = await res.json();
      setCollections(data.collections ?? []);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const handleCreate = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    const res = await fetch("/api/admin/collections", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name,
        slug: slug || slugify(name),
        season,
        status,
        startsAt: startsAt || null,
        endsAt: endsAt || null,
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      setError(data.error || "Failed to create collection");
      return;
    }
    setName("");
    setSlug("");
    setStartsAt("");
    setEndsAt("");
    void load();
  };

  const updateStatus = async (
    id: string,
    nextStatus: "ACTIVE" | "SCHEDULED" | "ARCHIVED"
  ) => {
    await fetch(`/api/admin/collections/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: nextStatus }),
    });
    void load();
  };

  const removeCollection = async (id: string) => {
    await fetch(`/api/admin/collections/${id}`, { method: "DELETE" });
    void load();
  };

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <div>
        <p className="font-mono text-[10px] font-bold tracking-[0.18em] text-[#E11D2E] uppercase">
          SEASONAL DROPS
        </p>
        <h1 className="mt-1 font-display text-4xl leading-none font-black uppercase">
          COLLECTIONS
        </h1>
      </div>

      {error && (
        <div className="border border-[#E11D2E]/40 bg-[#FFF5F6] p-3 text-xs text-[#C8102E]">
          {error}
        </div>
      )}

      <form
        onSubmit={handleCreate}
        className="grid grid-cols-1 gap-3 border border-neutral-200 bg-white p-4 sm:grid-cols-3 lg:grid-cols-6"
      >
        <input
          type="text"
          required
          placeholder="Name (e.g. Winter Drop)"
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
          value={season}
          onChange={(e) => setSeason(e.target.value)}
          className="h-10 border border-neutral-300 bg-white px-3 font-mono text-xs uppercase"
        >
          <option value="WINTER">Winter</option>
          <option value="SUMMER">Summer</option>
          <option value="ALL">All Season</option>
        </select>
        <select
          value={status}
          onChange={(e) =>
            setStatus(e.target.value as "ACTIVE" | "SCHEDULED" | "ARCHIVED")
          }
          className="h-10 border border-neutral-300 bg-white px-3 font-mono text-xs uppercase"
        >
          <option value="ACTIVE">Active</option>
          <option value="SCHEDULED">Scheduled</option>
          <option value="ARCHIVED">Archived</option>
        </select>
        <input
          type="date"
          value={startsAt}
          onChange={(e) => setStartsAt(e.target.value)}
          className="h-10 border border-neutral-300 px-3 font-mono text-xs"
          aria-label="Start date"
        />
        <button
          type="submit"
          className="h-10 bg-[#0A0A0A] font-mono text-xs font-bold tracking-[0.12em] text-white uppercase hover:bg-[#E11D2E]"
        >
          + Add Drop
        </button>
      </form>

      <div className="overflow-x-auto border border-neutral-200 bg-white">
        <table className="w-full text-left font-sans text-xs">
          <thead>
            <tr className="border-b border-neutral-200 bg-neutral-50 font-mono text-[10px] tracking-[0.12em] text-neutral-500 uppercase">
              <th className="px-4 py-3">Collection</th>
              <th className="px-4 py-3">Season</th>
              <th className="px-4 py-3">Products</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3 text-right">Delete</th>
            </tr>
          </thead>
          <tbody>
            {collections.map((c) => (
              <tr key={c.id} className="border-b border-neutral-100">
                <td className="px-4 py-3">
                  <p className="font-semibold text-[#0A0A0A]">{c.name}</p>
                  <p className="font-mono text-[10px] text-neutral-500">
                    /{c.slug}
                  </p>
                </td>
                <td className="px-4 py-3 font-mono text-[10px] uppercase">
                  {c.season}
                </td>
                <td className="px-4 py-3 font-mono tabular-nums">
                  {c._count.products}
                </td>
                <td className="px-4 py-3">
                  <select
                    value={c.status}
                    onChange={(e) =>
                      updateStatus(
                        c.id,
                        e.target.value as "ACTIVE" | "SCHEDULED" | "ARCHIVED"
                      )
                    }
                    className="h-8 border border-neutral-300 bg-white px-2 font-mono text-[10px] font-bold uppercase"
                  >
                    <option value="ACTIVE">Active</option>
                    <option value="SCHEDULED">Scheduled</option>
                    <option value="ARCHIVED">Archived</option>
                  </select>
                </td>
                <td className="px-4 py-3 text-right">
                  <button
                    type="button"
                    onClick={() => removeCollection(c.id)}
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
