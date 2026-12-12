import type { SiteContent } from "@/lib/content-types";
import { site } from "@/lib/site";

export function contactLines(content: Pick<SiteContent, "contactStreet" | "contactCity" | "contactPostalCode">) {
  const city = content.contactCity || site.city;
  const postal = content.contactPostalCode || site.postalCode;
  const street = content.contactStreet.trim();
  if (street) {
    return [`${street}`, `${city}, ${postal}`];
  }
  return [`${city}, ${postal}`];
}

export function contactOneLine(content: Pick<SiteContent, "contactStreet" | "contactCity" | "contactPostalCode">) {
  return contactLines(content).join(", ");
}
