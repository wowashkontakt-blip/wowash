"use server";

import { redirect } from "next/navigation";

import { emailPassword, newPassword, passwordMatches, storePassword } from "@/lib/admin-password";
import { isAdmin, setAdminSession } from "@/lib/admin-session";

function field(formData: FormData, key: string) {
  return String(formData.get(key) ?? "").trim().slice(0, 200);
}

export async function changePassword(formData: FormData) {
  if (!(await isAdmin())) redirect("/admin/logowanie");
  const current = field(formData, "current");
  const next = field(formData, "next");
  const again = field(formData, "again");
  if (next.length < 8) redirect("/admin/strona?haslo=krotkie");
  if (next !== again) redirect("/admin/strona?haslo=rozne");
  if (!(await passwordMatches(current))) redirect("/admin/strona?haslo=zle");

  const mailed = await emailPassword(next);
  if (!mailed.ok) redirect("/admin/strona?haslo=mail");
  const stored = await storePassword(next);
  if (!stored) redirect("/admin/strona?haslo=zapis");
  await setAdminSession();
  redirect("/admin/strona?haslo=ok");
}

export async function sendFreshPassword() {
  const plain = newPassword();
  const mailed = await emailPassword(plain);
  if (!mailed.ok) redirect("/admin/logowanie?blad=mail");
  const stored = await storePassword(plain);
  if (!stored) redirect("/admin/logowanie?blad=zapis");
  redirect("/admin/logowanie?wyslane=1");
}
