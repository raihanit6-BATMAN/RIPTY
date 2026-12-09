import { NextResponse } from "next/server";
import { prisma } from "@/src/lib/prisma";
import { getAdminSession } from "@/src/lib/adminAuth";

export async function GET(request: Request) {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const q = searchParams.get("q")?.trim();
  const channel = searchParams.get("channel")?.trim();
  const status = searchParams.get("status")?.trim();

  // If staff scan a returned product's unique serial barcode, find the exact order where that unit was sold
  let unitOrderIds: string[] = [];
  if (q) {
    const matchedUnits = await prisma.productUnit.findMany({
      where: {
        barcode: { contains: q, mode: "insensitive" },
        orderId: { not: null },
      },
      select: { orderId: true },
      take: 25,
    });
    unitOrderIds = matchedUnits
      .map((u) => u.orderId)
      .filter((id): id is string => Boolean(id));
  }

  const [orders, settings] = await Promise.all([
    prisma.order.findMany({
      where: {
        ...(q
          ? {
              OR: [
                { invoiceNo: { contains: q, mode: "insensitive" } },
                { customerPhone: { contains: q, mode: "insensitive" } },
                { customerName: { contains: q, mode: "insensitive" } },
                ...(unitOrderIds.length > 0
                  ? [{ id: { in: unitOrderIds } }]
                  : []),
              ],
            }
          : {}),
        ...(channel === "POS" || channel === "ONLINE" ? { channel } : {}),
        ...(status &&
        [
          "PENDING",
          "CONFIRMED",
          "PACKED",
          "SHIPPED",
          "DELIVERED",
          "RETURNED",
          "CANCELLED",
        ].includes(status)
          ? { status: status as never }
          : {}),
      },
      include: {
        items: true,
        adminUser: { select: { name: true } },
      },
      orderBy: { createdAt: "desc" },
      take: 100,
    }),
    prisma.storeSetting.findUnique({ where: { id: "default" } }),
  ]);

  return NextResponse.json({
    orders,
    receiptFooter:
      settings?.receiptFooter ??
      "Thank you for shopping with DREEVV. Exchange within 7 days with receipt.",
  });
}
