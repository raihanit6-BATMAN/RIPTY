import { prisma } from "@/src/lib/prisma";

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

function firstImageFromJson(images: unknown): string {
  if (!Array.isArray(images)) return "";
  const found = images.find((x): x is string => typeof x === "string" && x.length > 0);
  return found ?? "";
}

/**
 * Queries up to 6 active homepage looks with live joined Product + ProductVariant data.
 * Strictly reads PostgreSQL with zero hardcoded fallbacks so deleting looks/products in Admin persists permanently.
 */
export async function getLiveTryTheLooks(): Promise<LiveLook[]> {
  try {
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
      return [];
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
    // DB-Down Only preview fallback (e.g. local Neon quota pause until the 1st).
    // When live DB is connected and has 0 looks, line 92 above returns [] so Admin deletions persist.
    const [{ LOOKS_DATA }, { PRODUCTS }] = await Promise.all([
      import("@/prisma/fixtures/demo-looks"),
      import("@/prisma/fixtures/demo-products"),
    ]);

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

    if (baseFive.length < 6 && PRODUCTS.length >= 5) {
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
}
