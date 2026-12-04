import type { Metadata } from "next";

import { faq } from "@/lib/faq";
import { services } from "@/lib/services";
import { site } from "@/lib/site";

export const siteDescription =
  "Profesjonalne mycie ciśnieniowe kostki brukowej, elewacji, tarasów i ogrodzeń oraz malowanie elewacji. Konin i okolice, dojazd do 50 km, większe zlecenia w Wielkopolsce. Tel. 518 553 391.";

export const siteTitle = "WoWash — mycie ciśnieniowe kostki i elewacji, Konin i okolice";

const publicSite = "https://www.wowash.pl";

export function getSiteUrl(): string {
  const explicit = process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/$/, "");
  const usable = explicit && !explicit.includes("twoja-domena") && !explicit.includes("vercel.app");
  if (usable) return explicit;
  if (process.env.VERCEL) return publicSite;
  return "http://localhost:3000";
}

export function jsonLd(data: unknown) {
  return JSON.stringify(data).replace(/</g, "\\u003c");
}

export function pageMetadata(options: {
  title: string;
  description: string;
  path: string;
  absoluteTitle?: boolean;
}): Metadata {
  return {
    title: options.absoluteTitle ? { absolute: options.title } : options.title,
    description: options.description,
    alternates: { canonical: options.path },
    openGraph: {
      type: "website",
      locale: "pl_PL",
      url: options.path,
      siteName: site.name,
      title: options.title,
      description: options.description,
      images: [
        {
          url: "/logo-mark.png",
          width: 498,
          height: 386,
          alt: "WoWash",
        },
      ],
    },
    twitter: {
      card: "summary",
      title: options.title,
      description: options.description,
      images: ["/logo-mark.png"],
    },
  };
}

export function localBusinessJsonLd(content?: {
  about: string;
  area: string;
  towns: readonly { name: string }[];
  services: readonly { title: string; summary: string }[];
}) {
  const url = getSiteUrl();
  const about = content?.about ?? site.about;
  const area = content?.area ?? site.area;
  const towns = content?.towns ?? site.towns.map((name) => ({ name }));
  const offers = content?.services ?? services;
  return {
    "@context": "https://schema.org",
    "@type": "LocalBusiness",
    name: site.publicName,
    url,
    image: `${url}/logo-mark.png`,
    logo: `${url}/logo-mark.png`,
    telephone: site.phoneE164,
    email: site.email,
    address: {
      "@type": "PostalAddress",
      addressLocality: site.city,
      postalCode: site.postalCode,
      addressCountry: "PL",
    },
    openingHoursSpecification: {
      "@type": "OpeningHoursSpecification",
      dayOfWeek: ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"],
      opens: "07:00",
      closes: "20:00",
    },
    areaServed: [
      ...towns.map((town) => ({ "@type": "City" as const, name: town.name })),
      { "@type": "AdministrativeArea" as const, name: "województwo wielkopolskie" },
    ],
    hasMap: site.mapsLink,
    sameAs: [site.instagram, site.tiktok, site.facebookHref],
    hasOfferCatalog: {
      "@type": "OfferCatalog",
      name: "Usługi mycia i malowania",
      itemListElement: offers.map((service) => ({
        "@type": "Offer",
        itemOffered: {
          "@type": "Service",
          name: service.title,
          description: service.summary,
          areaServed: area,
          provider: { "@type": "LocalBusiness", name: site.name, telephone: site.phoneE164 },
        },
      })),
    },
    description: about,
  };
}

export function faqJsonLd(items: readonly { question: string; answer: string }[] = faq) {
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: items.map((item) => ({
      "@type": "Question",
      name: item.question,
      acceptedAnswer: { "@type": "Answer", text: item.answer },
    })),
  };
}
