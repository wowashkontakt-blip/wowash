import "server-only";

import { randomBytes } from "crypto";
import { mkdir, readFile, writeFile } from "fs/promises";
import path from "path";

import { quotesStayLocal, signQuotePhoto, uploadQuotePhoto } from "@/lib/cloud-state";
import { imageKind } from "@/lib/image-bytes";
import { IMAGE_BYTES_MAX } from "@/lib/limits";

export type QuotePhoto = { name: string };

const directory = path.join(process.cwd(), "data", "quotes");

export function quotePhotoName(value: unknown): QuotePhoto | null {
  if (!value || typeof value !== "object") return null;
  const name = (value as { name?: unknown }).name;
  if (typeof name !== "string" || !/^[a-f0-9]{16}\.jpg$/.test(name)) return null;
  return { name };
}

export async function saveQuotePhoto(bytes: Buffer): Promise<QuotePhoto | null> {
  if (imageKind(bytes) !== "jpg" || bytes.length > IMAGE_BYTES_MAX) return null;
  const name = `${randomBytes(8).toString("hex")}.jpg`;
  if (!quotesStayLocal()) {
    const uploaded = await uploadQuotePhoto(name, bytes);
    return uploaded ? { name } : null;
  }
  await mkdir(directory, { recursive: true });
  await writeFile(path.join(directory, name), bytes);
  return { name };
}

export function localQuotePath(name: string) {
  if (!/^[a-f0-9]{16}\.jpg$/.test(name)) return null;
  return path.join(directory, name);
}

export async function quotePhotoHref(name: string, expiresIn: number) {
  if (!quotesStayLocal()) return signQuotePhoto(name, expiresIn);
  try {
    await readFile(path.join(directory, name));
    return `/api/quote-photo/${name}`;
  } catch {
    return null;
  }
}
