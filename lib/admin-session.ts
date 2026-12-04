import "server-only";

import { createHash, randomBytes } from "crypto";
import path from "path";
import { cookies } from "next/headers";

import { activePasswordHash } from "@/lib/admin-password";
import { mergeJson, readState } from "@/lib/cloud-state";

const COOKIE = "wowash_admin";
const MAX_AGE = 60 * 60 * 24 * 14;
const filePath = path.join(process.cwd(), "data", "sessions.json");

type SessionFile = { sessions: { hash: string; exp: number }[] };

function hashId(id: string) {
  return createHash("sha256").update(id).digest("hex");
}

function fresh(file: SessionFile | null): SessionFile {
  const now = Date.now();
  return { sessions: (file?.sessions ?? []).filter((session) => session.exp > now).slice(0, 8) };
}

async function updateSessions(mutate: (file: SessionFile) => SessionFile, done: (file: SessionFile) => boolean) {
  return mergeJson<SessionFile>({
    name: "sessions",
    filePath,
    fallback: { sessions: [] },
    mutate: (current) => mutate(fresh(current)),
    done,
  });
}

export async function isAdmin() {
  if (!(await activePasswordHash())) return false;
  const jar = await cookies();
  const value = jar.get(COOKIE)?.value ?? "";
  if (!/^[a-f0-9]{64}$/.test(value)) return false;
  const stored = await readState<SessionFile>("sessions", filePath);
  return fresh(stored).sessions.some((session) => session.hash === hashId(value));
}

export async function setAdminSession() {
  const id = randomBytes(32).toString("hex");
  const hash = hashId(id);
  const exp = Date.now() + MAX_AGE * 1000;
  const saved = await updateSessions(
    (file) => ({ sessions: [{ hash, exp }, ...file.sessions].slice(0, 8) }),
    (file) => file.sessions.some((session) => session.hash === hash),
  );
  if (!saved) return false;
  const jar = await cookies();
  jar.set(COOKIE, id, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: MAX_AGE,
  });
  return true;
}

export async function clearAdminSession() {
  const jar = await cookies();
  const value = jar.get(COOKIE)?.value ?? "";
  if (/^[a-f0-9]{64}$/.test(value)) {
    const hash = hashId(value);
    await updateSessions(
      (file) => ({ sessions: file.sessions.filter((session) => session.hash !== hash) }),
      (file) => !file.sessions.some((session) => session.hash === hash),
    );
  }
  jar.delete(COOKIE);
}

export async function clearAllSessions() {
  await updateSessions(
    () => ({ sessions: [] }),
    (file) => file.sessions.length === 0,
  );
}
