import "server-only";

import { createHash, randomBytes } from "crypto";
import path from "path";
import { headers } from "next/headers";

import { mergeJson, readState } from "@/lib/cloud-state";

type LimitEvent = { k: string; t: number; id?: string };
type LimitFile = { events: LimitEvent[] };

const filePath = path.join(process.cwd(), "data", "limits.json");
const memory = new Map<string, number[]>();

export async function clientIp() {
  const headerList = await headers();
  const forwarded = headerList.get("x-forwarded-for");
  if (forwarded) return forwarded.split(",")[0]?.trim() || "local";
  return headerList.get("x-real-ip")?.trim() || "local";
}

export function ipHash(ip: string) {
  return createHash("sha256").update(`wowash-ip:${ip}`).digest("hex").slice(0, 20);
}

function fresh(events: LimitEvent[], key: string, windowMs: number, now: number) {
  return events.filter((event) => event.k === key && now - event.t < windowMs);
}

export function remember(key: string, limit: number, windowMs: number) {
  const now = Date.now();
  const stamps = (memory.get(key) ?? []).filter((stamp) => now - stamp < windowMs);
  if (stamps.length >= limit) {
    memory.set(key, stamps);
    return false;
  }
  stamps.push(now);
  memory.set(key, stamps);
  return true;
}

export async function blocked(key: string, limit: number, windowMs: number) {
  const now = Date.now();
  const stored = await readState<LimitFile>("limits", filePath);
  if (!stored) {
    const stamps = (memory.get(key) ?? []).filter((stamp) => now - stamp < windowMs);
    return stamps.length >= limit;
  }
  return fresh(stored.events ?? [], key, windowMs, now).length >= limit;
}

export async function mark(key: string) {
  const now = Date.now();
  const id = randomBytes(4).toString("hex");
  const saved = await mergeJson<LimitFile>({
    name: "limits",
    filePath,
    fallback: { events: [] },
    mutate: (current) => {
      const events = (current.events ?? []).filter((event) => now - event.t < 60 * 60 * 1000 && event.k !== id);
      events.push({ k: key, t: now, id });
      return { events };
    },
    done: (current) => current.events.some((event) => event.id === id),
  });
  if (!saved) remember(key, 100, 60 * 60 * 1000);
}

export async function guardLimits(checks: { key: string; limit: number; windowMs: number }[]) {
  const now = Date.now();
  const id = randomBytes(4).toString("hex");
  let allowed = false;
  const saved = await mergeJson<LimitFile>({
    name: "limits",
    filePath,
    fallback: { events: [] },
    mutate: (current) => {
      const events = (current.events ?? []).filter((event) => now - event.t < 60 * 60 * 1000);
      allowed = checks.every((check) => fresh(events, check.key, check.windowMs, now).length < check.limit);
      if (!allowed) return { events };
      return { events: [...events, ...checks.map((check) => ({ k: check.key, t: now, id }))] };
    },
    done: (current) => !allowed || current.events.some((event) => event.id === id),
  });
  if (!saved) return checks.every((check) => remember(check.key, check.limit, check.windowMs));
  return allowed;
}

export async function clearMarks(key: string) {
  const now = Date.now();
  memory.delete(key);
  await mergeJson<LimitFile>({
    name: "limits",
    filePath,
    fallback: { events: [] },
    mutate: (current) => ({
      events: (current.events ?? []).filter((event) => event.k !== key && now - event.t < 60 * 60 * 1000),
    }),
    done: (current) => !current.events.some((event) => event.k === key),
  });
}
