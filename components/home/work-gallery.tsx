"use client";

import { useEffect, useState } from "react";
import { createPortal } from "react-dom";

import type { Compare, WorkJob, WorkPhoto } from "@/lib/work-photos";

const previewCount = 4;

function photoLabel(count: number) {
  if (count === 1) return "1 zdjęcie";
  const last = count % 10;
  const hundred = count % 100;
  if (last >= 2 && last <= 4 && (hundred < 12 || hundred > 14)) return `${count} zdjęcia`;
  return `${count} zdjęć`;
}

function Marks({ kind }: { kind?: Compare }) {
  if (!kind) return null;
  if (kind === "stack") {
    return (
      <>
        <span className="compare-label top-3 left-3">Przed</span>
        <span className="compare-label bottom-3 left-3">Po</span>
      </>
    );
  }
  if (kind === "quad") {
    return (
      <>
        <span className="compare-label top-3 left-3">Przed</span>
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

export function WorkGallery({ jobs }: { jobs: readonly WorkJob[] }) {
  const [open, setOpen] = useState<{ job: number; photo: number } | null>(null);
  const [expanded, setExpanded] = useState(false);
  const [mounted, setMounted] = useState(false);
  const visible = expanded ? jobs : jobs.slice(0, previewCount);
  const currentJob = open === null ? null : jobs[open.job];
  const current = currentJob?.photos[open?.photo ?? 0] ?? null;

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (open === null) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") setOpen(null);
      if (event.key === "ArrowRight") move(1);
      if (event.key === "ArrowLeft") move(-1);
    }
    function move(delta: number) {
      setOpen((value) => {
        if (value === null) return value;
        const count = jobs[value.job]?.photos.length ?? 0;
        if (count < 2) return value;
        return { job: value.job, photo: (value.photo + delta + count) % count };
      });
    }
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = previous;
      window.removeEventListener("keydown", onKey);
    };
  }, [open, jobs]);

  function step(delta: number) {
    setOpen((value) => {
      if (value === null) return value;
      const count = jobs[value.job]?.photos.length ?? 0;
      if (count < 2) return value;
      return { job: value.job, photo: (value.photo + delta + count) % count };
    });
  }

  const dialog =
    current && currentJob && open !== null ? (
      <div
        className="fixed inset-0 z-[80] flex flex-col bg-[#071428]/80 text-white backdrop-blur-md"
        role="dialog"
        aria-modal="true"
        aria-label={currentJob.title}
        onClick={(event) => {
          if (event.target === event.currentTarget) setOpen(null);
        }}
      >
        <div className="flex items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <div>
            <p className="text-sm font-semibold">{currentJob.title}</p>
            <p className="text-xs tabular-nums text-white/80">
              {open.photo + 1} / {currentJob.photos.length}
            </p>
          </div>
          <button
            type="button"
            onClick={() => setOpen(null)}
            className="inline-flex h-11 items-center rounded-full bg-white px-4 text-sm font-semibold text-[#071428]"
          >
            Zamknij
          </button>
        </div>
        <div
          className="flex min-h-0 flex-1 items-center justify-center gap-3 px-3 sm:gap-5 sm:px-6"
          onClick={(event) => {
            if (event.target === event.currentTarget) setOpen(null);
          }}
        >
          {currentJob.photos.length > 1 ? (
            <button
              type="button"
              onClick={() => step(-1)}
              aria-label="Poprzednie zdjęcie tej realizacji"
              className="hidden h-12 w-12 shrink-0 items-center justify-center rounded-full bg-white text-lg font-semibold text-[#071428] shadow-lg sm:inline-flex"
            >
              ←
            </button>
          ) : null}
          <div className="relative w-max max-w-full">
            <img
              src={current.src}
              alt={current.alt}
              className="max-h-[calc(100svh-8.5rem)] w-auto max-w-full rounded-2xl object-contain shadow-[0_28px_80px_-28px_rgba(0,0,0,0.75)]"
            />
            <Marks kind={current.compare} />
          </div>
          {currentJob.photos.length > 1 ? (
            <button
              type="button"
              onClick={() => step(1)}
              aria-label="Następne zdjęcie tej realizacji"
              className="hidden h-12 w-12 shrink-0 items-center justify-center rounded-full bg-white text-lg font-semibold text-[#071428] shadow-lg sm:inline-flex"
            >
              →
            </button>
          ) : null}
        </div>
        {currentJob.photos.length > 1 ? (
          <div className="flex items-center justify-center gap-3 px-4 pt-2 pb-[max(0.85rem,env(safe-area-inset-bottom))] sm:hidden">
            <button
              type="button"
              onClick={() => step(-1)}
              className="inline-flex min-h-11 items-center rounded-full bg-white px-5 text-sm font-semibold text-[#071428]"
            >
              Poprzednie
            </button>
            <button
              type="button"
              onClick={() => step(1)}
              className="inline-flex min-h-11 items-center rounded-full bg-white px-5 text-sm font-semibold text-[#071428]"
            >
              Następne
            </button>
          </div>
        ) : (
          <div className="h-4" />
        )}
      </div>
    ) : null;

  return (
    <>
      <ul className="mt-6 grid gap-4 sm:grid-cols-2 lg:mt-8">
        {visible.map((job, jobIndex) => {
          const cover = job.photos[0];
          const rest = job.photos.slice(1);
          if (!cover) return null;
          return (
            <li
              key={job.id}
              className="overflow-hidden rounded-[1.35rem] bg-white shadow-[0_18px_40px_-28px_rgba(7,20,40,0.45)] ring-1 ring-black/5"
            >
              <button
                type="button"
                onClick={() => setOpen({ job: jobIndex, photo: 0 })}
                aria-label={`Powiększ: ${job.title}`}
                className="group relative block w-full cursor-zoom-in text-left"
              >
                <Frame photo={cover} eager={jobIndex < 2} />
                <span className="pointer-events-none absolute top-3 right-3 rounded-full bg-white/94 px-3 py-1 text-xs font-semibold text-[#071428] opacity-0 shadow-sm ring-1 ring-black/5 transition group-hover:opacity-100 group-focus-visible:opacity-100">
                  Powiększ
                </span>
              </button>
              {rest.length > 0 ? (
                <ul className="grid grid-cols-3 gap-1 p-1">
                  {rest.map((photo, index) => (
                    <li key={photo.src}>
                      <button
                        type="button"
                        onClick={() => setOpen({ job: jobIndex, photo: index + 1 })}
                        aria-label={`${job.title}, zdjęcie ${index + 2}`}
                        className="block w-full cursor-zoom-in overflow-hidden rounded-xl"
                      >
                        <img src={photo.src} alt={photo.alt} className="aspect-[4/3] w-full object-cover" />
                      </button>
                    </li>
                  ))}
                </ul>
              ) : null}
              <p className="px-4 py-3 text-sm font-semibold text-[#071428]">
                {job.title}
                {job.photos.length > 1 ? (
                  <span className="font-medium text-[#3d4f66]"> · {photoLabel(job.photos.length)}</span>
                ) : null}
              </p>
            </li>
          );
        })}
      </ul>
      {jobs.length > previewCount ? (
        <button
          type="button"
          onClick={() => setExpanded((value) => !value)}
          className="mx-auto mt-5 flex min-h-11 items-center justify-center rounded-full border border-[#c7d2fe] bg-white px-5 text-sm font-semibold text-[#1e3a8a]"
        >
          {expanded ? "Zwiń realizacje" : `Pokaż wszystkie realizacje (${jobs.length})`}
        </button>
      ) : null}
      {mounted && dialog ? createPortal(dialog, document.body) : null}
    </>
  );
}

function Frame({ photo, eager }: { photo: WorkPhoto; eager: boolean }) {
  return (
    <span className="relative block">
      <img
        src={photo.src}
        alt={photo.alt}
        width={1200}
        height={1600}
        loading={eager ? "eager" : "lazy"}
        className="block h-auto w-full"
      />
      <Marks kind={photo.compare} />
    </span>
  );
}
