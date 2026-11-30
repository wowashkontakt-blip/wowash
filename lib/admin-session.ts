import "server-only";

import { timingSafeEqual } from "crypto";
import { cookies } from "next/headers";

import { activePasswordHash, sessionToken } from "@/lib/admin-password";

const COOKIE = "wowash_admin";

function same(left: string, right: string) {
  const a = Buffer.from(left);
  const b = Buffer.from(right);
  if (a.length !== b.length) return false;
  return timingSafeEqual(a, b);
}

export async function isAdmin() {
  const hash = await activePasswordHash();
  if (!hash) return false;
  const jar = await cookies();
  const value = jar.get(COOKIE)?.value ?? "";
  return same(value, sessionToken(hash));
}

export async function setAdminSession() {
  const hash = await activePasswordHash();
  if (!hash) return;
  const jar = await cookies();
  jar.set(COOKIE, sessionToken(hash), {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 24 * 14,
  });
}

export async function clearAdminSession() {
  const jar = await cookies();
  jar.delete(COOKIE);
}
