import "server-only";

import { randomBytes, scrypt, timingSafeEqual, createHash } from "crypto";
import { promisify } from "util";

import { readCloud, writeCloud } from "@/lib/cloud-state";

const scryptAsync = promisify(scrypt);
const SCRYPT_KEY = 32;

type PasswordFile = { hash?: unknown };

function sha256(value: string) {
  return createHash("sha256").update(value).digest("hex");
}

function same(left: Buffer, right: Buffer) {
  if (left.length !== right.length) return false;
  return timingSafeEqual(left, right);
}

function envPassword() {
  const fromEnv = process.env.ADMIN_PASSWORD?.trim();
  if (fromEnv) return fromEnv;
  if (process.env.NODE_ENV === "production") return "";
  return "wowash-podglad";
}

async function hashPassword(plain: string) {
  const salt = randomBytes(16);
  const key = (await scryptAsync(plain, salt, SCRYPT_KEY)) as Buffer;
  return `scrypt$${salt.toString("hex")}$${key.toString("hex")}`;
}

async function verifyScrypt(plain: string, stored: string) {
  const [, saltHex, keyHex] = stored.split("$");
  if (!saltHex || !keyHex || saltHex.length !== 32 || keyHex.length !== SCRYPT_KEY * 2) return false;
  const salt = Buffer.from(saltHex, "hex");
  const expected = Buffer.from(keyHex, "hex");
  const key = (await scryptAsync(plain, salt, expected.length)) as Buffer;
  return same(key, expected);
}

async function storedHash() {
  const stored = await readCloud<PasswordFile>("admin");
  if (!stored || typeof stored.hash !== "string") return "";
  if (stored.hash.startsWith("scrypt$") || /^[a-f0-9]{64}$/.test(stored.hash)) return stored.hash;
  return "";
}

export async function activePasswordHash() {
  const stored = await storedHash();
  if (stored) return stored;
  return envPassword() ? "env" : "";
}

export async function passwordMatches(plain: string) {
  const stored = await storedHash();
  if (stored.startsWith("scrypt$")) return verifyScrypt(plain, stored);
  const expected = stored || (envPassword() ? sha256(envPassword()) : "");
  if (!expected) return false;
  return same(Buffer.from(sha256(plain)), Buffer.from(expected));
}

export async function storePassword(plain: string) {
  const hash = await hashPassword(plain);
  const saved = await writeCloud("admin", { hash });
  return saved ? hash : null;
}
