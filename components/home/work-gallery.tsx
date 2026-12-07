"use client";

import { useEffect, useState } from "react";
import { createPortal } from "react-dom";

import { cornerClass, cornersFor, framesOf, type Compare, type Corner, type Mark, type WorkJob, type WorkPhoto } from "@/lib/work-photos";

const previewCount = 4;

function photoLabel(count: number) {
  if (count === 1) return "1 zdjęcie";
  const last = count % 10;
  const hundred = count % 100;
  if (last >= 2 && last <= 4 && (hundred < 12 || hundred > 14)) return `${count} zdjęcia`;
  return `${count} zdjęć`;
}

const markText: Record<Mark, string> = {
  przed: "Przed",
  po: "Po",
  trwa: "W trakcie",
};

function Marks({ kind, mark, przedCorner, poCorner }: { kind?: Compare; mark?: Mark; przedCorner?: Corner; poCorner?: Corner }) {
  if (mark) return <span className="compare-label top-3 left-3">{markText[mark]}</span>;
  const placed = przedCorner && poCorner ? { przed: przedCorner, po: poCorner } : kind ? cornersFor(kind) : null;
  if (!placed) return null;
  const stacked = placed.przed === placed.po;
  const nudge = stacked ? (placed.po === "tl" || placed.po === "tr" ? "translate-y-10" : "-translate-y-10") : "";
  return (
    <>
      <span className={`compare-label ${cornerClass[placed.przed]}`}>Przed</span>
      <span className={`compare-label ${cornerClass[placed.po]} ${nudge}`}>Po</span>
    </>
  );
}

export function WorkGallery({ jobs }: { jobs: readonly WorkJob[] }) {
  const [open, setOpen] = useState<{ job: number; photo: number } | null>(null);
  const [expanded, setExpanded] = useState(false);
  const [mounted, setMounted] = useState(false);
  const visible = expanded ? jobs : jobs.slice(0, previewCount);
  const currentJob = open === null ? null : jobs[open.job];
  const currentFrames = currentJob ? framesOf(currentJob) : [];
  const current = open === null ? null : currentFrames[open.photo] ?? null;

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
        const count = jobs[value.job] ? framesOf(jobs[value.job]).length : 0;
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
      const count = jobs[value.job] ? framesOf(jobs[value.job]).length : 0;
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
            <p className="text-sm font-semibold">
              {currentJob.title}
              {currentJob.place ? <span className="font-medium text-white/80"> · {currentJob.place}</span> : null}
            </p>
            <p className="text-xs tabular-nums text-white/80">
              {open.photo + 1} / {currentFrames.length}
            </p>
            {currentJob.description && currentJob.description.trim() !== currentJob.title.trim() ? (
              <p className="mt-1 max-w-md text-xs leading-5 text-white/80">{currentJob.description}</p>
            ) : null}
            {current.alt ? <p className="mt-1 max-w-md text-xs text-white/80">{current.alt}</p> : null}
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
          {currentFrames.length > 1 ? (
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
            <Marks kind={current.compare} mark={current.mark} przedCorner={current.przedCorner} poCorner={current.poCorner} />
          </div>
          {currentFrames.length > 1 ? (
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
        {currentFrames.length > 1 ? (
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
      <ul className="mt-6 grid items-start gap-4 sm:grid-cols-2 lg:mt-8">
        {visible.map((job, jobIndex) => {
          const order = framesOf(job);
          const compared = order.filter((item) => item.compare);
          const przed = order.filter((item) => item.mark === "przed");
          const po = order.filter((item) => item.mark === "po");
          const trwa = order.filter((item) => item.mark === "trwa");
          const openAt = (photo: WorkPhoto) => setOpen({ job: jobIndex, photo: order.indexOf(photo) });
          return (
            <li
              key={job.id}
              className="overflow-hidden rounded-[1.35rem] bg-white shadow-[0_18px_40px_-28px_rgba(7,20,40,0.45)] ring-1 ring-black/5"
            >
              <p className="px-4 pt-3 text-sm font-semibold text-[#071428]">
                {job.title}
                {job.place ? <span className="font-medium text-[#3d4f66]"> · {job.place}</span> : null}
                {order.length > 1 ? <span className="font-medium text-[#3d4f66]"> · {photoLabel(order.length)}</span> : null}
              </p>
              {job.description && job.description.trim() !== job.title.trim() ? (
                <p className="line-clamp-2 px-4 pt-1 text-sm leading-6 text-[#3d4f66]">{job.description}</p>
              ) : null}
              <div className="flex h-[22rem] min-h-0 flex-col gap-1 p-1 sm:h-[26rem]">
                {order.length === 0 ? <p className="px-3 py-6 text-sm text-[#3d4f66]">Zdjęcie do podmiany</p> : null}
                {compared.map((item) => (
                  <div key={item.src} className="min-h-0 flex-1">
                    <Shot photo={item} eager={jobIndex < 2} fill onClick={() => openAt(item)} />
                  </div>
                ))}
                {przed.length > 0 || po.length > 0 ? (
                  <div className="min-h-0 flex-1">
                    <Pairs przed={przed} po={po} onOpen={openAt} />
                  </div>
                ) : null}
                {trwa.map((item) => (
                  <div key={item.src} className="min-h-0 flex-1">
                    <Shot photo={item} fill onClick={() => openAt(item)} />
                  </div>
                ))}
              </div>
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

function Shot({ photo, eager, fill, onClick }: { photo: WorkPhoto; eager?: boolean; fill?: boolean; onClick: () => void }) {
  return (
    <button type="button" onClick={onClick} aria-label={photo.alt} className="relative block h-full w-full cursor-zoom-in overflow-hidden rounded-xl text-left">
      <img
        src={photo.src}
        alt={photo.alt}
        width={1200}
        height={1600}
        loading={eager ? "eager" : "lazy"}
        className={fill ? "h-full w-full object-cover" : "block h-auto w-full"}
      />
      <Marks kind={photo.compare} mark={photo.mark} przedCorner={photo.przedCorner} poCorner={photo.poCorner} />
    </button>
  );
}

function Pairs({ przed, po, onOpen }: { przed: WorkPhoto[]; po: WorkPhoto[]; onOpen: (photo: WorkPhoto) => void }) {
  const columns = [
    przed.length ? { title: "Przed", photos: przed } : null,
    po.length ? { title: "Po", photos: po } : null,
  ].filter((column): column is { title: string; photos: WorkPhoto[] } => column !== null);
  return (
    <div className={columns.length > 1 ? "grid h-full min-h-0 grid-cols-2 gap-1" : "grid h-full min-h-0 gap-1"}>
      {columns.map((column) => (
        <div key={column.title} className="flex h-full min-h-0 flex-col gap-1">
          <p className="shrink-0 px-2 pt-1 text-xs font-bold tracking-wide text-[#3d4f66] uppercase">{column.title}</p>
          <div className="flex min-h-0 flex-1 flex-col gap-1">
            {column.photos.map((item) => (
              <div key={item.src} className="min-h-0 flex-1">
                <Shot photo={item} fill onClick={() => onOpen(item)} />
              </div>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}
