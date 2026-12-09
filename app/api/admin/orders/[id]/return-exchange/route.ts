import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/src/lib/prisma";
import { getAdminSession } from "@/src/lib/adminAuth";
import { revalidateStorefront } from "@/src/lib/revalidateStorefront";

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

      // 1. Validate & restore returned items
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
            note: note || `Return on ${order.invoiceNo}`,
            adminUserId: session.sub,
          },
        });
      }

      // 2. Validate & deduct replacement items (if exchange)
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

          const unitCost = v.costPrice ?? v.product.costPrice;
          const unitPrice =
            v.salePrice ??
            v.product.salePrice ??
            v.regularPrice ??
            v.product.regularPrice;
          replacementValue += unitPrice * rep.quantity;

          await tx.productVariant.update({
            where: { id: v.id },
            data: { stock: { decrement: rep.quantity } },
          });

          await tx.orderItem.create({
            data: {
              orderId: order.id,
              variantId: v.id,
              productName: v.product.name,
              variantLabel:
                [v.option1Value, v.option2Value].filter(Boolean).join(" / ") ||
                "Default",
              barcode: v.barcode,
              quantity: rep.quantity,
              unitCost,
              unitPrice,
              lineTotal: unitPrice * rep.quantity,
            },
          });

          await tx.inventoryLog.create({
            data: {
              variantId: v.id,
              change: -rep.quantity,
              reason: "EXCHANGE",
              referenceId: order.invoiceNo,
              note: note || `Exchange on ${order.invoiceNo}`,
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

      const netDifference = replacementValue - returnValue; // > 0 extra payable, < 0 refund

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
    const message =
      err instanceof Error ? err.message : "Failed to process return/exchange";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
