"use server";

import { randomBytes } from "crypto";
import { mkdir, writeFile } from "fs/promises";
import path from "path";
import { revalidatePath } from "next/cache";

import { isAdmin } from "@/lib/admin-session";
import { adminWriteBusy, allowAdminWrite } from "@/lib/admin-write-guard";
import { loadCloud, uploadMedia } from "@/lib/cloud-state";
import { heroSlidesFrom, writeHeroSlides, type HeroSlide } from "@/lib/hero-store";
import { imageContentType, imageExtension, imageKind } from "@/lib/image-bytes";
import {
  HERO_SLIDES_MAX,
  IMAGE_BYTES_MAX,
  NEW_UPLOADS_MAX,
  imageFilesFrom,
  uploadsWithinBudget,
} from "@/lib/limits";
import { reviewsStoreOpen, writeStoredReviews, type StoredReview } from "@/lib/reviews-store";

async function saveUpload(file: File): Promise<string | null> {
  if (file.size <= 0 || file.size > IMAGE_BYTES_MAX) return null;
  const bytes = Buffer.from(await file.arrayBuffer());
  if (bytes.length > IMAGE_BYTES_MAX) return null;
  const kind = imageKind(bytes);
  if (!kind) return null;
  const name = `hero-${randomBytes(4).toString("hex")}${imageExtension(kind)}`;
  const remote = await uploadMedia(name, bytes, imageContentType(kind));
  if (remote) return remote;
  if (process.env.VERCEL) return null;
  const directory = path.join(process.cwd(), "public", "realizacje");
  await mkdir(directory, { recursive: true });
  await writeFile(path.join(directory, name), bytes);
  return `/realizacje/${name}`;
}

export async function saveHero(formData: FormData) {
  if (!(await isAdmin())) return { ok: false as const, message: "Zaloguj się ponownie." };
  if (!(await allowAdminWrite())) return { ok: false as const, message: adminWriteBusy };
  const stored = await loadCloud<unknown>("hero");
  if (!stored.ok) {
    return { ok: false as const, message: "Baza nie odpowiedziała. Nie zapisałem nagłówka, żeby nie wgrać starej wersji." };
  }
  const current = heroSlidesFrom(stored.value);
  if (!current) {
    return { ok: false as const, message: "Baza nie odpowiedziała. Nie zapisałem nagłówka, żeby nie wgrać starej wersji." };
  }
  const known = new Map(current.map((slide) => [slide.src, slide]));
  const srcs = formData.getAll("slideSrc").map(String);
  const removed = new Set(formData.getAll("slideRemove").map(String));
  const compare = new Set(formData.getAll("slideCompare").map(String));
  const alts = formData.getAll("slideAlt").map((value) => String(value).trim().slice(0, 180));
  const places = formData.getAll("slidePlace").map((value) => String(value).trim().slice(0, 80));
  const captions = formData.getAll("slideCaption").map((value) => String(value).trim().slice(0, 80));
  const slides: HeroSlide[] = [];
  srcs.forEach((src, index) => {
    if (!known.has(src) || removed.has(src) || slides.some((item) => item.src === src)) return;
    slides.push({
      src,
      alt: alts[index] || known.get(src)?.alt || "",
      place: places[index] || known.get(src)?.place || "",
      caption: captions[index] || known.get(src)?.caption || "",
      compare: compare.has(src),
    });
  });

  const uploads = imageFilesFrom(formData).slice(0, NEW_UPLOADS_MAX);
  if (!uploadsWithinBudget(uploads) || uploads.some((file) => !file.type.startsWith("image/"))) {
    return { ok: false as const, message: "Zdjęcia są za duże albo jest ich za dużo naraz. Zmniejsz pliki i dodaj najwyżej 3 na raz." };
  }
  const newPlaces = formData.getAll("placeNew").map((value) => String(value).trim().slice(0, 80));
  const newCaptions = formData.getAll("captionNew").map((value) => String(value).trim().slice(0, 80));
  const newAlts = formData.getAll("altNew").map((value) => String(value).trim().slice(0, 180));
  const newCompare = new Set(formData.getAll("compareNew").map(String));
  for (const [index, file] of uploads.entries()) {
    if (slides.length >= HERO_SLIDES_MAX) break;
    const src = await saveUpload(file);
    if (!src) return { ok: false as const, message: "Jedno ze zdjęć nie jest obrazem albo jest za duże (max ok. 1,2 MB po zmniejszeniu)." };
    slides.push({
      src,
      alt: newAlts[index] || "Zdjęcie w nagłówku WoWash",
      place: newPlaces[index] || "",
      caption: newCaptions[index] || "",
      compare: newCompare.has(String(index)),
    });
  }

  if (!slides.length) return { ok: false as const, message: "Zostaw przynajmniej jedno zdjęcie w nagłówku." };
  const saved = await writeHeroSlides(slides);
  if (!saved) return { ok: false as const, message: "Zapis nie wszedł." };
  revalidatePath("/");
  revalidatePath("/admin/strona");
  return { ok: true as const, message: "Nagłówek zapisany. Widać go na stronie.", slides };
}

export async function saveReviews(items: StoredReview[]) {
  if (!(await isAdmin())) return { ok: false as const, message: "Zaloguj się ponownie." };
  if (!(await allowAdminWrite())) return { ok: false as const, message: adminWriteBusy };
  if (!(await reviewsStoreOpen())) {
    return { ok: false as const, message: "Baza nie odpowiedziała. Nie zapisałem opinii, żeby nie wgrać starej listy." };
  }
  const clean = items
    .map((item, index) => ({
      id: item.id?.slice(0, 40) || `opinia-${index + 1}`,
      author: item.author.trim().slice(0, 80) || "Klient",
      rating: Math.min(5, Math.max(1, Math.round(item.rating || 5))),
      text: item.text.trim().slice(0, 800),
    }))
    .filter((item) => item.text.length > 1)
    .slice(0, 20);
  if (!clean.length) return { ok: false as const, message: "Zostaw przynajmniej jedną opinię." };
  const saved = await writeStoredReviews(clean);
  if (!saved) return { ok: false as const, message: "Zapis nie wszedł." };
  revalidatePath("/");
  revalidatePath("/admin/strona");
  return { ok: true as const, message: "Opinie zapisane. Widać je na stronie." };
}
