import type { ServiceId } from "@/lib/services";

export type MapRing = [number, number][];

export type MapTown = {
  name: string;
  lat: number;
  lng: number;
  rings?: MapRing[];
};

export type TextPair = {
  title: string;
  text: string;
};

export const sectionIds = [
  "hero",
  "why",
  "services",
  "realizations",
  "reviews",
  "steps",
  "area",
  "faq",
  "contact",
] as const;

export type SectionId = (typeof sectionIds)[number];

export const sectionLabels: Record<SectionId, string> = {
  hero: "Nagłówek",
  why: "Dlaczego WoWash?",
  services: "Oferta",
  realizations: "Realizacje",
  reviews: "Opinie",
  steps: "Wycena",
  area: "Obszar",
  faq: "Pytania",
  contact: "Kontakt",
};

const menuLinks: Partial<Record<SectionId, { href: string; label: string }>> = {
  why: { href: "#dlaczego", label: "Dlaczego WoWash?" },
  services: { href: "#oferta", label: "Oferta" },
  realizations: { href: "#realizacje", label: "Realizacje" },
  reviews: { href: "#opinie", label: "Opinie" },
  steps: { href: "#wycena", label: "Wycena" },
  area: { href: "#obszar", label: "Obszar" },
  faq: { href: "#faq", label: "FAQ" },
  contact: { href: "#kontakt", label: "Kontakt" },
};

export function navFromOrder(order: readonly SectionId[], hidden: readonly SectionId[] = []) {
  const skipped = new Set(hidden);
  return order.flatMap((id) => {
    if (skipped.has(id)) return [];
    const link = menuLinks[id];
    return link ? [link] : [];
  });
}

export type FaqItem = {
  id: string;
  question: string;
  answer: string;
};

export type SiteContent = {
  tagline: string;
  about: string;
  reach: string;
  area: string;
  hours: string;
  contactStreet: string;
  contactCity: string;
  contactPostalCode: string;
  towns: MapTown[];
  services: { id: ServiceId; title: string; summary: string }[];
  whyTitle: string;
  whyText: string;
  whyPoints: TextPair[];
  quoteSteps: TextPair[];
  faq: FaqItem[];
  sectionOrder: SectionId[];
  hiddenSections: SectionId[];
};
