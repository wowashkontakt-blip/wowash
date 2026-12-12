import { createHash } from "crypto";

import { TRACK_LIMITS } from "@/lib/limits";
import { remember } from "@/lib/rate-limit";
import { recordPageView } from "@/lib/traffic-store";

export const dynamic = "force-dynamic";
export const maxDuration = 10;

function cleanPath(value: unknown) {
  if (typeof value !== "string") return null;
  const path = value.split("?")[0]?.split("#")[0] ?? "";
  if (!path.startsWith("/") || path.startsWith("//") || path.includes("..")) return null;
  if (path.startsWith("/admin") || path.startsWith("/api")) return null;
  if (path.length > 80) return null;
  return path;
}

const recent = new Map<string, number>();

export async function POST(request: Request) {
  const ua = request.headers.get("user-agent") ?? "";
  if (/bot|crawler|spider|preview|headless/i.test(ua)) {
    return new Response(null, { status: 204 });
  }
  const origin = request.headers.get("origin");
  const host = request.headers.get("host");
  if (origin && host) {
    try {
      if (new URL(origin).host !== host) return new Response(null, { status: 204 });
    } catch {
      return new Response(null, { status: 204 });
    }
  }

  let viewPath = "/";
  try {
    const body = (await request.json()) as { path?: unknown };
    if (body.path != null && !cleanPath(body.path)) return new Response(null, { status: 204 });
    viewPath = cleanPath(body.path) ?? "/";
  } catch {
    viewPath = "/";
  }

  const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
  const visitor = createHash("sha256").update(`wowash-ip:${ip}`).digest("hex").slice(0, 20);
  const now = Date.now();
  if (recent.size > 500) recent.clear();
  if ((recent.get(visitor) ?? 0) > now - 30_000) return new Response(null, { status: 204 });

  // In-memory caps protect Supabase/Vercel when many tabs hit /api/track.
  if (!remember(`track-ip:${visitor}`, TRACK_LIMITS.ip.limit, TRACK_LIMITS.ip.windowMs)) {
    return new Response(null, { status: 204 });
  }
  if (!remember("track-all", TRACK_LIMITS.all.limit, TRACK_LIMITS.all.windowMs)) {
    return new Response(null, { status: 204 });
  }

  recent.set(visitor, now);
  await recordPageView(viewPath, visitor);
  return new Response(null, { status: 204 });
}
