"use client";

import { useEffect, useState } from "react";

import type { Compare, WorkPhoto } from "@/lib/work-photos";

const previewCount = 4;

function Marks({ kind }: { kind?: Compare }) {
  if (!kind) return null;
  if (kind === "stack") {
    return (
      <>
        <span className="compare-label top-3 left-3" style={{ bottom: "auto" }}>
          Przed
        </span>
        <span className="compare-label bottom-3 left-3">Po</span>
      </>
    );
  }
  if (kind === "quad") {
    return (
      <>
        <span className="compare-label top-3 left-3" style={{ bottom: "auto" }}>
          Przed
        </span>
        <span className="compare-label right-3 bottom-3">Po</span>
      </>
    );
  }
  if (kind === "flip") {
    return (
      <>
        <span className="compare-label bottom-3 left-3">Po</span>
        <span className="compare-label right-3 bottom-3">Przed</span>
      </>
    );
  }
  return (
    <>
      <span className="compare-label bottom-3 left-3">Przed</span>
      <span className="compare-label right-3 bottom-3">Po</span>
    </>
  );
}

export function WorkGallery({ photos }: { photos: readonly WorkPhoto[] }) {
  const [open, setOpen] = useState<number | null>(null);
  const [expanded, setExpanded] = useState(false);
  const current = open === null ? null : photos[open];
  const visible = expanded ? photos : photos.slice(0, previewCount);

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
      <ul className="mt-6 grid gap-4 sm:grid-cols-2 lg:mt-8">
        {visible.map((photo, index) => (
          <li key={photo.src}>
            <button
              type="button"
              onClick={() => setOpen(index)}
              aria-label="Powiększ zdjęcie realizacji"
              className="relative flex w-full items-center justify-center overflow-hidden rounded-2xl bg-[#e7eef6] p-2 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2563eb]"
            >
              <img
                src={photo.src}
                alt={photo.alt}
                width={1200}
                height={1600}
                loading={index < 2 ? "eager" : "lazy"}
                className="max-h-[28rem] w-full object-contain"
              />
              <Marks kind={photo.compare} />
            </button>
          </li>
        ))}
      </ul>
      {photos.length > previewCount ? (
        <button
          type="button"
          onClick={() => setExpanded((value) => !value)}
          className="mx-auto mt-5 flex min-h-11 items-center justify-center rounded-full border border-[#c7d2fe] bg-white px-5 text-sm font-semibold text-[#1e3a8a]"
        >
          {expanded ? "Zwiń realizacje" : `Pokaż wszystkie realizacje (${photos.length})`}
        </button>
      ) : null}
      {current ? (
        <div
          className="fixed inset-0 z-50 flex flex-col bg-[#071428]/92"
          role="dialog"
          aria-modal="true"
          aria-label="Powiększone zdjęcie realizacji"
          onClick={() => setOpen(null)}
        >
          <div className="flex justify-end p-3" onClick={(event) => event.stopPropagation()}>
            <button
              type="button"
              onClick={() => setOpen(null)}
              className="inline-flex min-h-11 items-center rounded-full bg-white px-4 text-sm font-semibold text-[#071428]"
            >
              Zamknij
            </button>
          </div>
          <div className="flex min-h-0 flex-1 items-center justify-center gap-2 px-3 pb-4" onClick={(event) => event.stopPropagation()}>
            {photos.length > 1 ? (
              <button
                type="button"
                onClick={() => setOpen((index) => (index === null ? index : (index - 1 + photos.length) % photos.length))}
                className="inline-flex min-h-11 shrink-0 items-center rounded-full bg-white px-4 text-sm font-semibold text-[#071428]"
              >
                Poprzednie
              </button>
            ) : null}
            <span className="relative inline-flex max-h-full min-w-0 max-w-full">
              <img src={current.src} alt={current.alt} className="max-h-[calc(100vh-7rem)] max-w-full object-contain" />
              <Marks kind={current.compare} />
            </span>
            {photos.length > 1 ? (
              <button
                type="button"
                onClick={() => setOpen((index) => (index === null ? index : (index + 1) % photos.length))}
                className="inline-flex min-h-11 shrink-0 items-center rounded-full bg-white px-4 text-sm font-semibold text-[#071428]"
              >
                Następne
              </button>
            ) : null}
          </div>
        </div>
      ) : null}
    </>
  );
}
