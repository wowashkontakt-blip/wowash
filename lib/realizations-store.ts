import "server-only";

import { readFile } from "fs/promises";
import path from "path";

import { isMediaUrl, mergeJson, readCloud } from "@/lib/cloud-state";
import { realizations as seed, type Realization, type RealizationPhoto } from "@/lib/realizations";
import { isServiceId } from "@/lib/services";

const filePath = path.join(process.cwd(), "data", "realizations.json");

function photo(value: unknown): RealizationPhoto | null {
  if (!value || typeof value !== "object") return null;
  const row = value as { src?: unknown; alt?: unknown };
  if (typeof row.src !== "string" || !(row.src.startsWith("/realizacje/") || isMediaUrl(row.src))) return null;
  return { src: row.src, alt: typeof row.alt === "string" ? row.alt : "" };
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
    gallery,
    placeholder: !image,
    exampleSlot: false,
  };
}

export async function readRealizations(): Promise<Realization[]> {
  const cloud = await readCloud<unknown>("realizacje");
  if (Array.isArray(cloud)) {
    const items = cloud.map(entry).filter((item): item is Realization => item !== null);
    if (items.length) return items;
  }
  try {
    const raw = await readFile(filePath, "utf8");
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return [...seed];
    return parsed.map(entry).filter((item): item is Realization => item !== null);
  } catch {
    return [...seed];
  }
}

function listed(value: unknown): Realization[] {
  if (!Array.isArray(value)) return [...seed];
  return value.map(entry).filter((item): item is Realization => item !== null);
}

export async function changeRealizations(
  mutate: (items: Realization[]) => Realization[],
  done: (items: Realization[]) => boolean,
) {
  const saved = await mergeJson<unknown>({
    name: "realizacje",
    filePath,
    fallback: [...seed],
    mutate: (current) => mutate(listed(current)).slice(0, 40),
    done: (current) => done(listed(current)),
  });
  if (!saved) throw new Error("dysk");
}
