import "server-only";

import { createHash, randomBytes, timingSafeEqual } from "crypto";

import { readCloud, writeCloud } from "@/lib/cloud-state";
import { site } from "@/lib/site";

type PasswordFile = { hash?: unknown };

function sha256(value: string) {
  return createHash("sha256").update(value).digest("hex");
}

function same(left: string, right: string) {
  const a = Buffer.from(left);
  const b = Buffer.from(right);
  if (a.length !== b.length) return false;
  return timingSafeEqual(a, b);
}

function envPassword() {
  const fromEnv = process.env.ADMIN_PASSWORD?.trim();
  if (fromEnv) return fromEnv;
  if (process.env.NODE_ENV === "production") return "";
  return "wowash-podglad";
}

export async function activePasswordHash() {
  const stored = await readCloud<PasswordFile>("admin");
  if (stored && typeof stored.hash === "string" && stored.hash.length === 64) return stored.hash;
  const plain = envPassword();
  if (!plain) return "";
  return sha256(plain);
}

export async function passwordMatches(plain: string) {
  const expected = await activePasswordHash();
  if (!expected) return false;
  return same(sha256(plain), expected);
}

export function sessionToken(hash: string) {
  return sha256(`wowash-admin:${hash}`);
}

export async function storePassword(plain: string) {
  const hash = sha256(plain);
  const saved = await writeCloud("admin", { hash });
  return saved ? hash : null;
}

export function newPassword() {
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789";
  const bytes = randomBytes(12);
  return Array.from(bytes, (byte) => alphabet[byte % alphabet.length]).join("");
}

function fromAddress() {
  const from = process.env.MAIL_FROM?.trim() ?? "";
  if (from && !from.includes("twoja-domena")) return from;
  return "WoWash <onboarding@resend.dev>";
}

export async function emailPassword(plain: string) {
  const key = process.env.RESEND_API_KEY?.trim();
  if (!key) return { ok: false as const, message: "Brak klucza Resend." };

  const response = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${key}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      from: fromAddress(),
      to: [site.email],
      subject: "Nowe hasło do panelu WoWash",
      text: `Dzień dobry,\n\nhasło do panelu WoWash zostało zmienione.\n\nNowe hasło: ${plain}\n\nWejście: ${process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/$/, "") || "https://wowash-seven.vercel.app"}/admin\n\nWoWash`,
    }),
  });

  if (!response.ok) {
    return { ok: false as const, message: "Resend nie przyjął wiadomości. Hasło nie zostało zmienione." };
  }
  return { ok: true as const, message: `Nowe hasło poszło na ${site.email}.` };
}
