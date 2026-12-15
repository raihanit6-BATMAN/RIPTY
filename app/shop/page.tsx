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
        className="pt-[calc(4.5rem+env(safe-area-inset-top,0px))]"
      >
        <Suspense fallback={<ShopCatalogView category={null} />}>
          <LiveShopAllContent />
        </Suspense>
      </main>
    </div>
  );
}
