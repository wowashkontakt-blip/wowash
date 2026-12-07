"use client";

import { useState } from "react";

import type { PhotoRole, RealizationPhoto } from "@/lib/realizations";
import { cornersFor, separateCorners, type Corner } from "@/lib/work-photos";

const roles: Array<[PhotoRole, string]> = [
  ["przed", "Przed"],
  ["po", "Po"],
  ["razem", "Przed i po na jednym zdjęciu"],
  ["trwa", "W trakcie"],
];

const corners: Array<[Corner, string]> = [
  ["tl", "Lewy górny"],
  ["tr", "Prawy górny"],
  ["bl", "Lewy dolny"],
  ["br", "Prawy dolny"],
];

function prepared(frames: RealizationPhoto[]): RealizationPhoto[] {
  return frames.map((frame) => {
    const guessed = cornersFor(frame.compare);
    const split = separateCorners(frame.przedCorner ?? guessed.przed, frame.poCorner ?? guessed.po);
    return { ...frame, przedCorner: split.przed, poCorner: split.po };
  });
}

export function PhotoList({ frames }: { frames: RealizationPhoto[] }) {
  const [items, setItems] = useState(() => prepared(frames));

  function update(index: number, patch: Partial<RealizationPhoto>) {
    setItems((current) =>
      current.map((item, itemIndex) => {
        if (itemIndex !== index) return item;
        const next = { ...item, ...patch };
        if (next.przedCorner && next.poCorner && next.przedCorner === next.poCorner) {
          const other = separateCorners(next.przedCorner, next.przedCorner).po;
          if (patch.poCorner) next.przedCorner = other;
          else next.poCorner = other;
        }
        return next;
      }),
    );
  }

  function move(index: number, delta: number) {
    const next = index + delta;
    if (next < 0 || next >= items.length) return;
    const copy = [...items];
    const [row] = copy.splice(index, 1);
    if (!row) return;
    copy.splice(next, 0, row);
    setItems(copy);
  }

  if (items.length === 0) return null;

  return (
    <fieldset>
      <legend className="text-sm font-semibold">Zdjęcia tej realizacji</legend>
      <p className="mt-1 text-sm text-[#3d4f66]">Pierwsze zdjęcie jest na wierzchu karty. Kolejność zmieniasz przyciskami. Każde zdjęcie ma własny opis.</p>
      <ul className="mt-3 space-y-3">
        {items.map((frame, index) => (
          <li key={frame.src} className="overflow-hidden rounded-2xl border border-[#d7e2ee] sm:grid sm:grid-cols-[7rem_1fr]">
            <img src={frame.src} alt="" className="aspect-square w-full object-cover sm:aspect-auto sm:h-full" />
            <div className="space-y-2 p-3">
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  className="inline-flex min-h-10 items-center rounded-full border border-[#d7e2ee] px-3 text-sm font-semibold"
                  onClick={() => move(index, -1)}
                  disabled={index === 0}
                >
                  Wyżej
                </button>
                <button
                  type="button"
                  className="inline-flex min-h-10 items-center rounded-full border border-[#d7e2ee] px-3 text-sm font-semibold"
                  onClick={() => move(index, 1)}
                  disabled={index === items.length - 1}
                >
                  Niżej
                </button>
              </div>
              <input type="hidden" name="frameSrc" value={frame.src} />
              <input type="hidden" name="frameCompare" value={frame.compare ?? ""} />
              <input type="hidden" name="framePrzed" value={frame.role === "razem" ? frame.przedCorner ?? "bl" : ""} />
              <input type="hidden" name="framePo" value={frame.role === "razem" ? frame.poCorner ?? "br" : ""} />
              <label className="block text-sm font-semibold">
                Opis tego zdjęcia
                <input name="frameAlt" defaultValue={frame.alt} className="mt-1 min-h-11 w-full rounded-xl border border-[#d7e2ee] px-3 text-base font-normal" />
              </label>
              <label className="block text-sm font-semibold">
                Co widać
                <select
                  name="frameRole"
                  value={frame.role}
                  onChange={(event) => update(index, { role: event.target.value as PhotoRole })}
                  className="mt-1 min-h-11 w-full rounded-xl border border-[#d7e2ee] bg-white px-3 text-base font-normal"
                >
                  {roles.map(([value, label]) => (
                    <option key={value} value={value}>
                      {label}
                    </option>
                  ))}
                </select>
              </label>
              {frame.role === "razem" ? (
                <div className="grid gap-2 sm:grid-cols-2">
                  <label className="block text-sm font-semibold">
                    Róg napisu Przed
                    <select
                      value={frame.przedCorner ?? "bl"}
                      onChange={(event) => update(index, { przedCorner: event.target.value as Corner })}
                      className="mt-1 min-h-11 w-full rounded-xl border border-[#d7e2ee] bg-white px-3 text-base font-normal"
                    >
                      {corners.map(([value, label]) => (
                        <option key={value} value={value}>
                          {label}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label className="block text-sm font-semibold">
                    Róg napisu Po
                    <select
                      value={frame.poCorner ?? "br"}
                      onChange={(event) => update(index, { poCorner: event.target.value as Corner })}
                      className="mt-1 min-h-11 w-full rounded-xl border border-[#d7e2ee] bg-white px-3 text-base font-normal"
                    >
                      {corners.map(([value, label]) => (
                        <option key={value} value={value}>
                          {label}
                        </option>
                      ))}
                    </select>
                  </label>
                </div>
              ) : null}
              <label className="flex min-h-11 items-center gap-2 text-sm">
                <input type="checkbox" name="frameRemove" value={frame.src} />
                Usuń to zdjęcie ze strony
              </label>
            </div>
          </li>
        ))}
      </ul>
    </fieldset>
  );
}
