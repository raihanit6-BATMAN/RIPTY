import { notFound } from "next/navigation";
import { prisma } from "@/src/lib/prisma";
import { ProductForm } from "@/src/components/admin/ProductForm";

export default async function AdminEditProductPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  const [product, categories, collections] = await Promise.all([
    prisma.product.findUnique({
      where: { id },
      include: { variants: true },
    }),
    prisma.category.findMany({
      select: { id: true, name: true },
      orderBy: { sortOrder: "asc" },
    }),
    prisma.collection.findMany({
      select: { id: true, name: true },
      orderBy: { sortOrder: "asc" },
    }),
  ]);

  if (!product) {
    notFound();
  }

  const images = Array.isArray(product.images)
    ? product.images.filter((x): x is string => typeof x === "string")
    : [];

  const colorImages: Record<string, string[]> = {};
  if (
    product.colorImages &&
    typeof product.colorImages === "object" &&
    !Array.isArray(product.colorImages)
  ) {
    for (const [k, val] of Object.entries(
      product.colorImages as Record<string, unknown>
    )) {
      if (Array.isArray(val)) {
        const clean = val.filter((x): x is string => typeof x === "string" && x.length > 0);
        if (clean.length > 0) colorImages[k] = clean;
      }
    }
  }

  return (
    <div className="mx-auto max-w-6xl">
      <ProductForm
        categories={categories}
        collections={collections}
        initial={{
          id: product.id,
          name: product.name,
          slug: product.slug,
          description: product.description ?? "",
          brand: product.brand ?? "DREEVV",
          gender: product.gender,
          categoryId: product.categoryId,
          collectionId: product.collectionId ?? "",
          batchCode: product.batchCode ?? "",
          costPrice: product.costPrice,
          regularPrice: product.regularPrice,
          salePrice: product.salePrice,
          images,
          colorImages,
          option1Name: product.option1Name ?? "Color",
          option2Name: product.option2Name ?? "Size",
          isNew: product.isNew,
          isFeatured: product.isFeatured,
          isActive: product.isActive,
          variants: product.variants.map((v) => ({
            id: v.id,
            option1Value: v.option1Value ?? "",
            option2Value: v.option2Value ?? "",
            colorHex: v.colorHex ?? "",
            variantImage: v.variantImage ?? "",
            sku: v.sku,
            barcode: v.barcode,
            costPrice: v.costPrice ? String(v.costPrice) : "",
            regularPrice: v.regularPrice ? String(v.regularPrice) : "",
            salePrice: v.salePrice ? String(v.salePrice) : "",
            stock: v.stock,
            lowStockThreshold: v.lowStockThreshold,
            batchCode: v.batchCode ?? "",
            isActive: v.isActive,
          })),
        }}
      />
    </div>
  );
}
