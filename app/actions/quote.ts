"use server";

import { addInquiry } from "@/lib/inquiries-store";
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
  // Photos are validated in the browser and are not part of this preview payload.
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

  try {
    await addInquiry(parsed.data);
  } catch {
    return {
      ok: true,
      message: "Treść wyceny jest gotowa do wiadomości. Zdjęć na tym podglądzie nie wysłaliśmy.",
      mailto: quoteMailto(parsed.data),
    };
  }

  return {
    ok: true,
    message: "Zapytanie jest w panelu. Zdjęć na tym podglądzie nie wysłaliśmy.",
    mailto: quoteMailto(parsed.data),
  };
}
