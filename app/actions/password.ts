"use server";

import { redirect } from "next/navigation";

import { passwordMatches, storePassword } from "@/lib/admin-password";
import { clearAllSessions, isAdmin, setAdminSession } from "@/lib/admin-session";

function field(formData: FormData, key: string) {
  return String(formData.get(key) ?? "").trim().slice(0, 200);
}

export async function changePassword(formData: FormData) {
  if (!(await isAdmin())) redirect("/admin/logowanie");
  const current = field(formData, "current");
  const next = field(formData, "next");
  const again = field(formData, "again");
  if (next.length < 10) redirect("/admin/strona?haslo=krotkie");
  if (next !== again) redirect("/admin/strona?haslo=rozne");
  if (!(await passwordMatches(current))) redirect("/admin/strona?haslo=zle");

  const stored = await storePassword(next);
  if (!stored) redirect("/admin/strona?haslo=zapis");
  await clearAllSessions();
  const opened = await setAdminSession();
  if (!opened) redirect("/admin/logowanie?blad=sesja");
  redirect("/admin/strona?haslo=ok");
}
