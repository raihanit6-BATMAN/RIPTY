import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/src/lib/prisma";
import { getAdminSession } from "@/src/lib/adminAuth";
import { revalidateStorefront } from "@/src/lib/revalidateStorefront";

const posCheckoutSchema = z.object({
  items: z
    .array(
      z.object({
        variantId: z.string().min(1),
        quantity: z.coerce.number().int().min(1),
        itemDiscount: z.coerce.number().int().min(0).default(0),
      })
    )
    .min(1, "Cart cannot be empty"),
  customerName: z.string().trim().optional(),
  customerPhone: z.string().trim().optional(),
  paymentRef: z.string().trim().max(120).optional(),
  discountType: z.enum(["FLAT", "PERCENT"]).nullable().optional(),
  discountValue: z.coerce.number().int().min(0).default(0),
  vatPercent: z.coerce.number().min(0).max(50).default(0),
  paymentMethod: z.enum(["CASH", "BKASH", "NAGAD", "CARD", "SPLIT"]),
  paidAmount: z.coerce.number().int().min(0),
  paymentSplit: z
    .object({
      CASH: z.coerce.number().int().min(0).default(0),
      BKASH: z.coerce.number().int().min(0).default(0),
      NAGAD: z.coerce.number().int().min(0).default(0),
      CARD: z.coerce.number().int().min(0).default(0),
    })
    .optional(),
  note: z.string().trim().max(300).optional(),
});

function formatDateKey(date: Date) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}${m}${d}`;
}

export async function POST(request: Request) {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await request.json();
    const parsed = posCheckoutSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid checkout payload" },
        { status: 400 }
      );
    }

    const data = parsed.data;

    const result = await prisma.$transaction(async (tx) => {
      // 1. Load & validate stock for every variant atomically
      const variantIds = data.items.map((i) => i.variantId);
      const dbVariants = await tx.productVariant.findMany({
        where: { id: { in: variantIds } },
        include: { product: true },
      });
      const variantMap = new Map(dbVariants.map((v) => [v.id, v]));

      let subtotal = 0;
      const preparedItems: {
        variantId: string;
        productName: string;
        variantLabel: string;
        barcode: string;
        quantity: number;
        unitCost: number;
        unitPrice: number;
        lineTotal: number;
      }[] = [];

      for (const reqItem of data.items) {
        const v = variantMap.get(reqItem.variantId);
        if (!v) {
          throw new Error("One or more variants no longer exist");
        }
        if (v.stock < reqItem.quantity) {
          throw new Error(
            `Insufficient stock for ${v.product.name} (${v.sku}): only ${v.stock} left`
          );
        }

        const unitCost = v.costPrice ?? v.product.costPrice;
        const effectiveRegular = v.regularPrice ?? v.product.regularPrice;
        const effectiveSale = v.salePrice ?? v.product.salePrice;
        const basePrice = effectiveSale ?? effectiveRegular;
        const perUnitDiscount = Math.min(basePrice, reqItem.itemDiscount ?? 0);
        const unitPrice = Math.max(0, basePrice - perUnitDiscount);
        const lineTotal = unitPrice * reqItem.quantity;
        subtotal += lineTotal;

        preparedItems.push({
          variantId: v.id,
          productName: v.product.name,
          variantLabel:
            [v.option1Value, v.option2Value].filter(Boolean).join(" / ") ||
            "Default",
          barcode: v.barcode,
          quantity: reqItem.quantity,
          unitCost,
          unitPrice,
          lineTotal,
        });
      }

      // 2. Compute discount, VAT, total, paid & change
      let discountAmount = 0;
      if (data.discountType === "FLAT") {
        discountAmount = Math.min(subtotal, data.discountValue);
      } else if (data.discountType === "PERCENT") {
        discountAmount = Math.round(
          (subtotal * Math.min(100, data.discountValue)) / 100
        );
      }

      const afterDiscount = Math.max(0, subtotal - discountAmount);
      const vatAmount = Math.round((afterDiscount * data.vatPercent) / 100);
      const total = afterDiscount + vatAmount;

      let paidAmount = data.paidAmount;
      if (data.paymentMethod === "SPLIT") {
        const split = data.paymentSplit ?? { CASH: 0, BKASH: 0, NAGAD: 0, CARD: 0 };
        const splitSum = split.CASH + split.BKASH + split.NAGAD + split.CARD;
        if (splitSum < total) {
          throw new Error(
            `Split payment total (${splitSum}) is less than grand total (${total})`
          );
        }
        paidAmount = splitSum;
      } else if (paidAmount < total) {
        throw new Error(`Paid amount (${paidAmount}) is less than total (${total})`);
      }

      const changeAmount = Math.max(0, paidAmount - total);

      // 3. Generate sequential Invoice No: DRV-YYYYMMDD-001
      const datePrefix = `DRV-${formatDateKey(new Date())}-`;
      const todayCount = await tx.order.count({
        where: { invoiceNo: { startsWith: datePrefix } },
      });
      const invoiceNo = `${datePrefix}${String(todayCount + 1).padStart(3, "0")}`;

      // 4. Create Order + OrderItems
      const order = await tx.order.create({
        data: {
          invoiceNo,
          channel: "POS",
          status: "DELIVERED",
          customerName: data.customerName || null,
          customerPhone: data.customerPhone || null,
          subtotal,
          discountType: data.discountType ?? null,
          discountValue: data.discountValue,
          discountAmount,
          vatAmount,
          total,
          paidAmount,
          changeAmount,
          paymentMethod: data.paymentMethod,
          paymentSplit:
            data.paymentMethod === "SPLIT" ? data.paymentSplit : undefined,
          note:
            [
              data.paymentRef ? `Ref: ${data.paymentRef}` : "",
              data.note || "",
            ]
              .filter(Boolean)
              .join(" | ") || null,
          adminUserId: session.sub,
          items: { create: preparedItems },
        },
        include: { items: true, adminUser: { select: { name: true } } },
      });

      // 5. Decrement stock & write InventoryLog entries
      for (const item of preparedItems) {
        await tx.productVariant.update({
          where: { id: item.variantId },
          data: { stock: { decrement: item.quantity } },
        });
        await tx.inventoryLog.create({
          data: {
            variantId: item.variantId,
            change: -item.quantity,
            reason: "POS_SALE",
            referenceId: order.invoiceNo,
            note: `POS Sale ${order.invoiceNo}`,
            adminUserId: session.sub,
          },
        });
      }

      const settings = await tx.storeSetting.findUnique({
        where: { id: "default" },
      });

      return {
        order,
        receiptFooter:
          settings?.receiptFooter ??
          "Thank you for shopping with DREEVV. Exchange within 7 days with receipt.",
      };
    });

    revalidateStorefront();
    return NextResponse.json(result, { status: 201 });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Failed to complete POS sale";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
