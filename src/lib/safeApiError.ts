const INTERNAL_ERROR_PATTERNS = [
  /PrismaClient/i,
  /Invalid `prisma\./i,
  /Can't reach database/i,
  /ECONNREFUSED/i,
  /ETIMEDOUT/i,
  /\bP20\d{2}\b/,
  /Unique constraint failed/i,
  /Foreign key constraint/i,
  /\n\s+at\s+/,
];

/**
 * Prevents Prisma/internal stack details from leaking in API JSON responses
 * while preserving intentional user-facing domain validation errors.
 */
export function getSafeErrorMessage(err: unknown, fallback: string): string {
  if (!(err instanceof Error)) return fallback;
  const msg = err.message.trim();
  if (!msg) return fallback;
  if (INTERNAL_ERROR_PATTERNS.some((pattern) => pattern.test(msg))) {
    return fallback;
  }
  return msg.length > 240 ? fallback : msg;
}
