import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/src/lib/prisma";
import { getAdminSession } from "@/src/lib/adminAuth";
import { revalidateStorefront } from "@/src/lib/revalidateStorefront";
import { getSafeErrorMessage } from "@/src/lib/safeApiError";

const posCheckoutSchema = z.object({
  items: z
    .array(
      z.object({
        variantId: z.string().min(1),
        quantity: z.coerce.number().int().min(1),
        itemDiscount: z.coerce.number().int().min(0).default(0),
        unitIds: z.array(z.string().min(1)).default([]),
      })
    )
    .min(1, "Cart cannot be empty"),
  customerName: z.string().trim().optional().nullable(),
  customerPhone: z.string().trim().optional().nullable(),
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
    const now = new Date();

    const result = await prisma.$transaction(async (tx) => {
      // 1. Load & validate stock + atomically lock/claim exact serialized ProductUnits
      const variantIds = Array.from(new Set(data.items.map((i) => i.variantId)));
      const dbVariants = await tx.productVariant.findMany({
        where: { id: { in: variantIds } },
        include: { product: true },
      });
      const variantMap = new Map(dbVariants.map((v) => [v.id, v]));

      const globalClaimedUnitIds = new Set<string>();
      let subtotal = 0;

      const preparedItems: {
        variantId: string;
        productName: string;
        variantLabel: string;
        barcode: string;
        unitIds: string[];
        unitBarcodes: string[];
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

        const uniqueRequestedIds = Array.from(new Set(reqItem.unitIds));
        if (uniqueRequestedIds.length > reqItem.quantity) {
          throw new Error(
            `Scanned unit count exceeds quantity for ${v.product.name}`
          );
        }
        for (const uid of uniqueRequestedIds) {
          if (globalClaimedUnitIds.has(uid)) {
            throw new Error("Duplicate serialized barcode detected in checkout");
          }
          globalClaimedUnitIds.add(uid);
        }

        const claimedUnitIds: string[] = [];
        const claimedBarcodes: string[] = [];

        // 1A. Atomically lock exact scanned serial units (prevents concurrent double-sell)
        if (uniqueRequestedIds.length > 0) {
          const matchingUnits = await tx.productUnit.findMany({
            where: {
              id: { in: uniqueRequestedIds },
              variantId: v.id,
              status: "AVAILABLE",
            },
            select: { id: true, barcode: true },
          });
          if (matchingUnits.length !== uniqueRequestedIds.length) {
            throw new Error(
              `One or more scanned serial units for ${v.product.name} are already sold or unavailable`
            );
          }

          const claimRes = await tx.productUnit.updateMany({
            where: {
              id: { in: uniqueRequestedIds },
              variantId: v.id,
              status: "AVAILABLE",
            },
            data: { status: "SOLD", soldAt: now },
          });
          if (claimRes.count !== uniqueRequestedIds.length) {
            throw new Error(
              `Concurrent sale conflict on ${v.product.name}; please rescan`
            );
          }

          for (const u of matchingUnits) {
            claimedUnitIds.push(u.id);
            claimedBarcodes.push(u.barcode);
          }
        }

        // 1B. Auto-claim oldest AVAILABLE serialized units for manually clicked quantities
        const remainingManualQty = reqItem.quantity - claimedUnitIds.length;
        if (remainingManualQty > 0) {
          const oldestUnits = await tx.productUnit.findMany({
            where: {
              variantId: v.id,
              status: "AVAILABLE",
              ...(claimedUnitIds.length > 0
                ? { id: { notIn: claimedUnitIds } }
                : {}),
            },
            orderBy: [{ serialNumber: "asc" }, { createdAt: "asc" }],
            take: remainingManualQty,
            select: { id: true, barcode: true },
          });

          if (oldestUnits.length > 0) {
            const idsToClaim = oldestUnits.map((u) => u.id);
            const autoClaimRes = await tx.productUnit.updateMany({
              where: {
                id: { in: idsToClaim },
                variantId: v.id,
                status: "AVAILABLE",
              },
              data: { status: "SOLD", soldAt: now },
            });
            if (autoClaimRes.count !== idsToClaim.length) {
              throw new Error(
                `Concurrent stock update on ${v.product.name}; please retry`
              );
            }
            for (const u of oldestUnits) {
              claimedUnitIds.push(u.id);
              claimedBarcodes.push(u.barcode);
            }
          }
        }

        // Server-side price calculation (never trust client totals)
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
          barcode: claimedBarcodes[0] ?? v.barcode,
          unitIds: claimedUnitIds,
          unitBarcodes: claimedBarcodes,
          quantity: reqItem.quantity,
          unitCost,
          unitPrice,
          lineTotal,
        });
      }

      // 2. Compute discount, VAT, total, paid & change strictly server-side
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
        const split = data.paymentSplit ?? {
          CASH: 0,
          BKASH: 0,
          NAGAD: 0,
          CARD: 0,
        };
        const splitSum = split.CASH + split.BKASH + split.NAGAD + split.CARD;
        if (splitSum < total) {
          throw new Error(
            `Split payment total (৳${splitSum}) is less than grand total (৳${total})`
          );
        }
        paidAmount = splitSum;
      } else if (data.paymentMethod === "CASH" && paidAmount <= 0) {
        // Empty cash field means exact total received
        paidAmount = total;
      } else if (paidAmount < total) {
        throw new Error(
          `Received amount (৳${paidAmount}) is less than total (৳${total})`
        );
      }

      const changeAmount = Math.max(0, paidAmount - total);

      // 3. Collision-proof sequential Invoice No: DRV-YYYYMMDD-001
      const datePrefix = `DRV-${formatDateKey(now)}-`;
      const lastOrder = await tx.order.findFirst({
        where: { invoiceNo: { startsWith: datePrefix } },
        orderBy: { invoiceNo: "desc" },
        select: { invoiceNo: true },
      });
      const lastSeq = lastOrder
        ? Number.parseInt(lastOrder.invoiceNo.slice(datePrefix.length), 10) || 0
        : 0;
      const invoiceNo = `${datePrefix}${String(lastSeq + 1).padStart(3, "0")}`;

      // 4. Create Order + OrderItems with exact unitBarcodes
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
          items: {
            create: preparedItems.map((pi) => ({
              variantId: pi.variantId,
              productName: pi.productName,
              variantLabel: pi.variantLabel,
              barcode: pi.barcode,
              unitBarcodes: pi.unitBarcodes,
              quantity: pi.quantity,
              unitCost: pi.unitCost,
              unitPrice: pi.unitPrice,
              lineTotal: pi.lineTotal,
            })),
          },
        },
        include: { items: true, adminUser: { select: { name: true } } },
      });

      // 5. Link claimed ProductUnits to Order/OrderItem, atomically decrement stock (stock >= qty), and write InventoryLog
      for (let i = 0; i < preparedItems.length; i++) {
        const item = preparedItems[i];
        const createdOrderItem = order.items[i];

        if (item.unitIds.length > 0) {
          await tx.productUnit.updateMany({
            where: { id: { in: item.unitIds } },
            data: {
              orderId: order.id,
              orderItemId: createdOrderItem?.id ?? null,
            },
          });
        }

        const stockUpdate = await tx.productVariant.updateMany({
          where: {
            id: item.variantId,
            stock: { gte: item.quantity },
          },
          data: { stock: { decrement: item.quantity } },
        });
        if (stockUpdate.count !== 1) {
          throw new Error(
            `Insufficient concurrent stock for ${item.productName}`
          );
        }

        await tx.inventoryLog.create({
          data: {
            variantId: item.variantId,
            change: -item.quantity,
            reason: "POS_SALE",
            referenceId: order.invoiceNo,
            note:
              item.unitBarcodes.length > 0
                ? `POS Sale ${order.invoiceNo} (${item.unitBarcodes.join(", ")})`
                : `POS Sale ${order.invoiceNo}`,
            adminUserId: session.sub,
          },
        });
      }

      const settings = await tx.storeSetting.findUnique({
        where: { id: "default" },
        select: { receiptFooter: true },
      });

      return {
        order,
        receiptFooter:
          settings?.receiptFooter?.trim() ||
          "Exchange within 7 days with receipt & original tag.",
      };
    }, { maxWait: 10000, timeout: 20000 });

    revalidateStorefront();
    return NextResponse.json(result, { status: 201 });
  } catch (err) {
    console.error("[api/admin/pos/checkout POST]", err);
    const message = getSafeErrorMessage(err, "Failed to complete POS sale");
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
