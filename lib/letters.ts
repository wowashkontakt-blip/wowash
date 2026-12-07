import "server-only";

import { loadCloud, writeCloud } from "@/lib/cloud-state";
import { getSiteUrl } from "@/lib/seo";
import { site } from "@/lib/site";

export type LetterTemplate = {
  subject: string;
  body: string;
};

export type Letters = {
  customer: LetterTemplate;
  owner: LetterTemplate;
};

export const defaultLetters: Letters = {
  customer: {
    subject: "WoWash — dostaliśmy prośbę o wycenę",
    body: "Dzień dobry {imie},\n\ndziękujemy za wiadomość z miejscowości {miejscowosc}.\nUsługa: {usluga}.\n\nOdezwiemy się z przybliżoną wyceną w ciągu 24 godzin.\n\nPozdrawiamy\nWoWash\n518 553 391",
  },
  owner: {
    subject: "Nowe zapytanie — {imie}, {miejscowosc}",
    body: "Nowe zapytanie ze strony.\n\nImię: {imie}\nTelefon: {telefon}\nE-mail: {email}\nMiejscowość: {miejscowosc}\nUsługa: {usluga}\n\n{wiadomosc}",
  },
};

function piece(value: unknown, fallback: LetterTemplate): LetterTemplate {
  if (!value || typeof value !== "object") return fallback;
  const row = value as Partial<LetterTemplate>;
  const subject = typeof row.subject === "string" ? row.subject.trim().slice(0, 140) : "";
  const body = typeof row.body === "string" ? row.body.trim().slice(0, 4000) : "";
  return {
    subject: subject || fallback.subject,
    body: body || fallback.body,
  };
}

export async function lettersStoreOpen(): Promise<boolean> {
  const stored = await loadCloud("letters");
  return stored.ok;
}

function lettersFrom(value: Partial<Letters> | null): Letters {
  return {
    customer: piece(value?.customer, defaultLetters.customer),
    owner: piece(value?.owner, defaultLetters.owner),
  };
}

export async function readLetters(): Promise<Letters> {
  const stored = await loadCloud<Partial<Letters>>("letters");
  if (!stored.ok) return defaultLetters;
  return lettersFrom(stored.value);
}

/** Null means the database did not answer, so the editor must stay closed. */
export async function readLettersForEdit(): Promise<Letters | null> {
  const stored = await loadCloud<Partial<Letters>>("letters");
  if (!stored.ok) return null;
  return lettersFrom(stored.value);
}

export async function writeLetters(letters: Letters) {
  return writeCloud("letters", {
    customer: piece(letters.customer, defaultLetters.customer),
    owner: piece(letters.owner, defaultLetters.owner),
  });
}

export function fillLetter(template: string, fields: Record<string, string>) {
  return template.replace(/\{(imie|telefon|email|miejscowosc|usluga|wiadomosc)\}/g, (token, key: string) => fields[key] ?? "");
}

function escapeHtml(value: string) {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

export function letterHtml(body: string) {
  const origin = getSiteUrl();
  const paragraphs = escapeHtml(body)
    .split(/\n{2,}/)
    .map((part) => `<p style="margin:0 0 16px;font-size:16px;line-height:1.6;color:#0f172a;">${part.replaceAll("\n", "<br>")}</p>`)
    .join("");
  return `<!doctype html><html lang="pl"><body style="margin:0;background:#f3f7fb;padding:24px;font-family:Arial,sans-serif;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0"><tr><td align="center">
  <table role="presentation" width="100%" style="max-width:560px;background:#ffffff;border-radius:24px;overflow:hidden;">
  <tr><td style="height:4px;background:linear-gradient(90deg,#4c1d95,#2563eb,#38bdf8);"></td></tr>
  <tr><td style="padding:28px 28px 8px;"><img src="${origin}/logo-mark.png" alt="WoWash" width="120" style="display:block;height:auto;border:0;"></td></tr>
  <tr><td style="padding:8px 28px 8px;">${paragraphs}</td></tr>
  <tr><td style="padding:8px 28px 28px;font-size:13px;line-height:1.5;color:#64748b;">${escapeHtml(site.phoneDisplay)} · ${escapeHtml(site.email)}<br>Konin, ${escapeHtml(site.postalCode)}</td></tr>
  </table></td></tr></table></body></html>`;
}
