"use server";

import { isAdmin } from "@/lib/admin-session";
import { writeLetters, type Letters } from "@/lib/letters";

export async function saveLetters(letters: Letters) {
  if (!(await isAdmin())) return { ok: false, message: "Zaloguj się ponownie." };
  const saved = await writeLetters(letters);
  return saved
    ? { ok: true, message: "Gotowe odpowiedzi są zapisane." }
    : { ok: false, message: "Zapis nie wszedł." };
}
