import Link from "next/link";
import { ArrowRight, Package, Plus, ShoppingCart } from "lucide-react";
import { prisma } from "@/src/lib/prisma";
import { formatPrice } from "@/src/config/store";

export default async function AdminOverviewPage() {
  let totalProducts = 0;
  let activeVariants = 0;
  let totalStockUnits = 0;
  let inventoryCostValue = 0;
  const lowStockVariants: {
    id: string;
    sku: string;
    option1Value: string | null;
    option2Value: string | null;
    stock: number;
    lowStockThreshold: number;
    product: { id: string; name: string };
  }[] = [];
  let dbError: string | null = null;

  try {
    const [productCount, variants] = await Promise.all([
      prisma.product.count(),
      prisma.productVariant.findMany({
        where: { isActive: true },
        include: {
          product: { select: { id: true, name: true, costPrice: true } },
        },
        orderBy: { stock: "asc" },
      }),
    ]);

    totalProducts = productCount;
    activeVariants = variants.length;
    for (const v of variants) {
      const effectiveCost = v.costPrice ?? v.product.costPrice;
      totalStockUnits += v.stock;
      inventoryCostValue += v.stock * effectiveCost;
      if (v.stock <= v.lowStockThreshold) {
        lowStockVariants.push(v);
      }
    }
  } catch {
    dbError =
      "Database not connected yet. Configure DATABASE_URL in .env and run `npx prisma db push && npx tsx prisma/seed.ts`.";
  }

  const kpis = [
    { label: "Total Products", value: String(totalProducts) },
    { label: "Active Variants", value: String(activeVariants) },
    { label: "Total Stock Units", value: totalStockUnits.toLocaleString() },
    {
      label: "Low-Stock Alerts",
      value: String(lowStockVariants.length),
      alert: lowStockVariants.length > 0,
    },
    { label: "Inventory Cost Value", value: formatPrice(inventoryCostValue) },
  ];

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      {/* Quick Action Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <span className="inline-block rounded-full bg-[#FFF1F2] px-3 py-0.5 font-mono text-[10px] font-bold tracking-[0.14em] text-[#E11D2E] uppercase">
            DREEVV Operations
          </span>
          <h2 className="mt-1 font-sans text-xl font-bold text-[#111111]">
            Store Summary
          </h2>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Link
            href="/admin/pos"
            className="inline-flex h-9 items-center gap-1.5 rounded-full border border-[#ECEEF2] bg-white px-4 font-sans text-xs font-semibold text-[#111111] transition-colors hover:border-[#111111]"
          >
            <ShoppingCart className="h-3.5 w-3.5 text-[#E11D2E]" />
            <span>Open POS Counter</span>
          </Link>
          <Link
            href="/admin/products/new"
            className="inline-flex h-9 items-center gap-1.5 rounded-full bg-[#E11D2E] px-4 font-sans text-xs font-semibold text-white transition-colors hover:bg-[#C81626]"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>Add Product</span>
          </Link>
        </div>
      </div>

      {dbError && (
        <div className="rounded-2xl border border-[#E11D2E]/30 bg-[#FFF1F2] p-4 font-sans text-xs font-medium text-[#C81626]">
          {dbError}
        </div>
      )}

      {/* KPI Grid */}
      <div className="grid grid-cols-2 gap-3.5 sm:grid-cols-3 lg:grid-cols-5">
        {kpis.map((kpi) => (
          <div
            key={kpi.label}
            className="rounded-2xl border border-[#ECEEF2] bg-white p-4 transition-shadow hover:shadow-xs"
          >
            <p className="font-sans text-xs font-medium text-[#6B7280]">
              {kpi.label}
            </p>
            <p
              className={`mt-2 font-mono text-2xl font-bold tabular-nums ${
                kpi.alert ? "text-[#E11D2E]" : "text-[#111111]"
              }`}
            >
              {kpi.value}
            </p>
          </div>
        ))}
      </div>

      {/* Low-Stock Alerts Table */}
      <div className="overflow-hidden rounded-2xl border border-[#ECEEF2] bg-white">
        <div className="flex items-center justify-between border-b border-[#ECEEF2] px-5 py-4">
          <div className="flex items-center gap-2">
            <h3 className="font-sans text-sm font-bold text-[#111111]">
              Low-Stock Alerts
            </h3>
            <span
              className={`rounded-full px-2.5 py-0.5 font-mono text-[10px] font-bold ${
                lowStockVariants.length > 0
                  ? "bg-[#FFF1F2] text-[#E11D2E]"
                  : "bg-emerald-50 text-emerald-700"
              }`}
            >
              {lowStockVariants.length}
            </span>
          </div>
          <Link
            href="/admin/inventory"
            className="inline-flex items-center gap-1 font-sans text-xs font-semibold text-[#E11D2E] hover:text-[#C81626]"
          >
            <span>Manage Inventory</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        {lowStockVariants.length === 0 ? (
          <div className="flex items-center gap-3 p-6 text-sm text-[#6B7280]">
            <div className="flex h-9 w-9 items-center justify-center rounded-full bg-emerald-50 text-emerald-600">
              <Package className="h-4 w-4" />
            </div>
            <p>All active variants are safely above their low-stock threshold.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left font-sans text-xs">
              <thead>
                <tr className="border-b border-[#ECEEF2] bg-[#F6F7F9] font-sans text-[11px] font-semibold text-[#6B7280]">
                  <th className="px-5 py-3">Product</th>
                  <th className="px-5 py-3">SKU</th>
                  <th className="px-5 py-3">Variant</th>
                  <th className="px-5 py-3 text-right">Stock / Threshold</th>
                </tr>
              </thead>
              <tbody>
                {lowStockVariants.slice(0, 12).map((v) => (
                  <tr
                    key={v.id}
                    className="border-b border-[#ECEEF2]/70 transition-colors hover:bg-[#F6F7F9]/60"
                  >
                    <td className="px-5 py-3 font-semibold text-[#111111]">
                      <Link
                        href={`/admin/products/${v.product.id}`}
                        className="hover:text-[#E11D2E]"
                      >
                        {v.product.name}
                      </Link>
                    </td>
                    <td className="px-5 py-3 font-mono text-[11px] text-[#6B7280]">
                      {v.sku}
                    </td>
                    <td className="px-5 py-3">
                      <span className="rounded-full bg-[#F6F7F9] px-2.5 py-0.5 font-mono text-[10px] font-medium text-[#6B7280]">
                        {[v.option1Value, v.option2Value]
                          .filter(Boolean)
                          .join(" / ") || "Default"}
                      </span>
                    </td>
                    <td className="px-5 py-3 text-right">
                      <span className="rounded-full bg-[#FFF1F2] px-2.5 py-0.5 font-mono text-[11px] font-bold text-[#E11D2E] tabular-nums">
                        {v.stock} / {v.lowStockThreshold}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
