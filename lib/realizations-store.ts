import "server-only";

import { readFile } from "fs/promises";
import path from "path";

import { isMediaUrl, loadCloud, mergeJson } from "@/lib/cloud-state";
import { galleryRealizations } from "@/lib/gallery-jobs";
import { type PhotoRole, type Realization, type RealizationPhoto } from "@/lib/realizations";
import { isServiceId } from "@/lib/services";

const filePath = path.join(process.cwd(), "data", "realizations.json");

function asRole(value: unknown): PhotoRole {
  if (value === "przed" || value === "po" || value === "trwa" || value === "razem") return value;
  return "razem";
}

function asCompare(value: unknown): RealizationPhoto["compare"] {
  if (value === "side" || value === "stack" || value === "quad" || value === "flip") return value;
  return undefined;
}

function asCorner(value: unknown): RealizationPhoto["przedCorner"] {
  if (value === "tl" || value === "tr" || value === "bl" || value === "br") return value;
  return undefined;
}

function photo(value: unknown): RealizationPhoto | null {
  if (!value || typeof value !== "object") return null;
  const row = value as { src?: unknown; alt?: unknown; role?: unknown; compare?: unknown; przedCorner?: unknown; poCorner?: unknown };
  if (typeof row.src !== "string" || !(row.src.startsWith("/realizacje/") || isMediaUrl(row.src))) return null;
  return {
    src: row.src,
    alt: typeof row.alt === "string" ? row.alt : "",
    role: asRole(row.role),
    compare: asCompare(row.compare),
    przedCorner: asCorner(row.przedCorner),
    poCorner: asCorner(row.poCorner),
  };
}

function entry(value: unknown): Realization | null {
  if (!value || typeof value !== "object") return null;
  const row = value as Partial<Realization> & { gallery?: unknown };
  if (typeof row.id !== "string" || typeof row.title !== "string") return null;
  const gallery = Array.isArray(row.gallery) ? row.gallery.map(photo).filter((item) => item !== null) : [];
    const image =
      typeof row.image === "string" && (row.image.startsWith("/realizacje/") || isMediaUrl(row.image)) ? row.image : "";
  return {
    id: row.id,
    title: row.title,
    place: typeof row.place === "string" ? row.place : "",
    description: typeof row.description === "string" ? row.description : "",
    serviceId: typeof row.serviceId === "string" && isServiceId(row.serviceId) ? row.serviceId : "",
    image,
    imageAlt: typeof row.imageAlt === "string" ? row.imageAlt : row.title,
    imageRole: asRole((row as { imageRole?: unknown }).imageRole),
    imageCompare: asCompare((row as { imageCompare?: unknown }).imageCompare),
    imagePrzedCorner: asCorner((row as { imagePrzedCorner?: unknown }).imagePrzedCorner),
    imagePoCorner: asCorner((row as { imagePoCorner?: unknown }).imagePoCorner),
    gallery,
    placeholder: !image,
    exampleSlot: false,
  };
}

function parsedRealizations(value: unknown): Realization[] {
  if (!Array.isArray(value)) return [];
  return value.map(entry).filter((item): item is Realization => item !== null);
}

/** Null means the database did not answer or the file is unreadable. An empty list is a real list. */
export async function readRealizationsForEdit(): Promise<Realization[] | null> {
  const cloud = await loadCloud<unknown>("realizacje");
  if (!cloud.ok) return null;
  if (cloud.value == null) return localRealizations();
  if (!Array.isArray(cloud.value)) return null;
  return parsedRealizations(cloud.value);
}

async function localRealizations(): Promise<Realization[]> {
  try {
    const raw = await readFile(filePath, "utf8");
    const parsed = JSON.parse(raw) as unknown;
    if (Array.isArray(parsed)) {
      const items = parsed.map(entry).filter((item): item is Realization => item !== null);
      if (items.length) return items;
    }
  } catch {
    // The gallery in code is the list until the first save.
  }
  return galleryRealizations();
}

export async function readRealizations(): Promise<Realization[]> {
  const items = await readRealizationsForEdit();
  return items ?? galleryRealizations();
}

function listed(value: unknown): Realization[] {
  if (!Array.isArray(value)) throw new Error("shape");
  return parsedRealizations(value);
}

export async function changeRealizations(
  mutate: (items: Realization[]) => Realization[],
  done: (items: Realization[]) => boolean,
) {
  const saved = await mergeJson<unknown>({
    name: "realizacje",
    filePath,
    fallback: galleryRealizations(),
    mutate: (current) => mutate(listed(current)).slice(0, 40),
    done: (current) => done(listed(current)),
  });
  if (!saved) throw new Error("dysk");
}
