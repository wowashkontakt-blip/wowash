"use server";

import { randomBytes } from "crypto";
import { mkdir, writeFile } from "fs/promises";
import path from "path";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import { passwordMatches } from "@/lib/admin-password";
import { clearAdminSession, isAdmin, setAdminSession } from "@/lib/admin-session";
import { uploadMedia } from "@/lib/cloud-state";
import { readRealizations, writeRealizations } from "@/lib/realizations-store";
import type { Realization, RealizationPhoto } from "@/lib/realizations";
import { isServiceId } from "@/lib/services";

const MAX_BYTES = 8 * 1024 * 1024;
const MAX_PHOTOS = 8;

function text(formData: FormData, key: string, max: number) {
  return String(formData.get(key) ?? "").trim().slice(0, max);
}

function slug(value: string) {
  const base = value
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/ł/g, "l")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 40);
  return base || `realizacja-${Date.now()}`;
}

function extension(file: File) {
  const fromName = path.extname(file.name).toLowerCase();
  if ([".jpg", ".jpeg", ".png", ".webp"].includes(fromName)) return fromName === ".jpeg" ? ".jpg" : fromName;
  if (file.type === "image/png") return ".png";
  if (file.type === "image/webp") return ".webp";
  return ".jpg";
}

function looksLikeImage(bytes: Buffer, kind: string) {
  if (kind === ".png") return bytes[0] === 0x89 && bytes[1] === 0x50;
  if (kind === ".webp") return bytes.toString("ascii", 0, 4) === "RIFF";
  return bytes[0] === 0xff && bytes[1] === 0xd8;
}

async function saveUpload(file: File, id: string): Promise<string> {
  const bytes = Buffer.from(await file.arrayBuffer());
  const kind = extension(file);
  if (!looksLikeImage(bytes, kind)) throw new Error("plik");
  const name = `${id}-${randomBytes(4).toString("hex")}${kind}`;
  const remote = await uploadMedia(name, bytes, file.type || "image/jpeg");
  if (remote) return remote;
  const directory = path.join(process.cwd(), "public", "realizacje");
  await mkdir(directory, { recursive: true });
  await writeFile(path.join(directory, name), bytes);
  return `/realizacje/${name}`;
}

function refresh() {
  revalidatePath("/");
  revalidatePath("/admin");
  revalidatePath("/admin/realizacje");
}

function realizationBack(id: string, query: string) {
  const path = id ? `/admin/realizacje/${id}` : "/admin/realizacje/nowa";
  redirect(`${path}?${query}`);
}

async function guard() {
  if (!(await isAdmin())) redirect("/admin/logowanie");
}

export async function login(formData: FormData) {
  const password = text(formData, "password", 200);
  const matches = await passwordMatches(password);
  await new Promise((resolve) => setTimeout(resolve, matches ? 0 : 600));
  if (!matches) redirect("/admin/logowanie?blad=haslo");
  await setAdminSession();
  redirect("/admin");
}

export async function logout() {
  await clearAdminSession();
  redirect("/admin/logowanie");
}

export async function saveRealization(formData: FormData) {
  await guard();
  const items = await readRealizations();
  const requestedId = text(formData, "id", 60);
  const title = text(formData, "title", 120);
  const place = text(formData, "place", 80);
  const description = text(formData, "description", 800);
  const imageAlt = text(formData, "imageAlt", 180);
  const serviceValue = text(formData, "serviceId", 40);
  const serviceId = isServiceId(serviceValue) ? serviceValue : "";

  if (title.length < 2 || description.length < 2) {
    realizationBack(requestedId, "blad=pola");
  }

  const id = requestedId || slug(title);
  const current = items.find((item) => item.id === id);
  const removed = new Set(formData.getAll("remove").filter((value) => typeof value === "string"));
  const kept: RealizationPhoto[] = [];
  if (current?.image && !removed.has(current.image)) {
    kept.push({ src: current.image, alt: imageAlt || current.imageAlt });
  }
  for (const frame of current?.gallery ?? []) {
    if (!removed.has(frame.src)) kept.push(frame);
  }

  const uploads = formData
    .getAll("photos")
    .filter((value): value is File => value instanceof File && value.size > 0);

  if (kept.length + uploads.length > MAX_PHOTOS) realizationBack(id, "blad=limit");
  if (uploads.some((file) => !file.type.startsWith("image/") || file.size > MAX_BYTES)) {
    realizationBack(id, "blad=plik");
  }

  const added: RealizationPhoto[] = [];
  for (const file of uploads) {
    const src = await saveUpload(file, id);
    added.push({ src, alt: imageAlt || title });
  }

  const frames = [...kept, ...added];
  const [cover, ...gallery] = frames;
  const next: Realization = {
    id,
    title,
    place,
    description,
    serviceId,
    image: cover?.src ?? "",
    imageAlt: imageAlt || title,
    gallery,
    placeholder: !cover,
    exampleSlot: false,
  };

  const without = items.filter((item) => item.id !== id);
  try {
    await writeRealizations([...without, next]);
  } catch {
    realizationBack(id, "blad=dysk");
  }
  refresh();
  redirect(`/admin/realizacje/${id}?zapis=1`);
}

export async function deleteRealization(formData: FormData) {
  await guard();
  const id = text(formData, "id", 60);
  const items = await readRealizations();
  try {
    await writeRealizations(items.filter((item) => item.id !== id));
  } catch {
    redirect("/admin/realizacje?blad=dysk");
  }
  refresh();
  redirect("/admin/realizacje?zapis=1");
}
