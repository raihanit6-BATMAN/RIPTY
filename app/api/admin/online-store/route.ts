import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/src/lib/prisma";
import { getAdminSession } from "@/src/lib/adminAuth";
import { revalidateStorefront } from "@/src/lib/revalidateStorefront";

const onlineStorePatchSchema = z.object({
  section: z.enum([
    "announcement",
    "hero",
    "showcase",
    "categoryBento",
    "look",
  ]),
  announcementEnabled: z.boolean().optional(),
  announcementItems: z.array(z.string().trim().min(1)).optional(),
  announcementLink: z.string().trim().optional(),
  heroHeadline: z.string().trim().min(1).optional(),
  heroTag: z.string().trim().min(1).optional(),
  heroCtaText: z.string().trim().min(1).optional(),
  heroCtaHref: z.string().trim().min(1).optional(),
  heroMediaType: z.enum(["video", "image"]).optional(),
  heroVideoUrl: z.string().trim().optional(),
  heroAltVideoUrl: z.string().trim().optional(),
  heroImageUrl: z.string().trim().optional(),
  showcaseMediaType: z.enum(["video", "image"]).optional(),
  showcaseVideoUrl: z.string().trim().optional(),
  showcaseAltVideoUrl: z.string().trim().optional(),
  showcaseImageUrl: z.string().trim().optional(),
  showcaseLeftImage: z.string().trim().optional(),
  showcaseRightImage: z.string().trim().optional(),
  categoryBentoImages: z
    .object({
      sneakers: z.string().trim().optional(),
      menClothing: z.string().trim().optional(),
      womenClothing: z.string().trim().optional(),
      accessories: z.string().trim().optional(),
      sale: z.string().trim().optional(),
    })
    .optional(),
  look: z
    .object({
      id: z.string().optional(),
      title: z.string().trim().min(1),
      subtitle: z.string().trim().optional(),
      modelImage: z.string().trim().min(1),
      sortOrder: z.coerce.number().int().default(0),
      isActive: z.boolean().default(true),
      hotspots: z
        .array(
          z.object({
            productId: z.string().nullable().optional(),
            label: z.string().trim().min(1),
            xPercent: z.coerce.number().min(0).max(100),
            yPercent: z.coerce.number().min(0).max(100),
          })
        )
        .default([]),
    })
    .optional(),
});

export async function GET() {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const [settings, looks, products] = await Promise.all([
    prisma.storeSetting.upsert({
      where: { id: "default" },
      update: {},
      create: { id: "default" },
    }),
    prisma.look.findMany({
      include: {
        hotspots: { orderBy: { pinNumber: "asc" } },
      },
      orderBy: { sortOrder: "asc" },
    }),
    prisma.product.findMany({
      where: { isActive: true },
      select: { id: true, name: true, slug: true },
      orderBy: { name: "asc" },
    }),
  ]);

  return NextResponse.json({ settings, looks, products });
}

export async function PATCH(request: Request) {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await request.json();
    const parsed = onlineStorePatchSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid payload" },
        { status: 400 }
      );
    }

    const d = parsed.data;

    if (d.section === "announcement") {
      const updated = await prisma.storeSetting.upsert({
        where: { id: "default" },
        update: {
          announcementEnabled: d.announcementEnabled ?? true,
          announcementItems: d.announcementItems ?? [],
          announcementLink: d.announcementLink || "/shop",
        },
        create: {
          id: "default",
          announcementEnabled: d.announcementEnabled ?? true,
          announcementItems: d.announcementItems ?? [],
          announcementLink: d.announcementLink || "/shop",
        },
      });
      revalidateStorefront();
      return NextResponse.json({ settings: updated });
    }

    if (d.section === "hero") {
      const updated = await prisma.storeSetting.upsert({
        where: { id: "default" },
        update: {
          heroHeadline: d.heroHeadline ?? "ELEVATE YOUR EVERYDAY STYLE",
          heroTag: d.heroTag ?? "DROP 01",
          heroCtaText: d.heroCtaText ?? "Explore Products",
          heroCtaHref: d.heroCtaHref ?? "/shop",
          heroMediaType: d.heroMediaType ?? "video",
          heroVideoUrl: d.heroVideoUrl ?? "",
          heroAltVideoUrl: d.heroAltVideoUrl ?? "",
          heroImageUrl: d.heroImageUrl ?? "",
        },
        create: {
          id: "default",
          heroHeadline: d.heroHeadline ?? "ELEVATE YOUR EVERYDAY STYLE",
          heroTag: d.heroTag ?? "DROP 01",
          heroCtaText: d.heroCtaText ?? "Explore Products",
          heroCtaHref: d.heroCtaHref ?? "/shop",
          heroMediaType: d.heroMediaType ?? "video",
          heroVideoUrl: d.heroVideoUrl ?? "",
          heroAltVideoUrl: d.heroAltVideoUrl ?? "",
          heroImageUrl: d.heroImageUrl ?? "",
        },
      });
      revalidateStorefront();
      return NextResponse.json({ settings: updated });
    }

    if (d.section === "showcase") {
      const updated = await prisma.storeSetting.upsert({
        where: { id: "default" },
        update: {
          showcaseMediaType: d.showcaseMediaType ?? "video",
          showcaseVideoUrl: d.showcaseVideoUrl ?? "",
          showcaseAltVideoUrl: d.showcaseAltVideoUrl ?? "",
          showcaseImageUrl: d.showcaseImageUrl ?? "",
          showcaseLeftImage: d.showcaseLeftImage ?? "",
          showcaseRightImage: d.showcaseRightImage ?? "",
        },
        create: {
          id: "default",
          showcaseMediaType: d.showcaseMediaType ?? "video",
          showcaseVideoUrl: d.showcaseVideoUrl ?? "",
          showcaseAltVideoUrl: d.showcaseAltVideoUrl ?? "",
          showcaseImageUrl: d.showcaseImageUrl ?? "",
          showcaseLeftImage: d.showcaseLeftImage ?? "",
          showcaseRightImage: d.showcaseRightImage ?? "",
        },
      });
      revalidateStorefront();
      return NextResponse.json({ settings: updated });
    }

    if (d.section === "categoryBento") {
      const cleanBento = {
        sneakers: d.categoryBentoImages?.sneakers ?? "",
        menClothing: d.categoryBentoImages?.menClothing ?? "",
        womenClothing: d.categoryBentoImages?.womenClothing ?? "",
        accessories: d.categoryBentoImages?.accessories ?? "",
        sale: d.categoryBentoImages?.sale ?? "",
      };
      const updated = await prisma.storeSetting.upsert({
        where: { id: "default" },
        update: { categoryBentoImages: cleanBento },
        create: { id: "default", categoryBentoImages: cleanBento },
      });
      revalidateStorefront();
      return NextResponse.json({ settings: updated });
    }

    if (d.section === "look" && d.look) {
      const lk = d.look;
      const validHotspots = lk.hotspots.filter((h): h is typeof h & { productId: string } =>
        Boolean(h.productId)
      );
      const savedLook = lk.id
        ? await prisma.$transaction(async (tx) => {
            await tx.lookHotspot.deleteMany({ where: { lookId: lk.id } });
            return tx.look.update({
              where: { id: lk.id },
              data: {
                title: lk.title,
                subtitle: lk.subtitle || null,
                modelImage: lk.modelImage,
                sortOrder: lk.sortOrder,
                isActive: lk.isActive,
                hotspots: {
                  create: validHotspots.map((h, i) => ({
                    productId: h.productId,
                    pinNumber: i + 1,
                    xPercent: h.xPercent,
                    yPercent: h.yPercent,
                  })),
                },
              },
              include: { hotspots: { orderBy: { pinNumber: "asc" } } },
            });
          })
        : await prisma.look.create({
            data: {
              title: lk.title,
              subtitle: lk.subtitle || null,
              modelImage: lk.modelImage,
              sortOrder: lk.sortOrder,
              isActive: lk.isActive,
              hotspots: {
                create: validHotspots.map((h, i) => ({
                  productId: h.productId,
                  pinNumber: i + 1,
                  xPercent: h.xPercent,
                  yPercent: h.yPercent,
                })),
              },
            },
            include: { hotspots: { orderBy: { pinNumber: "asc" } } },
          });

      revalidateStorefront();
      return NextResponse.json({ look: savedLook });
    }

    return NextResponse.json({ error: "Nothing to update" }, { status: 400 });
  } catch (err) {
    console.error("[api/admin/online-store PATCH]", err);
    return NextResponse.json(
      { error: "Failed to save online store customization" },
      { status: 400 }
    );
  }
}
