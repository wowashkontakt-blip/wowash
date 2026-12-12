import "server-only";

import { unstable_cache } from "next/cache";

import { lookupPlace, ringsFor, type Ring } from "@/lib/area-boundaries";
import { loadCloud, writeCloud } from "@/lib/cloud-state";
import {
  sectionIds,
  type FaqItem,
  type MapTown,
  type SectionId,
  type SiteContent,
  type TextPair,
} from "@/lib/content-types";
import { faq as faqSeed } from "@/lib/faq";
import { GEOCODE_PER_SAVE_MAX, TOWNS_MAX } from "@/lib/limits";
import { services as serviceSeed, serviceIds } from "@/lib/services";
import { quoteSteps, site, why } from "@/lib/site";

export type { MapTown, SiteContent };

export const defaultContent: SiteContent = {
  tagline: site.tagline,
  about: site.about,
  reach: site.reach,
  area: site.area,
  hours: site.hours,
  contactStreet: "Michała Oczapowskiego",
  contactCity: "Konin",
  contactPostalCode: "62-500",
  towns: [
    { name: "Konin", lat: 52.2559021, lng: 18.2678662 },
    { name: "Stare Miasto", lat: 52.1814386, lng: 18.2153535 },
    { name: "Żychlin", lat: 52.176772, lng: 18.2715945 },
    { name: "Koło", lat: 52.2019866, lng: 18.6359912 },
    { name: "Turek", lat: 52.0162046, lng: 18.5114458 },
    { name: "Słupca", lat: 52.2907013, lng: 17.8716447 },
  ],
  services: serviceSeed.map((service) => ({
    id: service.id,
    title: service.title,
    summary: service.summary,
  })),
  whyTitle: why.title,
  whyText: why.text,
  whyPoints: why.points.map((point) => ({ title: point.title, text: point.text })),
  quoteSteps: quoteSteps.map((step) => ({ title: step.title, text: step.text })),
  faq: faqSeed.map((item) => ({
    id: item.id,
    question: item.question,
    answer: item.answer,
  })),
  sectionOrder: [...sectionIds],
  hiddenSections: [],
};

function text(value: unknown, fallback: string, max: number) {
  if (typeof value !== "string") return fallback;
  const trimmed = value.trim().slice(0, max);
  return trimmed || fallback;
}

function storedRings(value: unknown): Ring[] {
  if (!Array.isArray(value)) return [];
  const rings: Ring[] = [];
  for (const ring of value.slice(0, 3)) {
    if (!Array.isArray(ring)) continue;
    const points: Ring = [];
    for (const point of ring.slice(0, 800)) {
      if (!Array.isArray(point) || point.length < 2) continue;
      const lat = Number(point[0]);
      const lng = Number(point[1]);
      if (!Number.isFinite(lat) || !Number.isFinite(lng)) continue;
      points.push([lat, lng]);
    }
    if (points.length >= 4) rings.push(points);
  }
  return rings;
}

function pairList(value: unknown, fallback: TextPair[], titleMax: number, textMax: number, max = 12) {
  if (!Array.isArray(value) || value.length === 0) return fallback;
  const next: TextPair[] = [];
  for (const row of value.slice(0, max)) {
    if (!row || typeof row !== "object") continue;
    const record = row as { title?: unknown; text?: unknown };
    const title = typeof record.title === "string" ? record.title.trim().slice(0, titleMax) : "";
    const body = typeof record.text === "string" ? record.text.trim().slice(0, textMax) : "";
    if (!title && !body) continue;
    next.push({ title, text: body });
  }
  return next.length ? next : fallback;
}

function faqList(value: unknown): FaqItem[] {
  if (!Array.isArray(value) || value.length === 0) return defaultContent.faq;
  const next: FaqItem[] = [];
  const seen = new Set<string>();
  for (const [index, row] of value.slice(0, 20).entries()) {
    if (!row || typeof row !== "object") continue;
    const record = row as { id?: unknown; question?: unknown; answer?: unknown };
    const rawId = typeof record.id === "string" ? record.id.trim().slice(0, 40) : "";
    const id = rawId && !seen.has(rawId) ? rawId : `faq-${index + 1}`;
    if (seen.has(id)) continue;
    seen.add(id);
    const question = typeof record.question === "string" ? record.question.trim().slice(0, 160) : "";
    const answer = typeof record.answer === "string" ? record.answer.trim().slice(0, 800) : "";
    if (!question && !answer) continue;
    next.push({ id, question, answer });
  }
  return next.length ? next : defaultContent.faq;
}

function hiddenList(value: unknown, order: readonly SectionId[]): SectionId[] {
  if (!Array.isArray(value)) return [];
  const allowed = new Set(order);
  const next: SectionId[] = [];
  for (const id of value) {
    if (typeof id !== "string" || !allowed.has(id as SectionId)) continue;
    if (id === "hero" || id === "contact") continue;
    if (!next.includes(id as SectionId)) next.push(id as SectionId);
  }
  return next;
}

function withKnownRings(towns: MapTown[]): MapTown[] {
  return towns.map((town) => ({
    ...town,
    rings: town.rings?.length ? town.rings : ringsFor(town.name),
  }));
}

function towns(value: unknown): MapTown[] {
  if (!Array.isArray(value)) return withKnownRings(defaultContent.towns);
  const next = value
    .map((item) => {
      if (!item || typeof item !== "object") return null;
      const row = item as { name?: unknown; lat?: unknown; lng?: unknown; rings?: unknown };
      if (typeof row.name !== "string" || typeof row.lat !== "number" || typeof row.lng !== "number") return null;
      const name = row.name.trim().slice(0, 60);
      if (!name || !Number.isFinite(row.lat) || !Number.isFinite(row.lng)) return null;
      const rings = storedRings(row.rings);
      const town: MapTown = { name, lat: row.lat, lng: row.lng, rings: rings.length ? rings : ringsFor(name) };
      return town;
    })
    .filter((item): item is MapTown => item !== null);
  return withKnownRings(next.length ? next.slice(0, TOWNS_MAX) : defaultContent.towns);
}

export function normalizeContent(value: unknown): SiteContent {
  const row = value && typeof value === "object" ? (value as Partial<SiteContent>) : {};
  const services = orderedById(
    row.services,
    serviceIds,
    (id) => defaultContent.services.find((service) => service.id === id)!,
    (id, record, fallback) => ({
      id,
      title: text(record?.title, fallback.title, 80),
      summary: text(record?.summary, fallback.summary, 500),
    }),
  );
  const sectionOrder = normalizeOrder(row.sectionOrder);
  return {
    tagline: text(row.tagline, defaultContent.tagline, 160),
    about: text(row.about, defaultContent.about, 600),
    reach: text(row.reach, defaultContent.reach, 80),
    area: text(row.area, defaultContent.area, 400),
    hours: text(row.hours, defaultContent.hours, 80),
    contactStreet: (() => {
      if (typeof row.contactStreet !== "string") return defaultContent.contactStreet;
      const street = row.contactStreet.trim().slice(0, 120);
      return street || defaultContent.contactStreet;
    })(),
    contactCity: text(row.contactCity, defaultContent.contactCity, 80),
    contactPostalCode: text(row.contactPostalCode, defaultContent.contactPostalCode, 12),
    towns: towns(row.towns),
    services,
    whyTitle: text(row.whyTitle, defaultContent.whyTitle, 80),
    whyText: text(row.whyText, defaultContent.whyText, 800),
    whyPoints: pairList(row.whyPoints, defaultContent.whyPoints, 80, 240),
    quoteSteps: pairList(row.quoteSteps, defaultContent.quoteSteps, 80, 400),
    faq: faqList(row.faq),
    sectionOrder,
    hiddenSections: hiddenList(row.hiddenSections, sectionOrder),
  };
}

function normalizeOrder(value: unknown): SectionId[] {
  const stored = Array.isArray(value) ? value.filter((id): id is SectionId => sectionIds.includes(id as SectionId)) : [];
  return [...stored, ...sectionIds.filter((id) => !stored.includes(id))];
}

function orderedById<Id extends string, Fallback extends { id: Id }, Result>(
  value: unknown,
  ids: readonly Id[],
  fallbackFor: (id: Id) => Fallback,
  build: (id: Id, record: { title?: unknown; summary?: unknown; question?: unknown; answer?: unknown } | null, fallback: Fallback) => Result,
) {
  const seen = new Set<Id>();
  const next: Result[] = [];
  if (Array.isArray(value)) {
    for (const item of value) {
      if (!item || typeof item !== "object") continue;
      const id = (item as { id?: unknown }).id;
      if (typeof id !== "string" || !ids.includes(id as Id) || seen.has(id as Id)) continue;
      seen.add(id as Id);
      next.push(build(id as Id, item as { title?: unknown; summary?: unknown; question?: unknown; answer?: unknown }, fallbackFor(id as Id)));
    }
  }
  for (const id of ids) {
    if (!seen.has(id)) next.push(build(id, null, fallbackFor(id)));
  }
  return next;
}

const readContentCached = unstable_cache(
  async () => {
    const stored = await loadCloud<unknown>("site");
    if (!stored.ok) throw new Error("Nie udało się odczytać treści strony.");
    return normalizeContent(stored.value);
  },
  ["site-content-v6"],
  { tags: ["site-content"], revalidate: 3600 },
);

export async function readContent(): Promise<SiteContent> {
  try {
    return await readContentCached();
  } catch {
    return defaultContent;
  }
}

/** Null means the database did not answer, so the editor must stay closed. */
export async function readContentForEdit(): Promise<SiteContent | null> {
  const stored = await loadCloud<unknown>("site");
  if (!stored.ok) return null;
  return normalizeContent(stored.value);
}

export async function geocodeTown(name: string) {
  const near = await lookupPlace(`${name}, województwo wielkopolskie, Polska`);
  if (near?.rings.length) return near;
  const wider = await lookupPlace(`${name}, Polska`);
  return wider?.rings.length ? wider : null;
}

export async function saveContent(input: SiteContent, townNames: string[]) {
  const stored = await loadCloud("site");
  if (!stored.ok) {
    return { ok: false as const, message: "Baza nie odpowiedziała. Nie zapisałem, żeby nie nadpisać obecnych tekstów." };
  }
  const previous = normalizeContent(stored.value);
  const base = normalizeContent(input);
  const known = [...previous.towns, ...base.towns, ...defaultContent.towns];
  const fresh = townNames.map((name) => name.trim()).filter(Boolean).slice(0, TOWNS_MAX);
  if (!fresh.length) return { ok: false as const, message: "Zostaw przynajmniej jedną miejscowość." };

  // Same names in the same order — keep existing coords, skip geocoding (that was the long wait).
  const sameList =
    fresh.length === previous.towns.length &&
    fresh.every(
      (name, index) =>
        previous.towns[index]?.name.toLocaleLowerCase("pl") === name.toLocaleLowerCase("pl"),
    );

  let nextTowns: MapTown[];
  if (sameList) {
    nextTowns = previous.towns;
  } else {
    nextTowns = [];
    let lookups = 0;
    for (const name of fresh) {
      const clipped = name.slice(0, 60);
      const match = known.find((town) => town.name.toLocaleLowerCase("pl") === clipped.toLocaleLowerCase("pl"));
      if (match) {
        const rings = match.rings?.length ? match.rings : ringsFor(clipped);
        nextTowns.push(
          ringsFor(clipped).length
            ? { name: clipped, lat: match.lat, lng: match.lng }
            : { name: clipped, lat: match.lat, lng: match.lng, rings },
        );
        continue;
      }
      if (lookups >= GEOCODE_PER_SAVE_MAX) {
        return {
          ok: false as const,
          message: `Naraz mogę dodać najwyżej ${GEOCODE_PER_SAVE_MAX} nowe miejscowości (limit hostingu). Zapisz te, potem dodaj kolejne.`,
        };
      }
      if (lookups > 0) await new Promise((resolve) => setTimeout(resolve, 1100));
      lookups += 1;
      const point = await geocodeTown(clipped);
      if (!point) {
        return {
          ok: false as const,
          message: `Nie znalazłem granicy „${clipped}”. Napisz do Jakuba, to dopisze tę miejscowość na mapie.`,
        };
      }
      nextTowns.push({ name: clipped, lat: point.lat, lng: point.lng, rings: point.rings });
    }
  }

  const content: SiteContent = { ...base, towns: nextTowns };
  const saved = await writeCloud("site", content);
  if (!saved) return { ok: false as const, message: "Zapis nie wszedł. Sprawdź klucz Supabase." };
  return { ok: true as const, message: "Zapisane. Układ, teksty i mapa są już na stronie.", content };
}
