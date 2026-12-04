import "server-only";

import { site } from "@/lib/site";

function resendKey() {
  return process.env.RESEND_API_KEY?.trim() ?? "";
}

const verifiedFrom = "WoWash <kontakt@wowash.pl>";

function configuredFrom() {
  const from = process.env.MAIL_FROM?.trim() ?? "";
  if (!from || from.includes("twoja-domena") || from.includes("resend.dev")) return verifiedFrom;
  return from;
}

export function customerMailReady() {
  return Boolean(resendKey() && configuredFrom());
}

export function mailFromServer() {
  const key = resendKey();
  const from = configuredFrom();
  if (!key || !from) return null;
  return { key, from };
}

export function mailtoLink(to: string, subject: string, body: string) {
  return `mailto:${to}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
}

function sender() {
  const key = resendKey();
  const from = configuredFrom();
  if (!key || !from) return null;
  return { key, from };
}

export async function deliverEmail(input: {
  to: string;
  subject: string;
  text: string;
  html?: string;
  audience?: "customer" | "owner";
}) {
  const config = sender();
  if (!config) return { ok: false as const, reason: "brak" as const };

  const response = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${config.key}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      from: config.from,
      to: [input.to],
      reply_to: site.email,
      subject: input.subject,
      text: input.text,
      html: input.html,
    }),
  });

  if (!response.ok) return { ok: false as const, reason: "serwer" as const };
  return { ok: true as const, reason: "serwer" as const };
}
