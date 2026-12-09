import { prisma } from "@/src/lib/prisma";
import {
  AdminProductsTable,
  type AdminProductListItem,
} from "@/src/components/admin/AdminProductsTable";

export default async function AdminProductsPage() {
  let initialProducts: AdminProductListItem[] = [];

  try {
    const rows = await prisma.product.findMany({
      select: {
        id: true,
        name: true,
        slug: true,
        brand: true,
        gender: true,
        regularPrice: true,
        salePrice: true,
        isActive: true,
        images: true,
        category: { select: { name: true } },
        variants: { select: { stock: true, lowStockThreshold: true } },
      },
      orderBy: { createdAt: "desc" },
    });

    initialProducts = rows.map((p) => {
      const imgs = Array.isArray(p.images)
        ? p.images.filter((x): x is string => typeof x === "string")
        : [];
      const totalStock = p.variants.reduce((sum, v) => sum + v.stock, 0);
      const isLowStock = p.variants.some(
        (v) => v.stock <= v.lowStockThreshold
      );

      return {
        id: p.id,
        name: p.name,
        slug: p.slug,
        brand: p.brand,
        gender: p.gender,
        regularPrice: p.regularPrice,
        salePrice: p.salePrice,
        isActive: p.isActive,
        thumbnail: imgs[0] ?? null,
        categoryName: p.category.name,
        totalStock,
        variantCount: p.variants.length,
        isLowStock,
      };
    });
  } catch {
    // Database not connected during build/preview
  }

  return <AdminProductsTable initialProducts={initialProducts} />;
}
