import "server-only";

import { isMediaUrl, loadCloud, writeCloud } from "@/lib/cloud-state";

export type HeroSlide = {
  src: string;
  alt: string;
  place: string;
  caption: string;
  compare: boolean;
};

export const defaultHeroSlides: HeroSlide[] = [
  {
    src: "/realizacje/goslawice-porownanie.jpg",
    alt: "Elewacja w Gosławicach: zacieki przed myciem i ta sama ściana po malowaniu.",
    place: "Gosławice, Konin",
    caption: "Mycie i malowanie elewacji",
    compare: true,
  },
  {
    src: "/realizacje/goslawice-mycie.jpg",
    alt: "Mycie elewacji w Gosławicach. Część ściany jest już czysta, obok widać jeszcze osady.",
    place: "Gosławice, Konin",
    caption: "Mycie elewacji",
    compare: false,
  },
  {
    src: "/realizacje/kostka-plyta.jpg",
    alt: "Mycie kostki brukowej. Obok siebie widać umytą i zabrudzoną część.",
    place: "Kostka brukowa",
    caption: "Mycie ciśnieniowe",
    compare: false,
  },
  {
    src: "/realizacje/goslawice-szczyt.jpg",
    alt: "Świeżo pomalowana elewacja domu w Gosławicach, ściana szczytowa.",
    place: "Gosławice, Konin",
    caption: "Po malowaniu elewacji",
    compare: false,
  },
  {
    src: "/realizacje/kostka-sciezka.jpg",
    alt: "Mycie ścieżki z kostki: jasny pas jest już umyty, dalsza część jeszcze zabrudzona.",
    place: "Kostka brukowa",
    caption: "Efekt mycia",
    compare: false,
  },
];

function slide(value: unknown): HeroSlide | null {
  if (!value || typeof value !== "object") return null;
  const row = value as Partial<HeroSlide>;
  if (typeof row.src !== "string" || !(row.src.startsWith("/") || isMediaUrl(row.src))) return null;
  return {
    src: row.src,
    alt: typeof row.alt === "string" ? row.alt.slice(0, 180) : "",
    place: typeof row.place === "string" ? row.place.slice(0, 80) : "",
    caption: typeof row.caption === "string" ? row.caption.slice(0, 80) : "",
    compare: row.compare === true,
  };
}

export function heroSlidesFrom(value: unknown): HeroSlide[] | null {
  if (value == null) return defaultHeroSlides;
  if (!Array.isArray(value)) return null;
  const items = value.map(slide).filter((item): item is HeroSlide => item !== null);
  return items.length ? items.slice(0, 8) : defaultHeroSlides;
}

export async function readHeroSlides(): Promise<HeroSlide[]> {
  const stored = await loadCloud<unknown>("hero");
  if (!stored.ok) return defaultHeroSlides;
  return heroSlidesFrom(stored.value) ?? defaultHeroSlides;
}

/** Null means the database did not answer, so the editor must stay closed. */
export async function readHeroForEdit(): Promise<HeroSlide[] | null> {
  const stored = await loadCloud<unknown>("hero");
  if (!stored.ok) return null;
  return heroSlidesFrom(stored.value);
}

export async function heroStoreOpen(): Promise<boolean> {
  const stored = await loadCloud("hero");
  return stored.ok;
}

export async function writeHeroSlides(slides: HeroSlide[]) {
  return writeCloud("hero", slides.slice(0, 8));
}
