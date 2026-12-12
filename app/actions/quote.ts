"use server";

import { addInquiry, recentInquiry } from "@/lib/inquiries-store";
import { fillLetter, letterHtml, readLetters } from "@/lib/letters";
import { deliverEmail } from "@/lib/mail";
import { saveQuotePhoto, quotePhotoHref, type QuotePhoto } from "@/lib/quote-photos";
import { IMAGE_BYTES_MAX, QUOTE_LIMITS, QUOTE_PHOTOS_MAX, uploadsWithinBudget } from "@/lib/limits";
import { clientIp, guardLimits, ipHash } from "@/lib/rate-limit";
import { serviceTitle } from "@/lib/services";
import { site } from "@/lib/site";
import { quoteMailto, quoteSchema, type QuoteValues } from "@/lib/validations/quote";

export const maxDuration = 30;

export type QuoteActionState = {
  ok: boolean;
  message: string;
  fieldErrors?: Partial<Record<keyof QuoteValues, string[]>>;
  mailto?: string;
};

const savedNote = "Zapytanie poszło. Potwierdzenie jest na Twoim e-mailu.";
const ownerOnlyNote = "Zapytanie doszło do nas. Potwierdzenie na podany adres nie wyszło — odezwiemy się i tak.";
const mailFailedNote = "Zapytanie zapisaliśmy, ale mail z serwera nie wyszedł.";
const keptNote = "To zapytanie już mamy. Odezwiemy się na podany adres.";

function oneLine(value: string) {
  return value.replace(/[\r\n]+/g, " ").trim();
}

async function filesFrom(formData: FormData) {
  const saved: QuotePhoto[] = [];
  let failed = 0;
  const files = formData
    .getAll("photos")
    .filter((value): value is File => value instanceof File && value.size > 0)
    .slice(0, QUOTE_PHOTOS_MAX);
  if (!uploadsWithinBudget(files, QUOTE_PHOTOS_MAX)) {
    return { saved, failed: files.length, attached: files.length > 0, rejected: true as const };
  }
  for (const file of files) {
    if (file.size > IMAGE_BYTES_MAX) {
      failed += 1;
      continue;
    }
    const bytes = Buffer.from(await file.arrayBuffer());
    if (bytes.length > IMAGE_BYTES_MAX) {
      failed += 1;
      continue;
    }
    const photo = await saveQuotePhoto(bytes);
    if (photo) saved.push(photo);
    else failed += 1;
  }
  return { saved, failed, attached: files.length > 0, rejected: false as const };
}

export async function submitQuote(
  _previous: QuoteActionState,
  formData: FormData,
): Promise<QuoteActionState> {
  if (String(formData.get("website") ?? "").trim()) {
    return { ok: true, message: savedNote };
  }
  const parsed = quoteSchema.safeParse({
    name: formData.get("name"),
    phone: formData.get("phone"),
    email: formData.get("email"),
    city: formData.get("city"),
    service: formData.get("service"),
    message: formData.get("message"),
    consent: formData.get("consent"),
  });

  if (!parsed.success) {
    return {
      ok: false,
      message: "Sprawdź pola formularza i spróbuj ponownie.",
      fieldErrors: parsed.error.flatten().fieldErrors,
    };
  }

  const email = parsed.data.email.toLowerCase();
  const hash = ipHash(await clientIp());
  const allowed = await guardLimits([
    { key: `quote-ip:${hash}`, limit: QUOTE_LIMITS.ip.limit, windowMs: QUOTE_LIMITS.ip.windowMs },
    { key: `quote-mail:${email}`, limit: QUOTE_LIMITS.mail.limit, windowMs: QUOTE_LIMITS.mail.windowMs },
    { key: "quote-all", limit: QUOTE_LIMITS.all.limit, windowMs: QUOTE_LIMITS.all.windowMs },
  ]);
  if (!allowed) {
    return { ok: false, message: "Za dużo prób. Odczekaj kilka minut i wyślij jeszcze raz." };
  }
  if (await recentInquiry(email)) {
    return { ok: true, message: keptNote };
  }

  const photos = await filesFrom(formData);
  if (photos.rejected) {
    return {
      ok: false,
      message: "Zdjęcia są za duże albo jest ich za dużo. Dodaj najwyżej 3, każde po zmniejszeniu do ok. 1,2 MB.",
    };
  }
  const photoNote = !photos.attached
    ? ""
    : photos.saved.length === 0
      ? " Zdjęć nie udało się zapisać — dopisz je w odpowiedzi na mail."
      : photos.failed > 0
        ? ` Część zdjęć nie weszła (${photos.failed}). Dopisz je w odpowiedzi na mail.`
        : "";

  try {
    await addInquiry(parsed.data, photos.saved);
  } catch {
    return {
      ok: false,
      message: "Nie zapisaliśmy zapytania na serwerze. Możesz wysłać treść mailem. Zdjęć w tej treści nie ma.",
      mailto: quoteMailto(parsed.data),
    };
  }

  const fields = {
    imie: oneLine(parsed.data.name),
    telefon: oneLine(parsed.data.phone),
    email: oneLine(parsed.data.email),
    miejscowosc: oneLine(parsed.data.city),
    usluga: serviceTitle(parsed.data.service),
    wiadomosc: parsed.data.message,
  };
  const letters = await readLetters();
  const customerBody = `${fillLetter(letters.customer.body, fields)}${
    photos.saved.length ? "\n\nZdjęcia powierzchni doszły razem z zapytaniem." : ""
  }${photos.failed ? "\n\nCzęści zdjęć nie udało się dołączyć." : ""}`;
  const links = (
    await Promise.all(photos.saved.map((photo) => quotePhotoHref(photo.name, 60 * 60 * 24 * 7)))
  ).filter((link): link is string => Boolean(link && link.startsWith("http")));
  const ownerBody = `${fillLetter(letters.owner.body, fields)}${
    links.length ? `\n\nZdjęcia:\n${links.join("\n")}` : photos.saved.length ? "\n\nZdjęcia są w panelu." : ""
  }${photos.failed ? `\n\nNie weszło zdjęć: ${photos.failed}.` : ""}`;
  const [customer, owner] = await Promise.all([
    deliverEmail({
      to: parsed.data.email,
      subject: fillLetter(letters.customer.subject, fields).slice(0, 140),
      text: customerBody,
      html: letterHtml(customerBody),
      audience: "customer",
    }),
    deliverEmail({
      to: site.email,
      subject: fillLetter(letters.owner.subject, fields).slice(0, 140),
      text: ownerBody,
      html: letterHtml(ownerBody),
      audience: "owner",
    }),
  ]);

  if (owner.ok && customer.ok) {
    return { ok: true, message: `${savedNote}${photoNote}` };
  }
  if (owner.ok) return { ok: true, message: `${ownerOnlyNote}${photoNote}` };
  return {
    ok: true,
    message: `${mailFailedNote}${photoNote}`,
    mailto: quoteMailto(parsed.data),
  };
}
