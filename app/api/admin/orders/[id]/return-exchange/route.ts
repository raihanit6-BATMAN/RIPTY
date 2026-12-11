import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/src/lib/prisma";
import { getAdminSession } from "@/src/lib/adminAuth";
import { revalidateStorefront } from "@/src/lib/revalidateStorefront";
import { getSafeErrorMessage } from "@/src/lib/safeApiError";

const returnExchangeSchema = z.object({
  returns: z
    .array(
      z.object({
        orderItemId: z.string().min(1),
        quantity: z.coerce.number().int().min(1),
      })
    )
    .min(1, "Select at least one item to return"),
  replacements: z
    .array(
      z.object({
        variantId: z.string().min(1),
        quantity: z.coerce.number().int().min(1),
      })
    )
    .default([]),
  note: z.string().trim().max(300).optional(),
});

export async function POST(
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
    const parsed = returnExchangeSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        {
          error:
            parsed.error.issues[0]?.message ?? "Invalid return/exchange payload",
        },
        { status: 400 }
      );
    }

    const { returns, replacements, note } = parsed.data;
    const now = new Date();

    const result = await prisma.$transaction(async (tx) => {
      const order = await tx.order.findUnique({
        where: { id },
        include: { items: true },
      });
      if (!order) {
        throw new Error("Order not found");
      }

      const itemMap = new Map(order.items.map((i) => [i.id, i]));
      let returnValue = 0;

      // 1. Validate & restore returned items + flip sold ProductUnits back to AVAILABLE
      for (const ret of returns) {
        const orderItem = itemMap.get(ret.orderItemId);
        if (!orderItem) {
          throw new Error("Order item not found");
        }
        const remainingReturnable = orderItem.quantity - orderItem.returnedQty;
        if (ret.quantity > remainingReturnable) {
          throw new Error(
            `Cannot return ${ret.quantity} of ${orderItem.productName}; max returnable is ${remainingReturnable}`
          );
        }

        returnValue += orderItem.unitPrice * ret.quantity;

        await tx.orderItem.update({
          where: { id: orderItem.id },
          data: { returnedQty: { increment: ret.quantity } },
        });

        // Restore up to ret.quantity SOLD ProductUnits linked to this order item/order back to AVAILABLE
        const soldUnits = await tx.productUnit.findMany({
          where: {
            variantId: orderItem.variantId,
            status: "SOLD",
            OR: [{ orderItemId: orderItem.id }, { orderId: order.id }],
          },
          orderBy: { serialNumber: "desc" },
          take: ret.quantity,
          select: { id: true, barcode: true },
        });

        if (soldUnits.length > 0) {
          await tx.productUnit.updateMany({
            where: {
              id: { in: soldUnits.map((u) => u.id) },
              status: "SOLD",
            },
            data: {
              status: "AVAILABLE",
              orderId: null,
              orderItemId: null,
              soldAt: null,
            },
          });
        }

        await tx.productVariant.update({
          where: { id: orderItem.variantId },
          data: { stock: { increment: ret.quantity } },
        });

        await tx.inventoryLog.create({
          data: {
            variantId: orderItem.variantId,
            change: ret.quantity,
            reason: "RETURN",
            referenceId: order.invoiceNo,
            note:
              note ||
              (soldUnits.length > 0
                ? `Return on ${order.invoiceNo} (${soldUnits.map((u) => u.barcode).join(", ")})`
                : `Return on ${order.invoiceNo}`),
            adminUserId: session.sub,
          },
        });
      }

      // 2. Validate & deduct replacement items (if exchange) + claim replacement ProductUnits as SOLD
      let replacementValue = 0;
      if (replacements.length > 0) {
        const repVariants = await tx.productVariant.findMany({
          where: { id: { in: replacements.map((r) => r.variantId) } },
          include: { product: true },
        });
        const repMap = new Map(repVariants.map((v) => [v.id, v]));

        for (const rep of replacements) {
          const v = repMap.get(rep.variantId);
          if (!v) throw new Error("Replacement variant not found");
          if (v.stock < rep.quantity) {
            throw new Error(
              `Insufficient stock for replacement ${v.product.name} (${v.sku})`
            );
          }

          // Claim oldest AVAILABLE serialized units for replacement
          const availableUnits = await tx.productUnit.findMany({
            where: { variantId: v.id, status: "AVAILABLE" },
            orderBy: [{ serialNumber: "asc" }, { createdAt: "asc" }],
            take: rep.quantity,
            select: { id: true, barcode: true },
          });

          if (availableUnits.length > 0) {
            const claimRes = await tx.productUnit.updateMany({
              where: {
                id: { in: availableUnits.map((u) => u.id) },
                status: "AVAILABLE",
              },
              data: { status: "SOLD", soldAt: now },
            });
            if (claimRes.count !== availableUnits.length) {
              throw new Error(
                `Concurrent stock update on replacement ${v.product.name}`
              );
            }
          }

          const unitCost = v.costPrice ?? v.product.costPrice;
          const unitPrice =
            v.salePrice ??
            v.product.salePrice ??
            v.regularPrice ??
            v.product.regularPrice;
          replacementValue += unitPrice * rep.quantity;

          const stockDec = await tx.productVariant.updateMany({
            where: { id: v.id, stock: { gte: rep.quantity } },
            data: { stock: { decrement: rep.quantity } },
          });
          if (stockDec.count !== 1) {
            throw new Error(
              `Insufficient concurrent stock for replacement ${v.product.name}`
            );
          }

          const unitBarcodes = availableUnits.map((u) => u.barcode);
          const createdRepItem = await tx.orderItem.create({
            data: {
              orderId: order.id,
              variantId: v.id,
              productName: v.product.name,
              variantLabel:
                [v.option1Value, v.option2Value].filter(Boolean).join(" / ") ||
                "Default",
              barcode: unitBarcodes[0] ?? v.barcode,
              unitBarcodes,
              quantity: rep.quantity,
              unitCost,
              unitPrice,
              lineTotal: unitPrice * rep.quantity,
            },
          });

          if (availableUnits.length > 0) {
            await tx.productUnit.updateMany({
              where: { id: { in: availableUnits.map((u) => u.id) } },
              data: { orderId: order.id, orderItemId: createdRepItem.id },
            });
          }

          await tx.inventoryLog.create({
            data: {
              variantId: v.id,
              change: -rep.quantity,
              reason: "EXCHANGE",
              referenceId: order.invoiceNo,
              note:
                note ||
                (unitBarcodes.length > 0
                  ? `Exchange on ${order.invoiceNo} (${unitBarcodes.join(", ")})`
                  : `Exchange on ${order.invoiceNo}`),
              adminUserId: session.sub,
            },
          });
        }
      }

      // 3. Update order status if fully returned without replacements
      const updatedItems = await tx.orderItem.findMany({
        where: { orderId: order.id },
      });
      const allReturned = updatedItems.every((i) => i.returnedQty >= i.quantity);

      const updatedOrder = await tx.order.update({
        where: { id: order.id },
        data: {
          status: allReturned ? "RETURNED" : order.status,
          note: note
            ? `${order.note ? `${order.note} | ` : ""}${note}`
            : order.note,
        },
        include: { items: true },
      });

      const netDifference = replacementValue - returnValue;

      return {
        order: updatedOrder,
        returnValue,
        replacementValue,
        netDifference,
      };
    });

    revalidateStorefront();
    return NextResponse.json(result);
  } catch (err) {
    console.error("[api/admin/orders/return-exchange POST]", err);
    const message = getSafeErrorMessage(err, "Failed to process return/exchange");
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
