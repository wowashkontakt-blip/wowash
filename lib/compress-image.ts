import { IMAGE_BYTES_MAX } from "@/lib/limits";

/** Browser-side resize so uploads stay under Vercel body limits. */
export async function compressImage(file: File, maxEdge = 1600, maxBytes = IMAGE_BYTES_MAX) {
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, maxEdge / Math.max(bitmap.width, bitmap.height));
  const width = Math.max(1, Math.round(bitmap.width * scale));
  const height = Math.max(1, Math.round(bitmap.height * scale));
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext("2d");
  if (!context) throw new Error("zdjecie");
  context.drawImage(bitmap, 0, 0, width, height);
  bitmap.close();
  let quality = 0.78;
  let blob: Blob | null = null;
  for (let attempt = 0; attempt < 5; attempt += 1) {
    blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/jpeg", quality));
    if (blob && blob.size <= maxBytes) break;
    quality -= 0.12;
  }
  if (!blob) throw new Error("zdjecie");
  if (blob.size > maxBytes) throw new Error("duze");
  const base = file.name.replace(/\.[^.]+$/, "") || "zdjecie";
  return new File([blob], `${base}.jpg`, { type: "image/jpeg" });
}
