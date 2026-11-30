import type { ServiceId } from "@/lib/services";

export type MapTown = {
  name: string;
  lat: number;
  lng: number;
};

export type TextPair = {
  title: string;
  text: string;
};

export type SiteContent = {
  tagline: string;
  about: string;
  reach: string;
  area: string;
  hours: string;
  towns: MapTown[];
  services: { id: ServiceId; title: string; summary: string }[];
  whyTitle: string;
  whyText: string;
  whyPoints: TextPair[];
  quoteSteps: TextPair[];
  faq: { id: string; question: string; answer: string }[];
};
