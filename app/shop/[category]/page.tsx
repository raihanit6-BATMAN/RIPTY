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
      description: "Women's heels, ankle boots, sculpted sneakers, side bags, and slides.",
    };
  }
  if (slug === "heels") {
    return {
      title: "Heels & Women's Footwear — DREEVV",
      description: "Satin slingbacks, stiletto pumps, heeled sandals, and pointed ankle boots.",
    };
  }
  if (slug === "slides") {
    return {
      title: "Slides & Clogs — DREEVV",
      description: "Sculpted comfort slides, clogs, and mules from Nike, Adidas, Crocs & LV.",
    };
  }
  if (slug === "boots") {
    return {
      title: "Boots — DREEVV",
      description: "Polished leather Chelsea boots, Western boots, and pointed-toe ankle boots.",
    };
  }
  if (slug === "bags") {
    return {
      title: "Bags & Carry — DREEVV",
      description: "Designer side bags, technical chest slings, gym bags, and travel duffles.",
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
    <div className="mx-auto w-full max-w-[1680px] px-3 py-10 sm:px-6 md:px-10">
      <div className="h-9 w-56 bg-[#ECEFF1]" />
      <div className="mt-6 grid grid-cols-2 gap-x-1.5 gap-y-5 md:grid-cols-3 md:gap-x-2 md:gap-y-6 lg:grid-cols-4 lg:gap-x-1.5 lg:gap-y-7 xl:gap-x-2">
        {[0, 1, 2, 3, 4, 5, 6, 7].map((idx) => (
          <div key={idx} className="aspect-[4/5] bg-[#F4F4F5]" />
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
    <div className="min-h-screen bg-[#F4F4F5] text-[#111111]">
      <Navbar />
      <main
        id="main-content"
        className="pt-[calc(2.75rem+env(safe-area-inset-top,0px))] sm:pt-[calc(3rem+env(safe-area-inset-top,0px))]"
      >
        <Suspense fallback={<ShopCategorySkeleton />}>
          <ShopCategoryContent params={params} />
        </Suspense>
      </main>
    </div>
  );
}
