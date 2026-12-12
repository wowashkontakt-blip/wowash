"use server";

import { randomBytes } from "crypto";
import { mkdir, writeFile } from "fs/promises";
import path from "path";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import { passwordMatches } from "@/lib/admin-password";
import { clearAdminSession, isAdmin, setAdminSession } from "@/lib/admin-session";
import { allowAdminWrite } from "@/lib/admin-write-guard";
import { deleteMedia, uploadMedia } from "@/lib/cloud-state";
import { imageContentType, imageExtension, imageKind } from "@/lib/image-bytes";
import { IMAGE_BYTES_MAX, NEW_UPLOADS_MAX, REALIZATION_PHOTOS_MAX, imageFilesFrom, uploadsWithinBudget } from "@/lib/limits";
import { clientIp, clearMarks, ipHash, blocked, mark } from "@/lib/rate-limit";
import { changeRealizations, readRealizationsForEdit } from "@/lib/realizations-store";
import type { PhotoRole, Realization, RealizationPhoto } from "@/lib/realizations";
import { separateCorners, type Corner } from "@/lib/work-photos";
import { isServiceId } from "@/lib/services";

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

async function saveUpload(file: File, id: string): Promise<string | null> {
  if (file.size <= 0 || file.size > IMAGE_BYTES_MAX) return null;
  const bytes = Buffer.from(await file.arrayBuffer());
  if (bytes.length > IMAGE_BYTES_MAX) return null;
  const kind = imageKind(bytes);
  if (!kind) return null;
  const name = `${id}-${randomBytes(4).toString("hex")}${imageExtension(kind)}`;
  const remote = await uploadMedia(name, bytes, imageContentType(kind));
  if (remote) return remote;
  if (process.env.VERCEL) return null;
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

function parseRole(value: string): PhotoRole {
  if (value === "przed" || value === "po" || value === "trwa" || value === "razem") return value;
  return "po";
}

function parseCorner(value: string): Corner | undefined {
  if (value === "tl" || value === "tr" || value === "bl" || value === "br") return value;
  return undefined;
}

function parseCompare(value: string): RealizationPhoto["compare"] | undefined {
  if (value === "side" || value === "stack" || value === "quad" || value === "flip") return value;
  return undefined;
}

function realizationBack(id: string, query: string): never {
  const path = id ? `/admin/realizacje/${id}` : "/admin/realizacje/nowa";
  redirect(`${path}?${query}`);
}

async function guard() {
  if (!(await isAdmin())) redirect("/admin/logowanie");
}

export async function login(formData: FormData) {
  const password = text(formData, "password", 200);
  const limitKey = `login:${ipHash(await clientIp())}`;
  if (await blocked(limitKey, 8, 15 * 60 * 1000)) {
    await new Promise((resolve) => setTimeout(resolve, 600));
    redirect("/admin/logowanie?blad=limit");
  }
  const matches = await passwordMatches(password);
  if (!matches) {
    await mark(limitKey);
    await new Promise((resolve) => setTimeout(resolve, 600));
    redirect("/admin/logowanie?blad=haslo");
  }
  await clearMarks(limitKey);
  const opened = await setAdminSession();
  if (!opened) redirect("/admin/logowanie?blad=sesja");
  redirect("/admin");
}

export async function logout() {
  await clearAdminSession();
  redirect("/admin/logowanie");
}

export async function saveRealization(formData: FormData) {
  await guard();
  if (!(await allowAdminWrite())) realizationBack(text(formData, "id", 60), "blad=limit");
  const requestedId = text(formData, "id", 60);
  const title = text(formData, "title", 120);
  const place = text(formData, "place", 160);
  const description = text(formData, "description", 1200);
  const serviceValue = text(formData, "serviceId", 40);
  const serviceId = isServiceId(serviceValue) ? serviceValue : "";

  if (title.length < 2 || description.length < 2) {
    realizationBack(requestedId, "blad=pola");
  }

  const items = await readRealizationsForEdit();
  if (!items) realizationBack(requestedId, "blad=baza");
  let id = requestedId || slug(title);
  if (!requestedId && items.some((item) => item.id === id)) id = `${id}-${randomBytes(2).toString("hex")}`;
  const current = items.find((item) => item.id === id);
  const removed = new Set(
    formData.getAll("frameRemove").filter((value): value is string => typeof value === "string"),
  );
  const frameSrc = formData.getAll("frameSrc").map(String);
  const frameAlt = formData.getAll("frameAlt").map((value) => String(value).trim().slice(0, 180));
  const frameRole = formData.getAll("frameRole").map((value) => parseRole(String(value)));
  const frameCompare = formData.getAll("frameCompare").map(String);
  const framePrzed = formData.getAll("framePrzed").map(String);
  const framePo = formData.getAll("framePo").map(String);
  const known = new Map(
    [
      ...(current?.image
        ? [{ src: current.image, alt: current.imageAlt, role: current.imageRole, compare: current.imageCompare }]
        : []),
      ...(current?.gallery ?? []),
    ].map((frame) => [frame.src, frame]),
  );
  const kept: RealizationPhoto[] = [];
  for (const [index, src] of frameSrc.entries()) {
    if (!known.has(src) || removed.has(src)) continue;
    const role = frameRole[index] ?? "po";
    const compare = frameCompare[index];
    const rawPrzed = role === "razem" ? parseCorner(framePrzed[index] ?? "") : undefined;
    const rawPo = role === "razem" ? parseCorner(framePo[index] ?? "") : undefined;
    const split = rawPrzed && rawPo ? separateCorners(rawPrzed, rawPo) : null;
    const przedCorner = split?.przed ?? rawPrzed;
    const poCorner = split?.po ?? rawPo;
    kept.push({
      src,
      alt: frameAlt[index] || title,
      role,
      compare: role === "razem" ? parseCompare(compare) : undefined,
      przedCorner,
      poCorner,
    });
  }

  const uploads = imageFilesFrom(formData).slice(0, NEW_UPLOADS_MAX);
  const newRoles = formData.getAll("roleNew").map((value) => parseRole(String(value)));
  const newAlts = formData.getAll("altNew").map((value) => String(value).trim().slice(0, 180));
  const newPrzed = formData.getAll("przedNew").map(String);
  const newPo = formData.getAll("poNew").map(String);

  if (kept.length + uploads.length > REALIZATION_PHOTOS_MAX) realizationBack(id, "blad=limit");
  if (!uploadsWithinBudget(uploads) || uploads.some((file) => !file.type.startsWith("image/"))) {
    realizationBack(id, "blad=plik");
  }

  const added: RealizationPhoto[] = [];
  for (const [index, file] of uploads.entries()) {
    const src = await saveUpload(file, id);
    if (!src) realizationBack(id, "blad=plik");
    else {
      const role = newRoles[index] ?? "po";
      const rawPrzed = role === "razem" ? parseCorner(newPrzed[index] ?? "") : undefined;
      const rawPo = role === "razem" ? parseCorner(newPo[index] ?? "") : undefined;
      const split = rawPrzed && rawPo ? separateCorners(rawPrzed, rawPo) : null;
      added.push({
        src,
        alt: newAlts[index] || title,
        role,
        przedCorner: split?.przed ?? rawPrzed,
        poCorner: split?.po ?? rawPo,
      });
    }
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
    imageAlt: cover?.alt || title,
    imageRole: cover?.role ?? "razem",
    imageCompare: cover?.compare,
    imagePrzedCorner: cover?.przedCorner,
    imagePoCorner: cover?.poCorner,
    gallery,
    placeholder: !cover,
    exampleSlot: false,
  };

  try {
    await changeRealizations(
      (current) => [...current.filter((item) => item.id !== id), next],
      (current) => current.some((item) => item.id === id && item.image === next.image && item.description === description),
    );
  } catch {
    realizationBack(id, "blad=dysk");
  }
  for (const src of removed) {
    if (!frames.some((frame) => frame.src === src)) void deleteMedia(src);
  }
  refresh();
  redirect(`/admin/realizacje/${id}?zapis=1`);
}

export async function deleteRealization(formData: FormData) {
  await guard();
  if (!(await allowAdminWrite())) redirect("/admin/realizacje?blad=limit");
  const id = text(formData, "id", 60);
  const items = await readRealizationsForEdit();
  if (!items) redirect("/admin/realizacje?blad=baza");
  const current = items.find((item) => item.id === id);
  try {
    await changeRealizations(
      (currentItems) => currentItems.filter((item) => item.id !== id),
      (currentItems) => !currentItems.some((item) => item.id === id),
    );
  } catch {
    redirect("/admin/realizacje?blad=dysk");
  }
  if (current) {
    void deleteMedia(current.image);
    for (const frame of current.gallery) void deleteMedia(frame.src);
  }
  refresh();
  redirect("/admin/realizacje?zapis=1");
}
