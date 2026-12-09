import { Suspense } from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Navbar } from "@/src/components/layout/Navbar";
import { ShopCatalogView } from "@/src/components/catalog/ShopCatalogView";
import { STORE_CONFIG, getCategoryBySlug } from "@/src/config/store";
import { getLiveCatalogProducts } from "@/src/lib/storefront";

export async function generateStaticParams() {
  return [
    ...STORE_CONFIG.categories.map((cat) => ({
      category: cat.slug,
    })),
    { category: "clothing" },
    { category: "new-collection" },
    { category: "sale" },
    { category: "men" },
    { category: "women" },
    { category: "unisex" },
  ];
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ category: string }>;
}): Promise<Metadata> {
  const { category } = await params;
  const slug = category.toLowerCase();

  if (slug === "clothing") {
    return {
      title: "Clothing — DREEVV",
      description:
        "Explore DREEVV heavyweight garments, football jerseys, caps, and everyday accessories.",
    };
  }
  if (slug === "new-collection") {
    return {
      title: "New Collection — DREEVV",
      description: "Latest Drop 01 arrivals from the DREEVV studio vault.",
    };
  }
  if (slug === "sale") {
    return {
      title: "Sale — DREEVV",
      description: "Limited-time studio archive markdowns across sneakers and apparel.",
    };
  }
  if (slug === "men") {
    return {
      title: "Men — DREEVV",
      description: "Men's & unisex streetwear, jerseys, headwear, and master-grade sneakers.",
    };
  }
  if (slug === "women") {
    return {
      title: "Women — DREEVV",
      description: "Women's & unisex streetwear, sculpted runners, bags, and accessories.",
    };
  }
  if (slug === "unisex") {
    return {
      title: "Unisex — DREEVV",
      description: "Core unisex DREEVV streetwear staples built for everyday rotation.",
    };
  }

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
  const [{ category }, liveProducts] = await Promise.all([
    params,
    getLiveCatalogProducts(),
  ]);
  const slug = category.toLowerCase();

  if (slug === "clothing") {
    return (
      <ShopCatalogView
        category={null}
        initialCategoryFilter="clothing"
        initialProducts={liveProducts}
      />
    );
  }
  if (slug === "new-collection") {
    return (
      <ShopCatalogView
        category={null}
        initialCollection="new"
        initialProducts={liveProducts}
      />
    );
  }
  if (slug === "sale") {
    return (
      <ShopCatalogView
        category={null}
        initialCollection="sale"
        initialProducts={liveProducts}
      />
    );
  }
  if (slug === "men") {
    return (
      <ShopCatalogView
        category={null}
        initialGender="men"
        initialProducts={liveProducts}
      />
    );
  }
  if (slug === "women") {
    return (
      <ShopCatalogView
        category={null}
        initialGender="women"
        initialProducts={liveProducts}
      />
    );
  }
  if (slug === "unisex") {
    return (
      <ShopCatalogView
        category={null}
        initialGender="unisex"
        initialProducts={liveProducts}
      />
    );
  }

  const matched = getCategoryBySlug(category);

  if (!matched) {
    notFound();
  }

  return (
    <ShopCatalogView category={matched.id} initialProducts={liveProducts} />
  );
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
