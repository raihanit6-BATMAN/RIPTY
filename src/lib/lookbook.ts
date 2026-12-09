import { prisma } from "@/src/lib/prisma";
import { LOOKS_DATA } from "@/src/data/looksData";
import { PRODUCTS } from "@/src/data/products";

export interface LiveLookSizeStock {
  size: string;
  stock: number;
}

export interface LiveLookPiece {
  hotspotId: string;
  pinNumber: number;
  xPercent: number;
  yPercent: number;
  productId: string;
  slug: string;
  name: string;
  brand: string;
  category: string;
  isNew: boolean;
  price: number;
  originalPrice: number | null;
  image: string;
  colorName: string;
  sizes: LiveLookSizeStock[];
  totalStock: number;
  inStock: boolean;
}

export interface LiveLook {
  id: string;
  title: string;
  subtitle: string | null;
  modelImage: string;
  sortOrder: number;
  bundleDiscountPercent: number;
  isActive: boolean;
  pieces: LiveLookPiece[];
}

const STARTER_LOOK_TEMPLATES = [
  {
    title: "The City Edit",
    subtitle: "Heavyweight Street Layering",
    modelImage: "/images/looks/look-1.png",
    bundleDiscountPercent: 10,
    pins: [
      { xPercent: 50, yPercent: 12, slugHint: "cap" },
      { xPercent: 50, yPercent: 35, slugHint: "hoodie" },
      { xPercent: 56, yPercent: 48, slugHint: "bag" },
      { xPercent: 50, yPercent: 64, slugHint: "track-pants" },
      { xPercent: 49, yPercent: 89, slugHint: "spezial" },
    ],
  },
  {
    title: "Matchday Rotation",
    subtitle: "Terrace Jersey & Suede",
    modelImage: "/images/looks/look-2.png",
    bundleDiscountPercent: 10,
    pins: [
      { xPercent: 50, yPercent: 13, slugHint: "cap" },
      { xPercent: 50, yPercent: 34, slugHint: "jersey" },
      { xPercent: 55, yPercent: 48, slugHint: "bag" },
      { xPercent: 50, yPercent: 64, slugHint: "pants" },
      { xPercent: 49, yPercent: 89, slugHint: "samba" },
    ],
  },
  {
    title: "Night Drift",
    subtitle: "Matte Nylon & Utility",
    modelImage: "/images/looks/look-3.png",
    bundleDiscountPercent: 10,
    pins: [
      { xPercent: 50, yPercent: 13, slugHint: "cap" },
      { xPercent: 50, yPercent: 35, slugHint: "jacket" },
      { xPercent: 50, yPercent: 53, slugHint: "belt" },
      { xPercent: 50, yPercent: 65, slugHint: "pants" },
      { xPercent: 49, yPercent: 89, slugHint: "dunk" },
    ],
  },
  {
    title: "Studio Day",
    subtitle: "Clean Everyday Essentials",
    modelImage: "/images/looks/look-4.png",
    bundleDiscountPercent: 10,
    pins: [
      { xPercent: 50, yPercent: 13, slugHint: "cap" },
      { xPercent: 50, yPercent: 35, slugHint: "tee" },
      { xPercent: 56, yPercent: 48, slugHint: "bag" },
      { xPercent: 50, yPercent: 63, slugHint: "pants" },
      { xPercent: 49, yPercent: 89, slugHint: "sneaker" },
    ],
  },
  {
    title: "Concrete Utility",
    subtitle: "All-Weather Monochrome",
    modelImage: "/images/looks/look-5.png",
    bundleDiscountPercent: 15,
    pins: [
      { xPercent: 50, yPercent: 13, slugHint: "cap" },
      { xPercent: 50, yPercent: 36, slugHint: "hoodie" },
      { xPercent: 50, yPercent: 52, slugHint: "belt" },
      { xPercent: 50, yPercent: 64, slugHint: "pants" },
      { xPercent: 49, yPercent: 89, slugHint: "adidas" },
    ],
  },
  {
    title: "Weekend Minimal",
    subtitle: "Effortless Off-Duty Fit",
    modelImage: "/images/looks/look-3.png",
    bundleDiscountPercent: 10,
    pins: [
      { xPercent: 50, yPercent: 13, slugHint: "cap" },
      { xPercent: 50, yPercent: 35, slugHint: "tee" },
      { xPercent: 55, yPercent: 48, slugHint: "bag" },
      { xPercent: 50, yPercent: 64, slugHint: "pants" },
      { xPercent: 49, yPercent: 89, slugHint: "nike" },
    ],
  },
] as const;

function firstImageFromJson(images: unknown): string {
  if (!Array.isArray(images)) return "";
  const found = images.find((x): x is string => typeof x === "string" && x.length > 0);
  return found ?? "";
}

/**
 * Idempotently seeds up to 6 starter looks ONLY when the Look table is completely empty,
 * linking every hotspot to real existing active products in PostgreSQL.
 */
export async function ensureStarterLooksIfEmpty(): Promise<void> {
  try {
    const existingCount = await prisma.look.count();
    if (existingCount > 0) return;

    const dbProducts = await prisma.product.findMany({
      where: { isActive: true },
      select: { id: true, slug: true, name: true },
      orderBy: { createdAt: "desc" },
    });
    if (dbProducts.length === 0) return;

    const pickProductId = (hint: string, fallbackIndex: number): string => {
      const lower = hint.toLowerCase();
      const matched = dbProducts.find(
        (p) =>
          p.slug.toLowerCase().includes(lower) ||
          p.name.toLowerCase().includes(lower)
      );
      if (matched) return matched.id;
      return dbProducts[fallbackIndex % dbProducts.length].id;
    };

    await prisma.$transaction(
      async (tx) => {
        // Re-check inside transaction to avoid concurrent double-seed
        const count = await tx.look.count();
        if (count > 0) return;

        for (let i = 0; i < STARTER_LOOK_TEMPLATES.length; i++) {
          const tpl = STARTER_LOOK_TEMPLATES[i];
          const usedIds = new Set<string>();
          const hotspots: {
            pinNumber: number;
            xPercent: number;
            yPercent: number;
            productId: string;
          }[] = [];

          tpl.pins.forEach((pin, pinIdx) => {
            let pid = pickProductId(pin.slugHint, i * 3 + pinIdx);
            if (usedIds.has(pid)) {
              const alt = dbProducts.find((p) => !usedIds.has(p.id));
              if (alt) pid = alt.id;
            }
            usedIds.add(pid);
            hotspots.push({
              pinNumber: pinIdx + 1,
              xPercent: pin.xPercent,
              yPercent: pin.yPercent,
              productId: pid,
            });
          });

          await tx.look.create({
            data: {
              title: tpl.title,
              subtitle: tpl.subtitle,
              modelImage: tpl.modelImage,
              sortOrder: i,
              bundleDiscountPercent: tpl.bundleDiscountPercent,
              isActive: true,
              hotspots: { create: hotspots },
            },
          });
        }
      },
      { maxWait: 10000, timeout: 25000 }
    );
  } catch {
    // Non-fatal during static build or when DB is offline
  }
}

/**
 * Static 6-look fallback when DB is unreachable during build/preview.
 */
export function getFallbackTryTheLooks(): LiveLook[] {
  const baseFive: LiveLook[] = LOOKS_DATA.map((l, idx) => ({
    id: l.id,
    title: l.title.replace(/^Look\s+\d+\s*[—-]\s*/i, "") || l.title,
    subtitle: null,
    modelImage: l.avatarSrc,
    sortOrder: idx,
    bundleDiscountPercent: l.bundleDiscountPercent,
    isActive: true,
    pieces: l.items.map((item, pinIdx) => {
      const prod =
        PRODUCTS.find((p) => p.slug === item.productSlug) ??
        PRODUCTS[(idx * 3 + pinIdx) % PRODUCTS.length];
      return {
        hotspotId: item.id,
        pinNumber: pinIdx + 1,
        xPercent: item.hotspot_x,
        yPercent: item.hotspot_y,
        productId: prod.id,
        slug: prod.slug,
        name: prod.name,
        brand: prod.subCategory || "DREEVV",
        category: prod.category,
        isNew: Boolean(prod.badge),
        price: prod.price,
        originalPrice: prod.originalPrice ?? null,
        image: prod.colors[0]?.images[0] ?? "",
        colorName: prod.colors[0]?.name ?? "Default",
        sizes: prod.sizes.map((s) => ({ size: s, stock: 5 })),
        totalStock: prod.sizes.length * 5,
        inStock: true,
      };
    }),
  }));

  // Ensure 6 starter looks in fallback
  if (baseFive.length < 6) {
    const sixthProducts = [PRODUCTS[1], PRODUCTS[4], PRODUCTS[0]].filter(Boolean);
    baseFive.push({
      id: "look-6",
      title: "Weekend Minimal",
      subtitle: "Effortless Off-Duty Fit",
      modelImage: "/images/looks/look-3.png",
      sortOrder: 5,
      bundleDiscountPercent: 10,
      isActive: true,
      pieces: sixthProducts.map((prod, pinIdx) => ({
        hotspotId: `look-6-pin-${pinIdx + 1}`,
        pinNumber: pinIdx + 1,
        xPercent: 50,
        yPercent: pinIdx === 0 ? 35 : pinIdx === 1 ? 64 : 89,
        productId: prod.id,
        slug: prod.slug,
        name: prod.name,
        brand: prod.subCategory || "DREEVV",
        category: prod.category,
        isNew: Boolean(prod.badge),
        price: prod.price,
        originalPrice: prod.originalPrice ?? null,
        image: prod.colors[0]?.images[0] ?? "",
        colorName: prod.colors[0]?.name ?? "Default",
        sizes: prod.sizes.map((s) => ({ size: s, stock: 5 })),
        totalStock: prod.sizes.length * 5,
        inStock: true,
      })),
    });
  }

  return baseFive.slice(0, 6);
}

/**
 * Queries up to 6 active homepage looks with live joined Product + ProductVariant data.
 * Price, photos, and per-size stock are ALWAYS live from PostgreSQL.
 */
export async function getLiveTryTheLooks(): Promise<LiveLook[]> {
  try {
    await ensureStarterLooksIfEmpty();

    const looks = await prisma.look.findMany({
      where: { isActive: true },
      include: {
        hotspots: {
          orderBy: { pinNumber: "asc" },
          include: {
            product: {
              select: {
                id: true,
                slug: true,
                name: true,
                brand: true,
                regularPrice: true,
                salePrice: true,
                images: true,
                isNew: true,
                isActive: true,
                category: { select: { name: true } },
                variants: {
                  where: { isActive: true },
                  select: {
                    option1Value: true,
                    option2Value: true,
                    variantImage: true,
                    stock: true,
                  },
                  orderBy: { sku: "asc" },
                },
              },
            },
          },
        },
      },
      orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }],
      take: 6,
    });

    if (looks.length === 0) {
      return getFallbackTryTheLooks();
    }

    return looks.map((look) => {
      const pieces: LiveLookPiece[] = look.hotspots
        .filter((h) => Boolean(h.product && h.product.isActive))
        .map((h) => {
          const p = h.product;
          const sizeMap = new Map<string, number>();
          let totalStock = 0;
          let firstColor = "Default";
          let variantImg = "";

          for (const v of p.variants) {
            const sz = v.option2Value?.trim() || "One Size";
            sizeMap.set(sz, (sizeMap.get(sz) ?? 0) + v.stock);
            totalStock += v.stock;
            if (firstColor === "Default" && v.option1Value?.trim()) {
              firstColor = v.option1Value.trim();
            }
            if (!variantImg && v.variantImage) {
              variantImg = v.variantImage;
            }
          }

          const sizes: LiveLookSizeStock[] =
            sizeMap.size > 0
              ? Array.from(sizeMap.entries()).map(([size, stock]) => ({
                  size,
                  stock,
                }))
              : [{ size: "One Size", stock: 0 }];

          const hasSale = p.salePrice !== null && p.salePrice < p.regularPrice;
          const livePrice = hasSale ? p.salePrice! : p.regularPrice;
          const originalPrice = hasSale ? p.regularPrice : null;
          const liveImg = firstImageFromJson(p.images) || variantImg;

          return {
            hotspotId: h.id,
            pinNumber: h.pinNumber,
            xPercent: h.xPercent,
            yPercent: h.yPercent,
            productId: p.id,
            slug: p.slug,
            name: p.name,
            brand: p.brand || "DREEVV",
            category: p.category.name,
            isNew: p.isNew,
            price: livePrice,
            originalPrice,
            image: liveImg,
            colorName: firstColor,
            sizes,
            totalStock,
            inStock: totalStock > 0,
          };
        });

      return {
        id: look.id,
        title: look.title,
        subtitle: look.subtitle,
        modelImage: look.modelImage,
        sortOrder: look.sortOrder,
        bundleDiscountPercent: look.bundleDiscountPercent,
        isActive: look.isActive,
        pieces,
      };
    });
  } catch {
    return getFallbackTryTheLooks();
  }
}
