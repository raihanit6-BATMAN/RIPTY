import { Suspense } from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Navbar } from "@/src/components/layout/Navbar";
import { ShopCatalogView } from "@/src/components/catalog/ShopCatalogView";
import { STORE_CONFIG, getCategoryBySlug } from "@/src/config/store";

export async function generateStaticParams() {
  return STORE_CONFIG.categories.map((cat) => ({
    category: cat.slug,
  }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ category: string }>;
}): Promise<Metadata> {
  const { category } = await params;
  const matched = getCategoryBySlug(category);

  if (!matched) {
    return {
      title: "Category Not Found — DREEVV",
    };
  }

  return {
    title: `${matched.label} — DREEVV`,
    description: `Explore curated DREEVV ${matched.label.toLowerCase()} with 3-point quality inspection and express nationwide delivery.`,
  };
}

function ShopCategorySkeleton() {
  return (
    <div className="mx-auto w-full max-w-[1680px] px-4 py-12 md:px-8">
      <div className="h-10 w-56 bg-[#F4F4F4]" />
      <div className="mt-8 grid grid-cols-1 gap-x-3 gap-y-8 sm:grid-cols-2 lg:grid-cols-4">
        {[0, 1, 2, 3].map((idx) => (
          <div key={idx} className="aspect-[4/5] bg-[#F4F4F4]" />
        ))}
      </div>
    </div>
  );
}

async function ShopCategoryContent({
  params,
}: {
  params: Promise<{ category: string }>;
}) {
  const { category } = await params;
  const matched = getCategoryBySlug(category);

  if (!matched) {
    notFound();
  }

  return <ShopCatalogView category={matched.id} />;
}

export default function ShopCategoryPage({
  params,
}: {
  params: Promise<{ category: string }>;
}) {
  return (
    <div className="min-h-screen bg-[#FFFFFF] text-[#111111]">
      <Navbar />
      <main
        id="main-content"
        className="pt-[calc(4.5rem+env(safe-area-inset-top,0px))]"
      >
        <Suspense fallback={<ShopCategorySkeleton />}>
          <ShopCategoryContent params={params} />
        </Suspense>
      </main>
    </div>
  );
}
