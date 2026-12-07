"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import { isAdmin } from "@/lib/admin-session";
import { deleteInquiry as removeInquiry, recordSentMail, setInquiryStatus as storeInquiryStatus } from "@/lib/inquiries-store";
import type { InquiryStatus } from "@/lib/inquiries-store";
import { deliverEmail, mailFromServer } from "@/lib/mail";

function text(formData: FormData, key: string, max: number) {
  return String(formData.get(key) ?? "").trim().slice(0, max);
}

export async function sendClientMail(formData: FormData) {
  if (!(await isAdmin())) redirect("/admin/logowanie");

  const to = text(formData, "to", 120);
  const subject = text(formData, "subject", 140);
  const body = text(formData, "body", 4000);
  const inquiryId = text(formData, "inquiryId", 40);
  const emailOk = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(to);

  if (!emailOk || subject.length < 2 || body.length < 2) {
    redirect("/admin/poczta?blad=pola");
  }

  const sent = await deliverEmail({ to, subject, text: body, audience: "customer" });
  if (sent.ok) {
    await recordSentMail({ to, subject, body, via: "serwer", inquiryId: inquiryId || undefined });
    revalidatePath("/admin");
    revalidatePath("/admin/poczta");
    redirect("/admin/poczta?wyslane=1");
  }

  const saved = await recordSentMail({ to, subject, body, via: "poczta", inquiryId: inquiryId || undefined });
  revalidatePath("/admin");
  revalidatePath("/admin/poczta");
  const reason = mailFromServer() ? "serwer" : "brak";
  redirect(`/admin/poczta?poczta=1&powod=${reason}&list=${saved.id}`);
}

export async function markInquiry(formData: FormData) {
  if (!(await isAdmin())) redirect("/admin/logowanie");
  const id = text(formData, "id", 40);
  const status = text(formData, "status", 20);
  const next: InquiryStatus = status === "zalatwione" || status === "nowe" ? status : "zalatwione";
  const saved = await storeInquiryStatus(id, next);
  revalidatePath("/admin");
  revalidatePath("/admin/poczta");
  redirect(saved ? "/admin/poczta?oznaczone=1" : "/admin/poczta?blad=zapis");
}

export async function removeInquiryAction(formData: FormData) {
  if (!(await isAdmin())) redirect("/admin/logowanie");
  const id = text(formData, "id", 40);
  const saved = await removeInquiry(id);
  revalidatePath("/admin");
  revalidatePath("/admin/poczta");
  redirect(saved ? "/admin/poczta?usuniete=1" : "/admin/poczta?blad=zapis");
}
