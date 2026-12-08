import type { Metadata } from "next";
import { Navbar } from "@/src/components/layout/Navbar";
import { ShopCatalogView } from "@/src/components/catalog/ShopCatalogView";

export const metadata: Metadata = {
  title: "Shop All — DREEVV",
  description:
    "Browse the full DREEVV lineup across master-grade sneakers, heavyweight garments, football club jerseys, structured caps, and everyday accessories.",
};

export default function ShopAllPage() {
  return (
    <div className="min-h-screen bg-[#FFFFFF] text-[#111111]">
      <Navbar />
      <main
        id="main-content"
        className="pt-[calc(4.5rem+env(safe-area-inset-top,0px))]"
      >
        <ShopCatalogView category={null} />
      </main>
    </div>
  );
}
