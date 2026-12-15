import { Suspense } from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Navbar } from "@/src/components/layout/Navbar";
import { ProductDetail } from "@/src/components/catalog/ProductDetail";
import { getAllCatalogSlugs } from "@/src/lib/catalog";
import {
  getLiveCatalogProducts,
  getLiveProductBySlug,
  getLiveRelatedProducts,
} from "@/src/lib/storefront";

export async function generateStaticParams() {
  return getAllCatalogSlugs().map((slug) => ({
    slug,
  }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const product = await getLiveProductBySlug(slug);

  if (!product) {
    return {
      title: "Product Not Found — DREEVV",
    };
  }

  return {
    title: `${product.name} — DREEVV`,
    description: product.shortDescription,
  };
}

function ProductDetailSkeleton() {
  return (
    <div className="mx-auto w-full max-w-[1680px] px-4 py-10 md:px-8">
      <div className="grid grid-cols-1 gap-10 lg:grid-cols-12 lg:gap-14">
        <div className="aspect-[4/4.5] rounded-xl bg-[#F4F4F4] lg:col-span-7" />
        <div className="space-y-4 lg:col-span-5">
          <div className="h-6 w-28 bg-[#F4F4F4]" />
          <div className="h-10 w-3/4 bg-[#F4F4F4]" />
          <div className="h-8 w-40 bg-[#F4F4F4]" />
          <div className="h-24 w-full bg-[#F4F4F4]" />
        </div>
      </div>
    </div>
  );
}

async function ProductDetailContent({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ color?: string }>;
}) {
  const [{ slug }, { color }] = await Promise.all([params, searchParams]);
  const [product, allProducts] = await Promise.all([
    getLiveProductBySlug(slug),
    getLiveCatalogProducts(),
  ]);

  if (!product) {
    notFound();
  }

  const relatedProducts = getLiveRelatedProducts(allProducts, product, 4);

  return (
    <ProductDetail
      product={product}
      relatedProducts={relatedProducts}
      initialColorName={color}
    />
  );
}

export default function ProductDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ color?: string }>;
}) {
  return (
    <div className="min-h-screen bg-[#F4F4F5] text-[#111111]">
      {/* Fixed top-0 Frosted Glassy Navbar (no Announcement Marquee on /product/[slug]) */}
      <Navbar />

      {/* Clean top-0 navbar clearance (h-18 = 72px) with zero extra dead space */}
      <main
        id="main-content"
        className="pt-[calc(4.5rem+env(safe-area-inset-top,0px))]"
      >
        <Suspense fallback={<ProductDetailSkeleton />}>
          <ProductDetailContent params={params} searchParams={searchParams} />
        </Suspense>
      </main>
    </div>
  );
}
