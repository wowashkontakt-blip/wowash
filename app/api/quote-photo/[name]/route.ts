import { readFile } from "fs/promises";

import { isAdmin } from "@/lib/admin-session";
import { localQuotePath } from "@/lib/quote-photos";

export async function GET(_request: Request, context: { params: Promise<{ name: string }> }) {
  if (!(await isAdmin())) return new Response(null, { status: 401 });
  const { name } = await context.params;
  const filePath = localQuotePath(name);
  if (!filePath) return new Response(null, { status: 404 });
  try {
    const bytes = await readFile(filePath);
    return new Response(bytes, {
      headers: { "Content-Type": "image/jpeg", "Cache-Control": "private, no-store", "X-Content-Type-Options": "nosniff" },
    });
  } catch {
    return new Response(null, { status: 404 });
  }
}
