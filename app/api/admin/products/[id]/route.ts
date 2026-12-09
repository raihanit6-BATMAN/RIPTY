import { NextResponse } from "next/server";
import { prisma } from "@/src/lib/prisma";
import { getAdminSession } from "@/src/lib/adminAuth";
import { productInputSchema } from "@/src/lib/adminValidators";
import { revalidateStorefront } from "@/src/lib/revalidateStorefront";
import {
  generateUniqueBarcodePrefix,
  mintUnitsForVariant,
  removeAvailableUnits,
} from "@/src/lib/serialBarcodes";

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await context.params;
  const product = await prisma.product.findUnique({
    where: { id },
    include: { variants: true, category: true, collection: true },
  });

  if (!product) {
    return NextResponse.json({ error: "Product not found" }, { status: 404 });
  }

  return NextResponse.json({ product });
}

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await context.params;

  try {
    const body = await request.json();

    if (typeof body.isActive === "boolean" && Object.keys(body).length === 1) {
      const updated = await prisma.product.update({
        where: { id },
        data: { isActive: body.isActive },
      });
      revalidateStorefront([updated.slug]);
      return NextResponse.json({ product: updated });
    }

    const parsed = productInputSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid product payload" },
        { status: 400 }
      );
    }

    const { variants, ...productData } = parsed.data;

    const updated = await prisma.$transaction(async (tx) => {
      const existingVariants = await tx.productVariant.findMany({
        where: { productId: id },
        include: {
          _count: { select: { orderItems: true } },
        },
      });
      const byId = new Map(existingVariants.map((ev) => [ev.id, ev]));
      const bySku = new Map(
        existingVariants.map((ev) => [ev.sku.toUpperCase(), ev])
      );
      const reservedPrefixes = new Set(
        existingVariants
          .map((v) => v.barcodePrefix)
          .filter((p): p is string => Boolean(p))
      );

      // Update core product details first
      await tx.product.update({
        where: { id },
        data: {
          ...productData,
          description: productData.description || null,
          brand: productData.brand || null,
          collectionId: productData.collectionId || null,
          batchCode: productData.batchCode || null,
          salePrice: productData.salePrice ?? null,
          option1Name: productData.option1Name || null,
          option2Name: productData.option2Name || null,
        },
      });

      const keptVariantIds = new Set<string>();

      // In-place diff/upsert variants to preserve barcodePrefix, nextSerial, ProductUnits & OrderItem links
      for (const v of variants) {
        const match =
          (v.id ? byId.get(v.id) : undefined) ?? bySku.get(v.sku.toUpperCase());

        if (match) {
          keptVariantIds.add(match.id);
          const stockDelta = v.stock - match.stock;

          await tx.productVariant.update({
            where: { id: match.id },
            data: {
              option1Value: v.option1Value || null,
              option2Value: v.option2Value || null,
              colorHex: v.colorHex || null,
              variantImage: v.variantImage || null,
              sku: v.sku,
              barcode: v.barcode,
              costPrice: v.costPrice ?? null,
              regularPrice: v.regularPrice ?? null,
              salePrice: v.salePrice ?? null,
              stock: v.stock,
              lowStockThreshold: v.lowStockThreshold,
              batchCode: v.batchCode || productData.batchCode || null,
              isActive: v.isActive,
            },
          });

          if (stockDelta > 0) {
            await mintUnitsForVariant(tx, match.id, stockDelta, reservedPrefixes);
          } else if (stockDelta < 0) {
            await removeAvailableUnits(tx, match.id, Math.abs(stockDelta));
          }
        } else {
          const barcodePrefix = await generateUniqueBarcodePrefix(
            tx,
            reservedPrefixes
          );
          const createdVar = await tx.productVariant.create({
            data: {
              productId: id,
              option1Value: v.option1Value || null,
              option2Value: v.option2Value || null,
              colorHex: v.colorHex || null,
              variantImage: v.variantImage || null,
              sku: v.sku,
              barcode: v.barcode,
              barcodePrefix,
              nextSerial: 1,
              costPrice: v.costPrice ?? null,
              regularPrice: v.regularPrice ?? null,
              salePrice: v.salePrice ?? null,
              stock: v.stock,
              lowStockThreshold: v.lowStockThreshold,
              batchCode: v.batchCode || productData.batchCode || null,
              isActive: v.isActive,
            },
          });
          keptVariantIds.add(createdVar.id);
          if (createdVar.stock > 0) {
            await mintUnitsForVariant(
              tx,
              createdVar.id,
              createdVar.stock,
              reservedPrefixes
            );
          }
        }
      }

      // Handle removed variants safely without breaking existing order history
      for (const ev of existingVariants) {
        if (keptVariantIds.has(ev.id)) continue;
        if (ev._count.orderItems === 0) {
          await tx.productVariant.delete({ where: { id: ev.id } });
        } else {
          await removeAvailableUnits(tx, ev.id, Math.max(ev.stock, 10000));
          await tx.productVariant.update({
            where: { id: ev.id },
            data: { isActive: false, stock: 0 },
          });
        }
      }

      return tx.product.findUniqueOrThrow({
        where: { id },
        include: { variants: true },
      });
    });

    revalidateStorefront([updated.slug]);
    return NextResponse.json({ product: updated });
  } catch (err) {
    console.error("[api/admin/products PATCH]", err);
    return NextResponse.json(
      { error: "Failed to update product" },
      { status: 400 }
    );
  }
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await context.params;
  try {
    await prisma.product.delete({ where: { id } });
    revalidateStorefront();
    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("[api/admin/products DELETE]", err);
    return NextResponse.json(
      { error: "Failed to delete product" },
      { status: 400 }
    );
  }
}
