import type { Prisma } from "@prisma/client";

type TxClient = Prisma.TransactionClient;

/**
 * Formats a globally unique numeric Code-128C serialized barcode:
 * e.g. prefix "260142" + serial 1 -> "260142001" (9 digits)
 * Automatically expands to 4+ digits when serial >= 1000 (e.g. "2601421000").
 */
export function formatSerialBarcode(prefix: string, serialNumber: number): string {
  const width = serialNumber >= 1000 ? String(serialNumber).length : 3;
  return `${prefix}${String(serialNumber).padStart(width, "0")}`;
}

/**
 * Generates a globally unique 6-digit numeric prefix starting with current 2-digit year
 * (e.g. "260142"). Checks both ProductVariant.barcodePrefix and existing prefixes in memory.
 */
export async function generateUniqueBarcodePrefix(
  tx: TxClient,
  reservedPrefixes?: Set<string>
): Promise<string> {
  const yy = String(new Date().getFullYear()).slice(-2);

  for (let attempt = 0; attempt < 60; attempt++) {
    const suffix = String(Math.floor(1000 + Math.random() * 9000));
    const candidate = `${yy}${suffix}`;
    if (reservedPrefixes?.has(candidate)) continue;

    const existing = await tx.productVariant.findFirst({
      where: { barcodePrefix: candidate },
      select: { id: true },
    });
    if (!existing) {
      reservedPrefixes?.add(candidate);
      return candidate;
    }
  }

  // Fallback to 7-digit prefix if 6-digit space ever gets crowded
  for (let attempt = 0; attempt < 60; attempt++) {
    const suffix = String(Math.floor(10000 + Math.random() * 90000));
    const candidate = `${yy}${suffix}`;
    if (reservedPrefixes?.has(candidate)) continue;

    const existing = await tx.productVariant.findFirst({
      where: { barcodePrefix: candidate },
      select: { id: true },
    });
    if (!existing) {
      reservedPrefixes?.add(candidate);
      return candidate;
    }
  }

  throw new Error("Could not allocate a unique barcode prefix");
}

/**
 * Ensures a variant has a unique numeric barcodePrefix, mints `count` brand-new
 * sequential AVAILABLE ProductUnit rows starting from `variant.nextSerial`, and
 * monotonically advances `variant.nextSerial` (never reusing old serial numbers).
 */
export async function mintUnitsForVariant(
  tx: TxClient,
  variantId: string,
  count: number,
  reservedPrefixes?: Set<string>
): Promise<{
  prefix: string;
  createdBarcodes: string[];
}> {
  if (count <= 0) {
    const current = await tx.productVariant.findUnique({
      where: { id: variantId },
      select: { barcodePrefix: true },
    });
    let prefix = current?.barcodePrefix ?? null;
    if (!prefix) {
      prefix = await generateUniqueBarcodePrefix(tx, reservedPrefixes);
      await tx.productVariant.update({
        where: { id: variantId },
        data: { barcodePrefix: prefix },
      });
    }
    return { prefix, createdBarcodes: [] };
  }

  const variant = await tx.productVariant.findUnique({
    where: { id: variantId },
    select: { id: true, barcodePrefix: true, nextSerial: true },
  });
  if (!variant) {
    throw new Error("Variant not found while minting serial units");
  }

  let prefix = variant.barcodePrefix;
  if (!prefix) {
    prefix = await generateUniqueBarcodePrefix(tx, reservedPrefixes);
  }

  const startSerial = Math.max(1, variant.nextSerial);
  const rows: {
    variantId: string;
    serialNumber: number;
    barcode: string;
    status: string;
  }[] = [];

  for (let i = 0; i < count; i++) {
    const serialNumber = startSerial + i;
    rows.push({
      variantId: variant.id,
      serialNumber,
      barcode: formatSerialBarcode(prefix, serialNumber),
      status: "AVAILABLE",
    });
  }

  await tx.productVariant.update({
    where: { id: variant.id },
    data: {
      barcodePrefix: prefix,
      nextSerial: startSerial + count,
    },
  });

  await tx.productUnit.createMany({ data: rows });

  return {
    prefix,
    createdBarcodes: rows.map((r) => r.barcode),
  };
}

/**
 * Marks the `count` newest AVAILABLE ProductUnit rows for a variant as REMOVED.
 * Preserves full audit trail and NEVER deletes SOLD unit records.
 */
export async function removeAvailableUnits(
  tx: TxClient,
  variantId: string,
  count: number
): Promise<number> {
  if (count <= 0) return 0;

  const newestAvailable = await tx.productUnit.findMany({
    where: { variantId, status: "AVAILABLE" },
    orderBy: [{ serialNumber: "desc" }, { createdAt: "desc" }],
    take: count,
    select: { id: true },
  });

  if (newestAvailable.length === 0) return 0;

  const res = await tx.productUnit.updateMany({
    where: {
      id: { in: newestAvailable.map((u) => u.id) },
      status: "AVAILABLE",
    },
    data: { status: "REMOVED" },
  });

  return res.count;
}
