import { PrismaClient } from "@prisma/client";
import { PRODUCTS } from "./fixtures/demo-products";
import { CURATED_SNEAKERS } from "./fixtures/demo-sneakers";
import { LOOKS_DATA } from "./fixtures/demo-looks";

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

async function ensureUniqueSku(baseCode: string, usedSkus: Set<string>): Promise<string> {
  let candidate = baseCode;
  let suffix = 1;
  while (usedSkus.has(candidate)) {
    candidate = `${baseCode}-${suffix}`;
    suffix++;
  }
  usedSkus.add(candidate);
  return candidate;
}

async function main() {
  const isApply = process.argv.includes("--apply");
  const modeLabel = isApply ? "APPLY (LIVE DB WRITE)" : "DRY-RUN (READ-ONLY)";

  console.log("=======================================================");
  console.log(`DREEVV Static Demo -> DB Migration — Mode: ${modeLabel}`);
  console.log("=======================================================");

  const [existingProducts, existingLooksCount, existingCategories, existingVariants] =
    await Promise.all([
      prisma.product.findMany({ select: { id: true, slug: true } }),
      prisma.look.count(),
      prisma.category.findMany({ select: { id: true, name: true, slug: true } }),
      prisma.productVariant.findMany({ select: { sku: true, barcode: true } }),
    ]);

  const existingSlugs = new Set(existingProducts.map((p) => p.slug.toLowerCase()));
  const usedSkus = new Set<string>();
  for (const v of existingVariants) {
    usedSkus.add(v.sku);
    if (v.barcode) usedSkus.add(v.barcode);
  }

  const missingProducts = PRODUCTS.filter(
    (p) => !existingSlugs.has(p.slug.toLowerCase())
  );
  const missingSneakers = CURATED_SNEAKERS.filter(
    (s) => !existingSlugs.has(s.id.toLowerCase())
  );

  const missingProductVariants = missingProducts.reduce(
    (sum, p) => sum + p.sizes.length,
    0
  );
  const missingSneakerVariants = missingSneakers.reduce(
    (sum, s) => sum + s.sizes.length,
    0
  );

  console.log(`Existing active/inactive products in DB: ${existingProducts.length}`);
  console.log(`Existing looks in DB:                    ${existingLooksCount}`);
  console.log("");
  console.log(`Demo PRODUCTS fixture total:             ${PRODUCTS.length}`);
  console.log(`  - Already in DB:                       ${PRODUCTS.length - missingProducts.length}`);
  console.log(`  - Would insert:                        ${missingProducts.length} (${missingProductVariants} variants)`);
  console.log("");
  console.log(`Demo CURATED_SNEAKERS fixture total:     ${CURATED_SNEAKERS.length}`);
  console.log(`  - Already in DB:                       ${CURATED_SNEAKERS.length - missingSneakers.length}`);
  console.log(`  - Would insert:                        ${missingSneakers.length} (${missingSneakerVariants} variants)`);
  console.log("");
  console.log(
    existingLooksCount === 0
      ? `Starter looks:                           Would seed ${LOOKS_DATA.length} looks (table is empty)`
      : `Starter looks:                           Skip (${existingLooksCount} looks already exist)`
  );

  if (missingProducts.length > 0) {
    console.log("\nProducts to insert:");
    for (const p of missingProducts) {
      console.log(`  + [${p.category}] ${p.name} (slug: ${p.slug}, ${p.sizes.length} sizes)`);
    }
  }

  if (missingSneakers.length > 0) {
    console.log("\nSneakers to insert:");
    for (const s of missingSneakers) {
      console.log(`  + [Sneakers] ${s.name} (slug: ${s.id}, ${s.sizes.length} sizes)`);
    }
  }

  if (!isApply) {
    console.log("\nDry-run complete. Zero database changes were made.");
    console.log("To apply, run: npx tsx prisma/migrate-static-demo-to-db.ts --apply");
    return;
  }

  // Upsert required categories
  const categoryMap = new Map<string, string>();
  for (const c of existingCategories) {
    categoryMap.set(c.name.toLowerCase(), c.id);
    categoryMap.set(c.slug.toLowerCase(), c.id);
  }
  for (let i = 0; i < STARTER_CATEGORIES.length; i++) {
    const cat = STARTER_CATEGORIES[i];
    if (!categoryMap.has(cat.slug) && !categoryMap.has(cat.name.toLowerCase())) {
      const record = await prisma.category.upsert({
        where: { slug: cat.slug },
        update: {},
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
  }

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

  // Insert missing PRODUCTS
  let insertedProducts = 0;
  for (let i = 0; i < PRODUCTS.length; i++) {
    const p = PRODUCTS[i];
    if (existingSlugs.has(p.slug.toLowerCase())) continue;

    const categoryId =
      categoryMap.get(p.category.toLowerCase()) ??
      categoryMap.get("garments") ??
      categoryMap.get("sneakers")!;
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

    const variantCreates = [];
    for (let sIdx = 0; sIdx < p.sizes.length; sIdx++) {
      const size = p.sizes[sIdx];
      const baseCode = makeSkuCode(prefix, i, color?.name ?? "BLK", size);
      const code = await ensureUniqueSku(baseCode, usedSkus);
      variantCreates.push({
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
      });
    }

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
        variants: { create: variantCreates },
      },
    });
    existingSlugs.add(p.slug.toLowerCase());
    insertedProducts++;
  }

  // Insert missing CURATED_SNEAKERS
  const sneakersCategoryId = categoryMap.get("sneakers")!;
  let insertedSneakers = 0;
  for (let i = 0; i < CURATED_SNEAKERS.length; i++) {
    const s = CURATED_SNEAKERS[i];
    if (existingSlugs.has(s.id.toLowerCase())) continue;

    const variantCreates = [];
    for (let sIdx = 0; sIdx < s.sizes.length; sIdx++) {
      const size = s.sizes[sIdx];
      const baseCode = makeSkuCode("SNK", 50 + i, s.brand, size);
      const code = await ensureUniqueSku(baseCode, usedSkus);
      variantCreates.push({
        option1Value: "Studio Edition",
        option2Value: `EU ${size}`,
        sku: code,
        barcode: code,
        stock: sIdx === s.sizes.length - 1 ? 2 : 6,
        lowStockThreshold: 3,
        batchCode: "CN-SNK-01",
        isActive: true,
      });
    }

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
        variants: { create: variantCreates },
      },
    });
    existingSlugs.add(s.id.toLowerCase());
    insertedSneakers++;
  }

  // Seed starter Looks ONLY if Look table is completely empty
  let insertedLooks = 0;
  if (existingLooksCount === 0) {
    const dbProducts = await prisma.product.findMany({
      where: { isActive: true },
      select: { id: true, slug: true },
    });
    const bySlug = new Map(dbProducts.map((p) => [p.slug.toLowerCase(), p.id]));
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
                productId: bySlug.get(item.productSlug.toLowerCase()) ?? fallbackId,
              })),
            },
          },
        });
        insertedLooks++;
      }
    }
  }

  console.log(
    `\nApply complete: inserted ${insertedProducts} products, ${insertedSneakers} sneakers, ${insertedLooks} looks.`
  );
}

main()
  .catch((err) => {
    console.error("[migrate-static-demo-to-db] Error:", err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
