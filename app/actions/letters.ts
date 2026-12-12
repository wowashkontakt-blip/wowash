"use server";

import { isAdmin } from "@/lib/admin-session";
import { adminWriteBusy, allowAdminWrite } from "@/lib/admin-write-guard";
import { lettersStoreOpen, writeLetters, type Letters } from "@/lib/letters";

export async function saveLetters(letters: Letters) {
  if (!(await isAdmin())) return { ok: false, message: "Zaloguj się ponownie." };
  if (!(await allowAdminWrite())) return { ok: false, message: adminWriteBusy };
  if (!(await lettersStoreOpen())) {
    return { ok: false, message: "Baza nie odpowiedziała. Nie zapisałem szablonów, żeby nie wgrać starej treści." };
  }
  const ready = [letters.customer, letters.owner].every(
    (part) => part.subject.trim().length >= 2 && part.body.trim().length >= 2,
  );
  if (!ready) return { ok: false, message: "W obu wiadomościach zostaw temat i treść." };
  const saved = await writeLetters(letters);
  return saved
    ? { ok: true, message: "Gotowe odpowiedzi są zapisane." }
    : { ok: false, message: "Zapis nie wszedł." };
}
