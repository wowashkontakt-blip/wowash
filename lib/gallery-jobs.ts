import type { Realization, RealizationPhoto } from "@/lib/realizations";
import { clientJobs, type WorkJob, type WorkPhoto } from "@/lib/work-photos";

function roleOf(photo: WorkPhoto): RealizationPhoto["role"] {
  if (photo.compare) return "razem";
  return photo.mark ?? "po";
}

export function galleryRealizations(): Realization[] {
  return clientJobs.map((job) => {
    const [cover, ...rest] = job.photos;
    return {
      id: job.id,
      title: job.title,
      place: "",
      description: job.title,
      serviceId: "",
      image: cover?.src ?? "",
      imageAlt: cover?.alt ?? job.title,
      imageRole: cover ? roleOf(cover) : "razem",
      imageCompare: cover?.compare,
      imagePrzedCorner: cover?.przedCorner,
      imagePoCorner: cover?.poCorner,
      gallery: rest.map((photo) => ({
        src: photo.src,
        alt: photo.alt,
        role: roleOf(photo),
        compare: photo.compare,
        przedCorner: photo.przedCorner,
        poCorner: photo.poCorner,
      })),
      placeholder: !cover,
      exampleSlot: false,
    };
  });
}

export function realizationJobs(items: readonly Realization[]): WorkJob[] {
  return items.flatMap((item) => {
    const frames = [
      item.image
        ? {
            src: item.image,
            alt: item.imageAlt || item.title,
            role: item.imageRole,
            compare: item.imageCompare,
            przedCorner: item.imagePrzedCorner,
            poCorner: item.imagePoCorner,
          }
        : null,
      ...item.gallery,
    ].filter((frame): frame is RealizationPhoto => frame !== null && Boolean(frame.src));
    if (!frames.length) {
      return [{ id: item.id, title: item.title, place: item.place, description: item.description, photos: [] }];
    }
    return [
      {
        id: item.id,
        title: item.title,
        place: item.place,
        description: item.description,
        photos: frames.map((frame) => ({
          src: frame.src,
          alt: frame.alt || item.title,
          mark: frame.role === "razem" ? undefined : frame.role,
          compare: frame.role === "razem" ? frame.compare ?? "side" : undefined,
          przedCorner: frame.role === "razem" ? frame.przedCorner : undefined,
          poCorner: frame.role === "razem" ? frame.poCorner : undefined,
        })),
      },
    ];
  });
}
