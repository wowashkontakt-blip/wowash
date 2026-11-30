"use server";

import { addInquiry, recentInquiry } from "@/lib/inquiries-store";
import { fillLetter, letterHtml, readLetters } from "@/lib/letters";
import { deliverEmail } from "@/lib/mail";
import { serviceTitle } from "@/lib/services";
import { site } from "@/lib/site";
import { quoteMailto, quoteSchema, type QuoteValues } from "@/lib/validations/quote";

export type QuoteActionState = {
  ok: boolean;
  message: string;
  fieldErrors?: Partial<Record<keyof QuoteValues, string[]>>;
  mailto?: string;
};

export async function submitQuote(
  _previous: QuoteActionState,
  formData: FormData,
): Promise<QuoteActionState> {
  if (String(formData.get("website") ?? "").trim()) {
    return { ok: true, message: "Dziękujemy. Odezwiemy się z wyceną." };
  }
  const parsed = quoteSchema.safeParse({
    name: formData.get("name"),
    phone: formData.get("phone"),
    email: formData.get("email"),
    city: formData.get("city"),
    service: formData.get("service"),
    message: formData.get("message"),
  });

  if (!parsed.success) {
    return {
      ok: false,
      message: "Sprawdź pola formularza i spróbuj ponownie.",
      fieldErrors: parsed.error.flatten().fieldErrors,
    };
  }

  if (await recentInquiry(parsed.data.email)) {
    return { ok: true, message: "To zapytanie już mamy. Odezwiemy się na podany adres." };
  }

  try {
    await addInquiry(parsed.data);
  } catch {
    return {
      ok: true,
      message: "Treść wyceny jest gotowa do wiadomości. Zdjęć na tym podglądzie nie wysłaliśmy.",
      mailto: quoteMailto(parsed.data),
    };
  }

  const fields = {
    imie: parsed.data.name,
    telefon: parsed.data.phone,
    email: parsed.data.email,
    miejscowosc: parsed.data.city,
    usluga: serviceTitle(parsed.data.service),
    wiadomosc: parsed.data.message,
  };
  const letters = await readLetters();
  const customerBody = fillLetter(letters.customer.body, fields);
  const ownerBody = fillLetter(letters.owner.body, fields);
  await Promise.all([
    deliverEmail({
      to: parsed.data.email,
      subject: fillLetter(letters.customer.subject, fields).slice(0, 140),
      text: customerBody,
      html: letterHtml(customerBody),
    }),
    deliverEmail({
      to: site.email,
      subject: fillLetter(letters.owner.subject, fields).slice(0, 140),
      text: ownerBody,
      html: letterHtml(ownerBody),
    }),
  ]);

  return {
    ok: true,
    message: "Dziękujemy. Potwierdzenie poszło na podany adres, a zapytanie jest w panelu.",
  };
}
