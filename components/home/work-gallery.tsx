"use client";

import { useEffect, useState } from "react";

import type { WorkPhoto } from "@/lib/work-photos";

export function WorkGallery({ photos }: { photos: readonly WorkPhoto[] }) {
  const [open, setOpen] = useState<number | null>(null);
  const current = open === null ? null : photos[open];

  useEffect(() => {
    if (open === null) return;
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") setOpen(null);
      if (event.key === "ArrowRight") setOpen((index) => (index === null ? index : (index + 1) % photos.length));
      if (event.key === "ArrowLeft") {
        setOpen((index) => (index === null ? index : (index - 1 + photos.length) % photos.length));
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, photos.length]);

  return (
    <>
      <ul className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:mt-8 lg:grid-cols-4">
        {photos.map((photo, index) => (
          <li key={photo.src}>
            <button
              type="button"
              onClick={() => setOpen(index)}
              aria-label="Powiększ zdjęcie realizacji"
              className="block w-full overflow-hidden rounded-2xl bg-[#e7eef6] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2563eb]"
            >
              <img
                src={photo.src}
                alt={photo.alt}
                width={800}
                height={600}
                loading={index < 4 ? "eager" : "lazy"}
                className="aspect-[4/3] w-full object-cover"
              />
            </button>
          </li>
        ))}
      </ul>
      {current ? (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#071428]/80 p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Powiększone zdjęcie realizacji"
          onClick={() => setOpen(null)}
        >
          <div className="relative max-h-[90vh] max-w-5xl" onClick={(event) => event.stopPropagation()}>
            <img src={current.src} alt={current.alt} className="max-h-[90vh] w-auto max-w-full rounded-2xl object-contain" />
            <button
              type="button"
              onClick={() => setOpen(null)}
              className="absolute top-3 right-3 inline-flex min-h-11 items-center rounded-full bg-white px-4 text-sm font-semibold text-[#071428]"
            >
              Zamknij
            </button>
            {photos.length > 1 ? (
              <>
                <button
                  type="button"
                  onClick={() => setOpen((index) => (index === null ? index : (index - 1 + photos.length) % photos.length))}
                  className="absolute top-1/2 left-3 inline-flex min-h-11 -translate-y-1/2 items-center rounded-full bg-white px-4 text-sm font-semibold text-[#071428]"
                >
                  Poprzednie
                </button>
                <button
                  type="button"
                  onClick={() => setOpen((index) => (index === null ? index : (index + 1) % photos.length))}
                  className="absolute top-1/2 right-3 inline-flex min-h-11 -translate-y-1/2 items-center rounded-full bg-white px-4 text-sm font-semibold text-[#071428]"
                >
                  Następne
                </button>
              </>
            ) : null}
          </div>
        </div>
      ) : null}
    </>
  );
}
