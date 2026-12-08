import Link from "next/link";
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
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="font-mono text-[10px] font-bold tracking-[0.18em] text-[#E11D2E] uppercase">
            DREEVV OPERATIONS
          </p>
          <h1 className="mt-1 font-display text-4xl leading-none font-black uppercase">
            OVERVIEW
          </h1>
        </div>
        <Link
          href="/admin/products/new"
          className="bg-[#0A0A0A] px-4 py-2.5 font-mono text-xs font-bold tracking-[0.12em] text-white uppercase transition-colors hover:bg-[#E11D2E]"
        >
          + Add Product
        </Link>
      </div>

      {dbError && (
        <div className="border border-[#E11D2E]/30 bg-[#FFF5F6] p-4 font-sans text-xs text-[#C8102E]">
          {dbError}
        </div>
      )}

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
        {kpis.map((kpi) => (
          <div
            key={kpi.label}
            className="border border-neutral-200 bg-white p-4"
          >
            <p className="font-mono text-[10px] font-bold tracking-[0.12em] text-neutral-500 uppercase">
              {kpi.label}
            </p>
            <p
              className={`mt-2 font-mono text-2xl font-bold tabular-nums ${
                kpi.alert ? "text-[#E11D2E]" : "text-[#0A0A0A]"
              }`}
            >
              {kpi.value}
            </p>
          </div>
        ))}
      </div>

      <div className="border border-neutral-200 bg-white">
        <div className="flex items-center justify-between border-b border-neutral-200 px-5 py-3.5">
          <h2 className="font-mono text-xs font-bold tracking-[0.14em] uppercase">
            Low-Stock Alerts ({lowStockVariants.length})
          </h2>
          <Link
            href="/admin/inventory"
            className="font-mono text-[11px] font-bold text-[#E11D2E] uppercase hover:underline"
          >
            Manage Inventory →
          </Link>
        </div>

        {lowStockVariants.length === 0 ? (
          <p className="p-5 font-sans text-sm text-neutral-500">
            All variants are above their low-stock threshold.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left font-sans text-xs">
              <thead>
                <tr className="border-b border-neutral-200 bg-neutral-50 font-mono text-[10px] tracking-[0.12em] text-neutral-500 uppercase">
                  <th className="px-4 py-2.5">Product</th>
                  <th className="px-4 py-2.5">SKU</th>
                  <th className="px-4 py-2.5">Variant</th>
                  <th className="px-4 py-2.5">Stock</th>
                </tr>
              </thead>
              <tbody>
                {lowStockVariants.slice(0, 12).map((v) => (
                  <tr key={v.id} className="border-b border-neutral-100">
                    <td className="px-4 py-2.5 font-semibold text-[#0A0A0A]">
                      {v.product.name}
                    </td>
                    <td className="px-4 py-2.5 font-mono text-neutral-600">
                      {v.sku}
                    </td>
                    <td className="px-4 py-2.5 text-neutral-600">
                      {[v.option1Value, v.option2Value]
                        .filter(Boolean)
                        .join(" / ") || "Default"}
                    </td>
                    <td className="px-4 py-2.5 font-mono font-bold text-[#E11D2E] tabular-nums">
                      {v.stock} / {v.lowStockThreshold}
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
