import { redirect } from "next/navigation";
import type { ReactNode } from "react";

import { AdminShell } from "@/components/admin/admin-shell";
import { isAdmin } from "@/lib/admin-session";
import { countNewInquiries } from "@/lib/inquiries-store";

export default async function PanelLayout({ children }: { children: ReactNode }) {
  if (!(await isAdmin())) redirect("/admin/logowanie");
  const newInquiries = await countNewInquiries();
  return <AdminShell newInquiries={newInquiries}>{children}</AdminShell>;
}
