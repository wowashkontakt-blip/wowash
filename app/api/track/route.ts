import { recordPageView } from "@/lib/traffic-store";

export const dynamic = "force-dynamic";

function cleanPath(value: unknown) {
  if (typeof value !== "string") return null;
  const path = value.split("?")[0]?.split("#")[0] ?? "";
  if (!path.startsWith("/") || path.startsWith("//") || path.includes("..")) return null;
  if (path.startsWith("/admin") || path.startsWith("/api")) return null;
  if (path.length > 80) return null;
  return path;
}

export async function POST(request: Request) {
  const ua = request.headers.get("user-agent") ?? "";
  if (/bot|crawler|spider|preview|headless/i.test(ua)) {
    return new Response(null, { status: 204 });
  }

  let viewPath = "/";
  try {
    const body = (await request.json()) as { path?: unknown };
    viewPath = cleanPath(body.path) ?? "/";
  } catch {
    viewPath = "/";
  }

  await recordPageView(viewPath);
  return new Response(null, { status: 204 });
}
