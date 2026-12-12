"use server";

import { revalidatePath, updateTag } from "next/cache";

import { isAdmin } from "@/lib/admin-session";
import { adminWriteBusy, allowAdminWrite } from "@/lib/admin-write-guard";
import { saveContent, type SiteContent } from "@/lib/site-content";

export async function saveSiteContent(content: SiteContent, townNames: string[]) {
  if (!(await isAdmin())) return { ok: false as const, message: "Zaloguj się ponownie." };
  if (!(await allowAdminWrite())) return { ok: false as const, message: adminWriteBusy };
  const result = await saveContent(content, townNames);
  if (result.ok) {
    updateTag("site-content");
    revalidatePath("/");
    revalidatePath("/admin/strona");
  }
  return { ok: result.ok, message: result.message };
}
