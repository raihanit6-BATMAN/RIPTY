import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/src/lib/prisma";
import { getAdminSession } from "@/src/lib/adminAuth";
import { revalidateStorefront } from "@/src/lib/revalidateStorefront";
import { ensureStarterLooksIfEmpty } from "@/src/lib/lookbook";

const lookCreateSchema = z.object({
  title: z.string().trim().min(1, "Look name is required").max(80),
  subtitle: z.string().trim().max(120).nullable().optional(),
  modelImage: z.string().trim().min(1, "Please upload an avatar photo"),
  bundleDiscountPercent: z.coerce.number().int().min(0).max(50).default(0),
  isActive: z.boolean().default(true),
  hotspots: z
    .array(
      z.object({
        pinNumber: z.coerce.number().int().min(1),
        xPercent: z.coerce.number().min(0).max(100),
        yPercent: z.coerce.number().min(0).max(100),
        productId: z.string().min(1, "Each pin must be linked to a product"),
      })
    )
    .default([]),
});

function formatAdminLook(look: {
  id: string;
  title: string;
  subtitle: string | null;
  modelImage: string;
  sortOrder: number;
  bundleDiscountPercent: number;
  isActive: boolean;
  hotspots: {
    id: string;
    pinNumber: number;
    xPercent: number;
    yPercent: number;
    productId: string;
    product: {
      id: string;
      name: string;
      slug: string;
      regularPrice: number;
      salePrice: number | null;
      images: unknown;
      variants: { stock: number }[];
    };
  }[];
}) {
  return {
    id: look.id,
    title: look.title,
    subtitle: look.subtitle ?? "",
    modelImage: look.modelImage,
    sortOrder: look.sortOrder,
    bundleDiscountPercent: look.bundleDiscountPercent,
    isActive: look.isActive,
    hotspots: look.hotspots.map((h) => {
      const imgs = Array.isArray(h.product.images)
        ? h.product.images.filter((x): x is string => typeof x === "string")
        : [];
      const totalStock = h.product.variants.reduce((s, v) => s + v.stock, 0);
      return {
        id: h.id,
        pinNumber: h.pinNumber,
        xPercent: h.xPercent,
        yPercent: h.yPercent,
        productId: h.productId,
        productName: h.product.name,
        productPrice: h.product.salePrice ?? h.product.regularPrice,
        productImage: imgs[0] ?? "",
        productStock: totalStock,
      };
    }),
  };
}

export async function GET() {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  await ensureStarterLooksIfEmpty();

  const looks = await prisma.look.findMany({
    include: {
      hotspots: {
        orderBy: { pinNumber: "asc" },
        include: {
          product: {
            select: {
              id: true,
              name: true,
              slug: true,
              regularPrice: true,
              salePrice: true,
              images: true,
              variants: { select: { stock: true } },
            },
          },
        },
      },
    },
    orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }],
  });

  return NextResponse.json({ looks: looks.map(formatAdminLook) });
}

export async function POST(request: Request) {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await request.json();
    const parsed = lookCreateSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid look data" },
        { status: 400 }
      );
    }

    const d = parsed.data;
    const count = await prisma.look.count();

    const created = await prisma.look.create({
      data: {
        title: d.title,
        subtitle: d.subtitle || null,
        modelImage: d.modelImage,
        sortOrder: count,
        bundleDiscountPercent: d.bundleDiscountPercent,
        isActive: d.isActive,
        hotspots: {
          create: d.hotspots.map((h, idx) => ({
            pinNumber: idx + 1,
            xPercent: h.xPercent,
            yPercent: h.yPercent,
            productId: h.productId,
          })),
        },
      },
      include: {
        hotspots: {
          orderBy: { pinNumber: "asc" },
          include: {
            product: {
              select: {
                id: true,
                name: true,
                slug: true,
                regularPrice: true,
                salePrice: true,
                images: true,
                variants: { select: { stock: true } },
              },
            },
          },
        },
      },
    });

    revalidateStorefront();
    return NextResponse.json({ look: formatAdminLook(created) }, { status: 201 });
  } catch (err) {
    console.error("[api/admin/lookbook POST]", err);
    return NextResponse.json(
      { error: "Could not save look. Check that all pins have a linked product." },
      { status: 400 }
    );
  }
}
