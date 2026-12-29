import { PrismaClient } from "@prisma/client";
import { hashPassword } from "../src/lib/adminAuth";
import { PRODUCTS } from "./fixtures/demo-products";
import { CURATED_SNEAKERS } from "./fixtures/demo-sneakers";
import { LOOKS_DATA } from "./fixtures/demo-looks";
import { announcementConfig } from "../src/config/announcement";

const prisma = new PrismaClient();

const STARTER_CATEGORIES = [
  { name: "Garments", slug: "garments", showOnHomepage: true },
  { name: "Sneakers", slug: "sneakers", showOnHomepage: true },
  { name: "Women's Shoes", slug: "womens-shoes", showOnHomepage: false },
  { name: "Jerseys", slug: "jerseys", showOnHomepage: true },
  { name: "Caps", slug: "caps", showOnHomepage: true },
  { name: "Bags", slug: "bags", showOnHomepage: false },
  { name: "Belts", slug: "belts", showOnHomepage: false },
  { name: "Socks", slug: "socks", showOnHomepage: false },
  { name: "Accessories", slug: "accessories", showOnHomepage: true },
] as const;

function makeSkuCode(prefix: string, idx: number, opt1: string, opt2: string) {
  const c1 =
    opt1
      .replace(/[^a-zA-Z0-9]/g, "")
      .slice(0, 3)
      .toUpperCase() || "DEF";
  const c2 = opt2.replace(/[^a-zA-Z0-9]/g, "").toUpperCase() || "OS";
  return `DRV-${prefix}-${String(idx + 1).padStart(3, "0")}-${c1}-${c2}`;
}

async function main() {
  const email = (
    process.env.ADMIN_EMAIL ||
    process.env.ADMIN_SEED_EMAIL ||
    "owner@dreevv.com"
  ).toLowerCase();
  const password = (
    process.env.ADMIN_PASSWORD ||
    process.env.ADMIN_SEED_PASSWORD ||
    ""
  ).trim();
  if (!password) {
    throw new Error(
      "Missing admin seed password. Set ADMIN_PASSWORD or ADMIN_SEED_PASSWORD in your environment before running prisma/seed.ts."
    );
  }
  const name = process.env.ADMIN_SEED_NAME || "DREEVV Owner";

  // 1. Seed OWNER account
  const owner = await prisma.adminUser.upsert({
    where: { email },
    update: {},
    create: {
      email,
      name,
      role: "OWNER",
      passwordHash: hashPassword(password),
    },
  });
  console.log(`[seed] Admin OWNER ready: ${owner.email}`);

  // 2. Seed starter categories
  const categoryMap = new Map<string, string>();
  for (let i = 0; i < STARTER_CATEGORIES.length; i++) {
    const cat = STARTER_CATEGORIES[i];
    const record = await prisma.category.upsert({
      where: { slug: cat.slug },
      update: { name: cat.name, sortOrder: i },
      create: {
        name: cat.name,
        slug: cat.slug,
        sortOrder: i,
        showInNavbar: true,
        showOnHomepage: cat.showOnHomepage,
        isActive: true,
      },
    });
    categoryMap.set(cat.name.toLowerCase(), record.id);
    categoryMap.set(cat.slug, record.id);
  }

  // 3. Seed Drop 01 collection
  const drop01 = await prisma.collection.upsert({
    where: { slug: "drop-01" },
    update: {},
    create: {
      name: "Drop 01",
      slug: "drop-01",
      season: "ALL",
      status: "ACTIVE",
      sortOrder: 0,
    },
  });

  // 4. Import PRODUCTS from src/data/products.ts
  for (let i = 0; i < PRODUCTS.length; i++) {
    const p = PRODUCTS[i];
    const categoryId =
      categoryMap.get(p.category.toLowerCase()) ??
      categoryMap.get("garments")!;

    const existing = await prisma.product.findUnique({ where: { slug: p.slug } });
    if (existing) continue;

    const gender =
      p.gender === "men" ? "MEN" : p.gender === "women" ? "WOMEN" : "UNISEX";
    const images = p.colors.flatMap((c) => c.images).slice(0, 6);
    const regularPrice =
      p.originalPrice && p.originalPrice > p.price ? p.originalPrice : p.price;
    const salePrice =
      p.originalPrice && p.originalPrice > p.price ? p.price : null;
    const costPrice = Math.round(p.price * 0.55);
    const color = p.colors[0];
    const prefix = p.category.slice(0, 3).toUpperCase();

    await prisma.product.create({
      data: {
        name: p.name,
        slug: p.slug,
        description: p.shortDescription,
        brand: p.subCategory || "DREEVV",
        gender,
        categoryId,
        collectionId: drop01.id,
        batchCode: "CN-DROP-01",
        costPrice,
        regularPrice,
        salePrice,
        images,
        option1Name: "Color",
        option2Name: p.category === "Sneakers" ? "EU Size" : "Size",
        isNew: Boolean(p.badge?.toLowerCase().includes("new")),
        isFeatured: i < 4,
        isActive: true,
        variants: {
          create: p.sizes.map((size, sIdx) => {
            const code = makeSkuCode(prefix, i, color?.name ?? "BLK", size);
            return {
              option1Value: color?.name ?? "Default",
              option2Value: size,
              colorHex: color?.hex ?? "#111111",
              variantImage: color?.images[0] ?? null,
              sku: code,
              barcode: code,
              stock: sIdx === p.sizes.length - 1 ? 2 : 8,
              lowStockThreshold: 3,
              batchCode: "CN-DROP-01",
              isActive: true,
            };
          }),
        },
      },
    });
  }

  // 5. Import CURATED_SNEAKERS from src/data/sneakers.ts
  const sneakersCategoryId = categoryMap.get("sneakers")!;
  for (let i = 0; i < CURATED_SNEAKERS.length; i++) {
    const s = CURATED_SNEAKERS[i];
    const existing = await prisma.product.findUnique({ where: { slug: s.id } });
    if (existing) continue;

    await prisma.product.create({
      data: {
        name: s.name,
        slug: s.id,
        description: `Curated 1:1 master-grade ${s.brand} silhouette inspected by DREEVV studio.`,
        brand: s.brand,
        gender: "UNISEX",
        categoryId: sneakersCategoryId,
        collectionId: drop01.id,
        batchCode: "CN-SNK-01",
        costPrice: Math.round(s.price * 0.55),
        regularPrice: s.price,
        salePrice: null,
        images: [s.primaryImage, s.hoverImage].filter(Boolean),
        option1Name: "Edition",
        option2Name: "EU Size",
        isNew: s.badge === "NEW DROP",
        isFeatured: s.badge === "BESTSELLER",
        isActive: true,
        variants: {
          create: s.sizes.map((size, sIdx) => {
            const code = makeSkuCode("SNK", 50 + i, s.brand, size);
            return {
              option1Value: "Studio Edition",
              option2Value: `EU ${size}`,
              sku: code,
              barcode: code,
              stock: sIdx === s.sizes.length - 1 ? 2 : 6,
              lowStockThreshold: 3,
              batchCode: "CN-SNK-01",
              isActive: true,
            };
          }),
        },
      },
    });
  }

  // 6. Seed Default StoreSetting
  await prisma.storeSetting.upsert({
    where: { id: "default" },
    update: {},
    create: {
      id: "default",
      announcementEnabled: announcementConfig.enabled,
      announcementItems: [...announcementConfig.items],
      heroHeadline: "ELEVATE YOUR EVERYDAY STYLE",
      heroTag: "DROP 01",
      heroVideoUrl: "",
      dhakaDeliveryFee: 80,
      outsideDhakaFee: 150,
      receiptFooter:
        "Thank you for shopping with DREEVV. Exchange within 7 days with receipt.",
    },
  });

  // 7. Seed initial Looks linked to live DB products if empty
  const existingLooks = await prisma.look.count();
  if (existingLooks === 0) {
    const dbProducts = await prisma.product.findMany({
      select: { id: true, slug: true },
    });
    const bySlug = new Map(dbProducts.map((p) => [p.slug, p.id]));
    const fallbackId = dbProducts[0]?.id;

    if (fallbackId) {
      for (let i = 0; i < LOOKS_DATA.length; i++) {
        const l = LOOKS_DATA[i];
        await prisma.look.create({
          data: {
            title: l.title.replace(/^Look\s+\d+\s*[—-]\s*/i, "") || l.title,
            subtitle: null,
            modelImage: l.avatarSrc,
            sortOrder: i,
            bundleDiscountPercent: l.bundleDiscountPercent,
            isActive: true,
            hotspots: {
              create: l.items.map((item, idx) => ({
                pinNumber: idx + 1,
                xPercent: item.hotspot_x,
                yPercent: item.hotspot_y,
                productId: bySlug.get(item.productSlug) ?? fallbackId,
              })),
            },
          },
        });
      }
    }
  }

  console.log("[seed] Completed DREEVV Phase 3B database seed.");
}

main()
  .catch((err) => {
    console.error("[seed] Error:", err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
