import "server-only";

import { readFile } from "fs/promises";
import path from "path";

import { cloudConfigured, loadCloud, mergeJson } from "@/lib/cloud-state";

export type TrafficSnapshot = {
  total: number;
  days: Record<string, number>;
  paths: Record<string, number>;
  ops: string[];
  seen: Record<string, number>;
};

const filePath = path.join(process.cwd(), "data", "traffic.json");

const empty: TrafficSnapshot = { total: 0, days: {}, paths: {}, ops: [], seen: {} };

function warsawDay(date = new Date()) {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Europe/Warsaw",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(date);
}

export function trafficDayKey(date = new Date()) {
  return warsawDay(date);
}

function trim(snap: TrafficSnapshot): TrafficSnapshot {
  const days = Object.fromEntries(Object.entries(snap.days).sort(([a], [b]) => b.localeCompare(a)).slice(0, 45));
  const paths = Object.fromEntries(Object.entries(snap.paths).sort((a, b) => b[1] - a[1]).slice(0, 30));
  const seen = Object.fromEntries(
    Object.entries(snap.seen ?? {})
      .filter((entry): entry is [string, number] => typeof entry[1] === "number")
      .sort((a, b) => b[1] - a[1])
      .slice(0, 150),
  );
  return {
    total: snap.total,
    days,
    paths,
    ops: (snap.ops ?? []).filter((item) => typeof item === "string").slice(0, 40),
    seen,
  };
}

function snapshotFrom(parsed: Partial<TrafficSnapshot> | null): TrafficSnapshot {
  return trim({
    total: typeof parsed?.total === "number" ? parsed.total : 0,
    days: parsed?.days && typeof parsed.days === "object" ? parsed.days : {},
    paths: parsed?.paths && typeof parsed.paths === "object" ? parsed.paths : {},
    ops: Array.isArray(parsed?.ops) ? parsed.ops.filter((item): item is string => typeof item === "string") : [],
    seen: parsed?.seen && typeof parsed.seen === "object" ? (parsed.seen as Record<string, number>) : {},
  });
}

export async function readTraffic(): Promise<{ ok: true; data: TrafficSnapshot } | { ok: false }> {
  if (cloudConfigured()) {
    const cloud = await loadCloud<Partial<TrafficSnapshot>>("traffic");
    if (!cloud.ok) return { ok: false };
    return { ok: true, data: snapshotFrom(cloud.value) };
  }
  return { ok: true, data: snapshotFrom(await readLocal()) };
}

async function readLocal(): Promise<Partial<TrafficSnapshot> | null> {
  try {
    return JSON.parse(await readFile(filePath, "utf8")) as Partial<TrafficSnapshot>;
  } catch {
    return null;
  }
}

export async function recordPageView(viewPath: string, visitor: string) {
  const safe = viewPath.startsWith("/") && !viewPath.startsWith("/admin") ? viewPath : "/";
  const op = `${visitor}:${Date.now().toString(36)}`;
  const now = Date.now();
  await mergeJson<TrafficSnapshot>({
    name: "traffic",
    filePath,
    fallback: empty,
    mutate: (current) => {
      const snap = trim({ ...empty, ...current });
      if (snap.ops.includes(op)) return snap;
      if ((snap.seen[visitor] ?? 0) > now - 30_000) return snap;
      snap.total += 1;
      const day = trafficDayKey();
      snap.days[day] = (snap.days[day] ?? 0) + 1;
      snap.paths[safe] = (snap.paths[safe] ?? 0) + 1;
      snap.ops = [op, ...snap.ops];
      snap.seen[visitor] = now;
      return trim(snap);
    },
    done: (current) => (current.ops ?? []).includes(op) || (current.seen?.[visitor] ?? 0) > now - 30_000,
  }).catch(() => false);
}

export function viewsOn(days: Record<string, number>, count: number) {
  const rows: { key: string; label: string; value: number }[] = [];
  const now = new Date();
  for (let offset = count - 1; offset >= 0; offset -= 1) {
    const date = new Date(now);
    date.setDate(now.getDate() - offset);
    const key = trafficDayKey(date);
    const [, month, day] = key.split("-");
    rows.push({ key, label: `${day}.${month}`, value: days[key] ?? 0 });
  }
  return rows;
}
