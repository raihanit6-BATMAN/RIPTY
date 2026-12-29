import fs from "node:fs";
import path from "node:path";
import { Suspense } from "react";
import { HomePreloaderGate } from "@/src/components/layout/Preloader";
import { StorefrontShell } from "@/src/components/home/StorefrontShell";
import { ShopTheFitLookbook } from "@/src/components/home/ShopTheFitLookbook";
import { SectionTransition } from "@/src/components/home/MotionPrimitives";
import { NewArrivals } from "@/src/components/home/NewArrivals";
import { ShopByCategory } from "@/src/components/home/ShopByCategory";
import { BrandLogoMarquee } from "@/src/components/home/BrandLogoMarquee";
import { SplitVideoShowcase } from "@/src/components/home/SplitVideoShowcase";
import { CustomerReviews } from "@/src/components/home/CustomerReviews";
import {
  getLiveCatalogProducts,
  getLiveStorefrontSettings,
} from "@/src/lib/storefront";
import { getLiveTryTheLooks } from "@/src/lib/lookbook";

const SUPPORTED_LOGO_EXTENSIONS = new Set([
  ".webp",
  ".png",
  ".svg",
  ".jpg",
  ".jpeg",
  ".avif",
]);

function readLogoDirectory(relativeDir: string): string[] {
  const fullDir = path.join(process.cwd(), "public", relativeDir);
  if (!fs.existsSync(fullDir)) {
    return [];
  }

  try {
    return fs
      .readdirSync(fullDir, { withFileTypes: true })
      .filter((entry) => {
        if (!entry.isFile()) return false;
        const name = entry.name;
        if (name.startsWith(".") || name.toLowerCase() === "readme.txt") {
          return false;
        }
        const ext = path.extname(name).toLowerCase();
        return SUPPORTED_LOGO_EXTENSIONS.has(ext);
      })
      .sort((a, b) => a.name.localeCompare(b.name))
      .map(
        (entry) =>
          `/${relativeDir.replace(/\\/g, "/")}/${encodeURIComponent(entry.name)}`
      );
  } catch {
    return [];
  }
}

function getHomepageLogos(): string[] {
  // Primary folder: public/images/logos/ (also picks up existing public/images/logo/ files automatically)
  const fromLogos = readLogoDirectory("images/logos");
  const fromLogo = readLogoDirectory("images/logo");
  return [...fromLogos, ...fromLogo];
}

function resolvePreloaderCardSrcs(): string[] {
  const preloaderDir = path.join(process.cwd(), "public", "images", "preloader");
  const candidates: readonly (readonly string[])[] = [
    ["card-1.webp", "card-1.jpg"],
    ["card-2.webp", "card-2.jpg"],
    ["card-3.webp", "card-3.jpg"],
    ["card-4.webp", "card-4.jpg", "card4.jpg"],
    ["card-5.webp", "card-5.jpg"],
  ];

  return candidates.map((names) => {
    for (const fileName of names) {
      if (fs.existsSync(path.join(preloaderDir, fileName))) {
        return `/images/preloader/${fileName}`;
      }
    }
    return `/images/preloader/${names[0]}`;
  });
}

async function LiveHomeContent({ logos }: { logos: string[] }) {
  const [liveSettings, liveProducts, liveLooks] = await Promise.all([
    getLiveStorefrontSettings(),
    getLiveCatalogProducts(),
    getLiveTryTheLooks(),
  ]);

  return (
    <StorefrontShell liveSettings={liveSettings} liveProducts={liveProducts}>
      <SectionTransition>
        <ShopByCategory
          liveProducts={liveProducts}
          bentoImages={liveSettings.categoryBentoImages}
        />
      </SectionTransition>
      <NewArrivals liveProducts={liveProducts} />
      <ShopTheFitLookbook liveLooks={liveLooks} />
      <SplitVideoShowcase
        liveShowcase={{
          mediaType: liveSettings.showcaseMediaType,
          videoUrl: liveSettings.showcaseVideoUrl,
          altVideoUrl: liveSettings.showcaseAltVideoUrl,
          imageUrl: liveSettings.showcaseImageUrl,
          leftImage: liveSettings.showcaseLeftImage,
          rightImage: liveSettings.showcaseRightImage,
        }}
      />
      <SectionTransition>
        <CustomerReviews />
      </SectionTransition>
      <BrandLogoMarquee logos={logos} />
    </StorefrontShell>
  );
}

export default function HomePage() {
  const logos = getHomepageLogos();
  const preloaderCardSrcs = resolvePreloaderCardSrcs();

  return (
    <>
      <HomePreloaderGate cardSrcs={preloaderCardSrcs} />
      <Suspense
        fallback={
          <StorefrontShell>
            <SectionTransition>
              <ShopByCategory />
            </SectionTransition>
            <NewArrivals />
            <ShopTheFitLookbook />
            <SplitVideoShowcase />
            <SectionTransition>
              <CustomerReviews />
            </SectionTransition>
            <BrandLogoMarquee logos={logos} />
          </StorefrontShell>
        }
      >
        <LiveHomeContent logos={logos} />
      </Suspense>
    </>
  );
}
