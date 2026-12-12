/**
 * Caps sized for Vercel serverless:
 * - request body ~4.5 MB hard limit
 * - hobby/pro duration budgets
 * - Supabase storage / Nominatim courtesy
 */

/** Keep under Vercel’s ~4.5 MB body ceiling. */
export const ACTION_BODY_MAX = 3_500_000;

/** Per-image after browser compress — never read larger into memory on the server. */
export const IMAGE_BYTES_MAX = 1_200_000;

/** New binary uploads in one admin/public request (URLs of existing photos do not count). */
export const NEW_UPLOADS_MAX = 3;

export const REALIZATION_PHOTOS_MAX = 8;
export const HERO_SLIDES_MAX = 8;
/** Public quote form — keep total under ACTION_BODY_MAX. */
export const QUOTE_PHOTOS_MAX = 3;
export const TOWNS_MAX = 24;

/** Fresh Nominatim lookups per „Zapisz stronę” — each can take >1s. */
export const GEOCODE_PER_SAVE_MAX = 2;

export const ADMIN_WRITE_BURST = { limit: 10, windowMs: 60_000 } as const;
export const ADMIN_WRITE_HOUR = { limit: 60, windowMs: 60 * 60_000 } as const;

export const QUOTE_LIMITS = {
  ip: { limit: 5, windowMs: 10 * 60_000 },
  mail: { limit: 3, windowMs: 10 * 60_000 },
  all: { limit: 30, windowMs: 60 * 60_000 },
} as const;

export const TRACK_LIMITS = {
  ip: { limit: 40, windowMs: 60 * 60_000 },
  all: { limit: 400, windowMs: 60 * 60_000 },
} as const;

export function uploadsWithinBudget(files: readonly { size: number }[], maxCount = NEW_UPLOADS_MAX) {
  if (files.length > maxCount) return false;
  let total = 0;
  for (const file of files) {
    if (file.size <= 0 || file.size > IMAGE_BYTES_MAX) return false;
    total += file.size;
    if (total > ACTION_BODY_MAX) return false;
  }
  return true;
}

export function imageFilesFrom(formData: FormData, key = "photos") {
  return formData
    .getAll(key)
    .filter((value): value is File => value instanceof File && value.size > 0);
}
