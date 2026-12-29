import { Suspense } from "react";
import type { Metadata } from "next";
import { Navbar } from "@/src/components/layout/Navbar";
import { ShopCatalogView } from "@/src/components/catalog/ShopCatalogView";
import { getLiveCatalogProducts } from "@/src/lib/storefront";

export const metadata: Metadata = {
  title: "Shop All — DREEVV",
  description:
    "Browse the full DREEVV lineup across master-grade sneakers, heavyweight garments, football club jerseys, structured caps, and everyday accessories.",
};

function ShopAllSkeleton() {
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

async function LiveShopAllContent() {
  const liveProducts = await getLiveCatalogProducts();
  return <ShopCatalogView category={null} initialProducts={liveProducts} />;
}

export default function ShopAllPage() {
  return (
    <div className="min-h-screen bg-[#F4F4F5] text-[#111111]">
      <Navbar />
      <main
        id="main-content"
        className="pt-[calc(2.75rem+env(safe-area-inset-top,0px))] sm:pt-[calc(3rem+env(safe-area-inset-top,0px))]"
      >
        <Suspense fallback={<ShopAllSkeleton />}>
          <LiveShopAllContent />
        </Suspense>
      </main>
    </div>
  );
}
