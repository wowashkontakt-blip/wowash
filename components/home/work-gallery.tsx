"use client";

import { useEffect, useState } from "react";
import { createPortal } from "react-dom";

import { framesOf, type Compare, type Mark, type WorkJob, type WorkPhoto } from "@/lib/work-photos";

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

function Marks({ kind, mark }: { kind?: Compare; mark?: Mark }) {
  if (mark) return <span className="compare-label top-3 left-3">{markText[mark]}</span>;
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
            <p className="text-sm font-semibold">{currentJob.title}</p>
            <p className="text-xs tabular-nums text-white/80">
              {open.photo + 1} / {currentFrames.length}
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
            <Marks kind={current.compare} mark={current.mark} />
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
      <ul className="mt-6 grid gap-4 sm:grid-cols-2 lg:mt-8">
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
                {order.length > 1 ? <span className="font-medium text-[#3d4f66]"> · {photoLabel(order.length)}</span> : null}
              </p>
              <div className="space-y-1 p-1">
                {compared.map((item) => (
                  <Shot key={item.src} photo={item} eager={jobIndex < 2} onClick={() => openAt(item)} />
                ))}
                {przed.length > 0 || po.length > 0 ? <Pairs przed={przed} po={po} onOpen={openAt} /> : null}
                {trwa.map((item) => (
                  <Shot key={item.src} photo={item} onClick={() => openAt(item)} />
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

function Shot({ photo, eager, fitted, onClick }: { photo: WorkPhoto; eager?: boolean; fitted?: boolean; onClick: () => void }) {
  return (
    <button type="button" onClick={onClick} aria-label={photo.alt} className="relative block w-full cursor-zoom-in overflow-hidden rounded-xl text-left">
      <img
        src={photo.src}
        alt={photo.alt}
        width={1200}
        height={1600}
        loading={eager ? "eager" : "lazy"}
        className={fitted ? "aspect-[3/4] w-full object-cover" : "block h-auto w-full"}
      />
      <Marks kind={photo.compare} mark={photo.mark} />
    </button>
  );
}

function Pairs({ przed, po, onOpen }: { przed: WorkPhoto[]; po: WorkPhoto[]; onOpen: (photo: WorkPhoto) => void }) {
  const rows = Math.max(przed.length, po.length);
  return (
    <div className="grid grid-cols-2 gap-1">
      <p className="px-2 pt-1 text-xs font-bold tracking-wide text-[#3d4f66] uppercase">Przed</p>
      <p className="px-2 pt-1 text-xs font-bold tracking-wide text-[#3d4f66] uppercase">Po</p>
      {Array.from({ length: rows }, (_, index) => (
        <span key={przed[index]?.src ?? po[index]?.src ?? index} className="contents">
          {przed[index] ? <Shot photo={przed[index]} fitted onClick={() => onOpen(przed[index])} /> : <span />}
          {po[index] ? <Shot photo={po[index]} fitted onClick={() => onOpen(po[index])} /> : <span />}
        </span>
      ))}
    </div>
  );
}
