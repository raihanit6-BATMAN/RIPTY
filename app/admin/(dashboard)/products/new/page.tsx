import { prisma } from "@/src/lib/prisma";
import { ProductForm, type AdminOption } from "@/src/components/admin/ProductForm";

export default async function AdminNewProductPage() {
  let categories: AdminOption[] = [];
  let collections: AdminOption[] = [];

  try {
    [categories, collections] = await Promise.all([
      prisma.category.findMany({
        select: { id: true, name: true },
        orderBy: { sortOrder: "asc" },
      }),
      prisma.collection.findMany({
        select: { id: true, name: true },
        orderBy: { sortOrder: "asc" },
      }),
    ]);
  } catch {
    // Database not connected during build/preview
  }

  return (
    <div className="mx-auto max-w-4xl space-y-5">
      <div>
        <p className="font-mono text-[10px] font-bold tracking-[0.18em] text-[#E11D2E] uppercase">
          CATALOG
        </p>
        <h1 className="mt-1 font-display text-4xl leading-none font-black uppercase">
          ADD PRODUCT
        </h1>
      </div>

      <ProductForm categories={categories} collections={collections} />
    </div>
  );
}
