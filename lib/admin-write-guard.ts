import "server-only";

import { clientIp, guardLimits, ipHash } from "@/lib/rate-limit";
import { ADMIN_WRITE_BURST, ADMIN_WRITE_HOUR } from "@/lib/limits";

/** Stops rapid admin saves from exhausting Vercel invocations and Supabase writes. */
export async function allowAdminWrite() {
  const hash = ipHash(await clientIp());
  return guardLimits([
    { key: `admin-burst:${hash}`, limit: ADMIN_WRITE_BURST.limit, windowMs: ADMIN_WRITE_BURST.windowMs },
    { key: `admin-hour:${hash}`, limit: ADMIN_WRITE_HOUR.limit, windowMs: ADMIN_WRITE_HOUR.windowMs },
  ]);
}

export const adminWriteBusy = "Za dużo zapisów naraz. Odczekaj chwilę i spróbuj ponownie.";
