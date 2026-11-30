import "server-only";

import { mkdir, readFile, writeFile } from "fs/promises";
import path from "path";

import { readCloud, writeCloud } from "@/lib/cloud-state";

export type TrafficSnapshot = {
  total: number;
  days: Record<string, number>;
  paths: Record<string, number>;
};

const filePath = path.join(process.cwd(), "data", "traffic.json");

const empty: TrafficSnapshot = { total: 0, days: {}, paths: {} };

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
  return { total: snap.total, days, paths };
}

async function readSnapshot(): Promise<TrafficSnapshot> {
  const cloud = await readCloud<Partial<TrafficSnapshot>>("traffic");
  const parsed = cloud ?? (await readLocal());
  return trim({
    total: typeof parsed?.total === "number" ? parsed.total : 0,
    days: parsed?.days && typeof parsed.days === "object" ? parsed.days : {},
    paths: parsed?.paths && typeof parsed.paths === "object" ? parsed.paths : {},
  });
}

async function readLocal(): Promise<Partial<TrafficSnapshot> | null> {
  try {
    return JSON.parse(await readFile(filePath, "utf8")) as Partial<TrafficSnapshot>;
  } catch {
    return null;
  }
}

let queue: Promise<void> = Promise.resolve();

export function recordPageView(viewPath: string) {
  const safe = viewPath.startsWith("/") && !viewPath.startsWith("/admin") ? viewPath : "/";
  queue = queue
    .then(async () => {
      const snap = await readSnapshot();
      const day = trafficDayKey();
      snap.total += 1;
      snap.days[day] = (snap.days[day] ?? 0) + 1;
      snap.paths[safe] = (snap.paths[safe] ?? 0) + 1;
      const next = trim(snap);
      const saved = await writeCloud("traffic", next);
      if (!saved) {
        await mkdir(path.dirname(filePath), { recursive: true });
        await writeFile(filePath, `${JSON.stringify(next, null, 2)}\n`, "utf8");
      }
    })
    .catch(() => undefined);
  return queue;
}

export async function readTraffic() {
  return readSnapshot();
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
