"use server";

import { revalidatePath, updateTag } from "next/cache";

import { isAdmin } from "@/lib/admin-session";
import { saveContent, type SiteContent } from "@/lib/site-content";

export async function saveSiteContent(content: SiteContent, townNames: string[]) {
  if (!(await isAdmin())) return { ok: false as const, message: "Zaloguj się ponownie." };
  const result = await saveContent(content, townNames);
  if (result.ok) {
    updateTag("site-content");
    revalidatePath("/");
    revalidatePath("/admin/strona");
  }
  return { ok: result.ok, message: result.message };
}
