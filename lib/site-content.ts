import "server-only";

import { unstable_cache } from "next/cache";

import { lookupPlace, ringsFor, type Ring } from "@/lib/area-boundaries";
import { loadCloud, writeCloud } from "@/lib/cloud-state";
import { sectionIds, type MapTown, type SectionId, type SiteContent, type TextPair } from "@/lib/content-types";
import { faq as faqSeed } from "@/lib/faq";
import { services as serviceSeed, serviceIds } from "@/lib/services";
import { quoteSteps, site, why } from "@/lib/site";

export type { MapTown, SiteContent };

export const defaultContent: SiteContent = {
  tagline: site.tagline,
  about: site.about,
  reach: site.reach,
  area: site.area,
  hours: site.hours,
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
  faq: faqSeed.map((item) => ({ id: item.id, question: item.question, answer: item.answer })),
  sectionOrder: [...sectionIds],
};

function text(value: unknown, fallback: string, max: number) {
  if (typeof value !== "string") return fallback;
  const trimmed = value.trim().slice(0, max);
  return trimmed || fallback;
}

function withoutBase(value: string) {
  return value
    .replace(/Baza znajduje się w Koninie\s*\(62-500\)\.\s*/g, "Dojazd z Konina (62-500). ")
    .replace(/Baza znajduje się w Koninie\.\s*/g, "Dojazd z Konina (62-500). ");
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

function pairList(value: unknown, fallback: TextPair[], titleMax: number, textMax: number) {
  if (!Array.isArray(value)) return fallback;
  const next = fallback.map((item, index) => {
    const row = value[index];
    if (!row || typeof row !== "object") return item;
    const record = row as { title?: unknown; text?: unknown };
    return {
      title: text(record.title, item.title, titleMax),
      text: text(record.text, item.text, textMax),
    };
  });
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
  return withKnownRings(next.length ? next.slice(0, 24) : defaultContent.towns);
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
  const faq = orderedById(
    row.faq,
    defaultContent.faq.map((item) => item.id),
    (id) => defaultContent.faq.find((item) => item.id === id)!,
    (id, record, fallback) => ({
      id,
      question: text(record?.question, fallback.question, 120),
      answer: withoutBase(text(record?.answer, fallback.answer, 500)),
    }),
  );
  const sectionOrder = normalizeOrder(row.sectionOrder);
  return {
    tagline: text(row.tagline, defaultContent.tagline, 160),
    about: text(row.about, defaultContent.about, 600),
    reach: text(row.reach, defaultContent.reach, 80),
    area: withoutBase(text(row.area, defaultContent.area, 400)),
    hours: text(row.hours, defaultContent.hours, 80),
    towns: towns(row.towns),
    services,
    whyTitle: text(row.whyTitle, defaultContent.whyTitle, 80),
    whyText: text(row.whyText, defaultContent.whyText, 800),
    whyPoints: pairList(row.whyPoints, defaultContent.whyPoints, 80, 240),
    quoteSteps: pairList(row.quoteSteps, defaultContent.quoteSteps, 80, 400),
    faq,
    sectionOrder,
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
  ["site-content-v3"],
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
  const nextTowns: MapTown[] = [];
  const fresh = townNames.map((name) => name.trim()).filter(Boolean).slice(0, 24);
  if (!fresh.length) return { ok: false as const, message: "Zostaw przynajmniej jedną miejscowość." };

  let lookups = 0;
  for (const name of fresh) {
    const clipped = name.slice(0, 60);
    const match = known.find((town) => town.name.toLocaleLowerCase("pl") === clipped.toLocaleLowerCase("pl"));
    if (match) {
      const rings = match.rings?.length ? match.rings : ringsFor(clipped);
      nextTowns.push(ringsFor(clipped).length ? { name: clipped, lat: match.lat, lng: match.lng } : { name: clipped, lat: match.lat, lng: match.lng, rings });
      continue;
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

  const content: SiteContent = { ...base, towns: nextTowns };
  const saved = await writeCloud("site", content);
  if (!saved) return { ok: false as const, message: "Zapis nie wszedł. Sprawdź klucz Supabase." };
  return { ok: true as const, message: "Zapisane. Układ, teksty i mapa są już na stronie.", content };
}
