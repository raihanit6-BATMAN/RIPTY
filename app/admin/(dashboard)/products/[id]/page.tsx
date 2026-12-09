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

  return (
    <div className="mx-auto max-w-5xl space-y-5">
      <div>
        <p className="font-mono text-[10px] font-bold tracking-[0.18em] text-[#E11D2E] uppercase">
          CATALOG
        </p>
        <h1 className="mt-1 font-display text-4xl leading-none font-black uppercase">
          EDIT PRODUCT
        </h1>
      </div>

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
