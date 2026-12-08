import { NextResponse } from "next/server";
import { prisma } from "@/src/lib/prisma";
import { getAdminSession } from "@/src/lib/adminAuth";

export async function GET(request: Request) {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const fromParam = searchParams.get("from");
  const toParam = searchParams.get("to");
  const channel = searchParams.get("channel");

  const now = new Date();
  const fromDate = fromParam
    ? new Date(`${fromParam}T00:00:00.000Z`)
    : new Date(now.getFullYear(), now.getMonth(), now.getDate() - 30);
  const toDate = toParam
    ? new Date(`${toParam}T23:59:59.999Z`)
    : new Date(now.getFullYear(), now.getMonth(), now.getDate(), 23, 59, 59, 999);

  const [orders, allVariants] = await Promise.all([
    prisma.order.findMany({
      where: {
        createdAt: { gte: fromDate, lte: toDate },
        status: { notIn: ["CANCELLED", "RETURNED"] },
        ...(channel === "POS" || channel === "ONLINE" ? { channel } : {}),
      },
      include: {
        items: {
          include: {
            variant: {
              include: {
                product: {
                  include: { category: { select: { name: true } } },
                },
              },
            },
          },
        },
      },
    }),
    prisma.productVariant.findMany({
      where: { isActive: true },
      include: {
        product: {
          include: { category: { select: { name: true } } },
        },
      },
    }),
  ]);

  let grossSales = 0;
  let totalDiscounts = 0;
  let netRevenue = 0;
  let totalCogs = 0;

  const paymentBreakdown: Record<string, number> = {
    CASH: 0,
    BKASH: 0,
    NAGAD: 0,
    CARD: 0,
    COD: 0,
  };

  const categoryMap = new Map<string, { units: number; revenue: number }>();
  const variantSalesMap = new Map<
    string,
    {
      variantId: string;
      productName: string;
      variantLabel: string;
      sku: string;
      units: number;
      revenue: number;
    }
  >();
  const batchSalesMap = new Map<
    string,
    { unitsSold: number; revenue: number; cogs: number }
  >();

  for (const order of orders) {
    grossSales += order.subtotal;
    totalDiscounts += order.discountAmount;
    netRevenue += order.total;

    if (order.paymentMethod === "SPLIT" && order.paymentSplit) {
      const split = order.paymentSplit as Record<string, number>;
      for (const k of ["CASH", "BKASH", "NAGAD", "CARD"]) {
        paymentBreakdown[k] = (paymentBreakdown[k] ?? 0) + (Number(split[k]) || 0);
      }
    } else {
      paymentBreakdown[order.paymentMethod] =
        (paymentBreakdown[order.paymentMethod] ?? 0) + order.total;
    }

    for (const item of order.items) {
      const netQty = Math.max(0, item.quantity - item.returnedQty);
      if (netQty === 0) continue;

      const itemRev = item.unitPrice * netQty;
      const itemCogs = item.unitCost * netQty;
      totalCogs += itemCogs;

      const catName = item.variant.product.category.name;
      const prevCat = categoryMap.get(catName) ?? { units: 0, revenue: 0 };
      categoryMap.set(catName, {
        units: prevCat.units + netQty,
        revenue: prevCat.revenue + itemRev,
      });

      const prevVar = variantSalesMap.get(item.variantId) ?? {
        variantId: item.variantId,
        productName: item.productName,
        variantLabel: item.variantLabel,
        sku: item.variant.sku,
        units: 0,
        revenue: 0,
      };
      variantSalesMap.set(item.variantId, {
        ...prevVar,
        units: prevVar.units + netQty,
        revenue: prevVar.revenue + itemRev,
      });

      const batch =
        item.variant.batchCode || item.variant.product.batchCode || "UNASSIGNED";
      const prevBatch = batchSalesMap.get(batch) ?? {
        unitsSold: 0,
        revenue: 0,
        cogs: 0,
      };
      batchSalesMap.set(batch, {
        unitsSold: prevBatch.unitsSold + netQty,
        revenue: prevBatch.revenue + itemRev,
        cogs: prevBatch.cogs + itemCogs,
      });
    }
  }

  const netProfit = netRevenue - totalCogs;
  const profitMarginPct =
    netRevenue > 0 ? Math.round((netProfit / netRevenue) * 100) : 0;

  // Dead Stock: active in-stock variants with 0 sales in period
  const deadStock = allVariants
    .filter((v) => v.stock > 0 && !variantSalesMap.has(v.id))
    .map((v) => ({
      id: v.id,
      productName: v.product.name,
      variantLabel:
        [v.option1Value, v.option2Value].filter(Boolean).join(" / ") ||
        "Default",
      sku: v.sku,
      stock: v.stock,
      costValue: v.stock * (v.costPrice ?? v.product.costPrice),
    }))
    .slice(0, 30);

  // Batch / Lot Report combining remaining stock + sales
  const batchInventoryMap = new Map<
    string,
    { unitsRemaining: number; remainingCostValue: number }
  >();
  for (const v of allVariants) {
    const batch = v.batchCode || v.product.batchCode || "UNASSIGNED";
    const prev = batchInventoryMap.get(batch) ?? {
      unitsRemaining: 0,
      remainingCostValue: 0,
    };
    const effCost = v.costPrice ?? v.product.costPrice;
    batchInventoryMap.set(batch, {
      unitsRemaining: prev.unitsRemaining + v.stock,
      remainingCostValue: prev.remainingCostValue + v.stock * effCost,
    });
  }

  const allBatchKeys = new Set([
    ...batchInventoryMap.keys(),
    ...batchSalesMap.keys(),
  ]);
  const batchReport = Array.from(allBatchKeys).map((batchCode) => {
    const inv = batchInventoryMap.get(batchCode) ?? {
      unitsRemaining: 0,
      remainingCostValue: 0,
    };
    const sales = batchSalesMap.get(batchCode) ?? {
      unitsSold: 0,
      revenue: 0,
      cogs: 0,
    };
    return {
      batchCode,
      unitsRemaining: inv.unitsRemaining,
      remainingCostValue: inv.remainingCostValue,
      unitsSold: sales.unitsSold,
      revenue: sales.revenue,
      profit: sales.revenue - sales.cogs,
    };
  });

  return NextResponse.json({
    summary: {
      orderCount: orders.length,
      grossSales,
      totalDiscounts,
      netRevenue,
      totalCogs,
      netProfit,
      profitMarginPct,
    },
    paymentBreakdown,
    categorySales: Array.from(categoryMap.entries())
      .map(([category, stats]) => ({ category, ...stats }))
      .sort((a, b) => b.revenue - a.revenue),
    topVariants: Array.from(variantSalesMap.values())
      .sort((a, b) => b.units - a.units)
      .slice(0, 15),
    deadStock,
    batchReport,
    inventoryExport: allVariants.map((v) => ({
      sku: v.sku,
      barcode: v.barcode,
      product: v.product.name,
      variant: [v.option1Value, v.option2Value].filter(Boolean).join(" / "),
      batchCode: v.batchCode || v.product.batchCode || "",
      stock: v.stock,
      unitCost: v.costPrice ?? v.product.costPrice,
      stockCostValue: v.stock * (v.costPrice ?? v.product.costPrice),
    })),
  });
}
