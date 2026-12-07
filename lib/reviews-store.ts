import "server-only";

import { readCloud, writeCloud } from "@/lib/cloud-state";
import { googleReviews, reviewsSummary } from "@/lib/reviews";

export type StoredReview = {
  id: string;
  author: string;
  rating: number;
  text: string;
};

function review(value: unknown, index: number): StoredReview | null {
  if (!value || typeof value !== "object") return null;
  const row = value as Partial<StoredReview>;
  if (typeof row.text !== "string" || row.text.trim().length < 2) return null;
  const rating = typeof row.rating === "number" ? Math.min(5, Math.max(1, Math.round(row.rating))) : 5;
  return {
    id: typeof row.id === "string" && row.id ? row.id.slice(0, 40) : `opinia-${index + 1}`,
    author: typeof row.author === "string" && row.author.trim() ? row.author.trim().slice(0, 80) : "Klient",
    rating,
    text: row.text.trim().slice(0, 800),
  };
}

export async function readStoredReviews(): Promise<StoredReview[]> {
  const stored = await readCloud<unknown>("opinie");
  if (!Array.isArray(stored)) {
    return googleReviews.map((item) => ({ id: item.id, author: item.author, rating: item.rating, text: item.text }));
  }
  const items = stored.map(review).filter((item): item is StoredReview => item !== null);
  return items.length ? items.slice(0, 20) : googleReviews.map((item) => ({ id: item.id, author: item.author, rating: item.rating, text: item.text }));
}

export async function writeStoredReviews(items: StoredReview[]) {
  return writeCloud("opinie", items.slice(0, 20));
}

export function reviewSummary(items: readonly StoredReview[]) {
  const count = items.length;
  const average = count ? items.reduce((sum, item) => sum + item.rating, 0) / count : reviewsSummary.ratingNumeric;
  const rounded = Math.round(average * 10) / 10;
  const ratingValue = rounded.toLocaleString("pl-PL", { minimumFractionDigits: 1, maximumFractionDigits: 1 });
  return {
    ratingValue,
    count,
    source: reviewsSummary.source,
    href: reviewsSummary.href,
  };
}
