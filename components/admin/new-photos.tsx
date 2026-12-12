"use client";

import { useState } from "react";

import type { PhotoRole } from "@/lib/realizations";
import { separateCorners, type Corner } from "@/lib/work-photos";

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

type Draft = { name: string; role: PhotoRole; przed: Corner; po: Corner };

export function NewPhotos({ inputId }: { inputId: string }) {
  const [items, setItems] = useState<Draft[]>([]);

  return (
    <div>
      <label className="block text-sm font-semibold" htmlFor={inputId}>
        Dodaj zdjęcia
        <input
          id={inputId}
          name="photos"
          type="file"
          accept="image/*"
          multiple
          className="mt-2 block w-full text-sm file:mr-3 file:inline-flex file:min-h-11 file:items-center file:rounded-full file:border-0 file:bg-[#eef4fa] file:px-4 file:font-semibold"
          onChange={(event) =>
            setItems(
              [...(event.target.files ?? [])].map((file, index) => ({
                name: file.name,
                role: index === 0 ? "przed" : "po",
                przed: "bl",
                po: "br",
              })),
            )
          }
        />
        <span className="mt-1 block text-sm font-normal text-[#3d4f66]">
          Najwyżej 3 nowe pliki na jeden zapis (serwer Vercel). Przy każdym ustaw przed / po. Na karcie łącznie do 8
          zdjęć — każde po zmniejszeniu ok. 1,2 MB.
        </span>
      </label>
      {items.length > 0 ? (
        <ul className="mt-3 space-y-2">
          {items.map((item, index) => (
            <li key={`${item.name}-${index}`} className="space-y-2 rounded-xl border border-[#d7e2ee] p-3">
              <p className="truncate text-sm font-semibold">{item.name}</p>
              <label className="block text-sm">
                Opis tego zdjęcia
                <input name="altNew" className="mt-1 min-h-11 w-full rounded-xl border border-[#d7e2ee] px-3" />
              </label>
              <label className="block text-sm">
                Co widać
                <select
                  name="roleNew"
                  value={item.role}
                  onChange={(event) =>
                    setItems((current) =>
                      current.map((row, rowIndex) => (rowIndex === index ? { ...row, role: event.target.value as PhotoRole } : row)),
                    )
                  }
                  className="mt-1 min-h-11 w-full rounded-xl border border-[#d7e2ee] bg-white px-3 text-sm"
                >
                  {roles.map(([value, label]) => (
                    <option key={value} value={value}>
                      {label}
                    </option>
                  ))}
                </select>
              </label>
              <input type="hidden" name="przedNew" value={item.role === "razem" ? item.przed : ""} />
              <input type="hidden" name="poNew" value={item.role === "razem" ? item.po : ""} />
              {item.role === "razem" ? (
                <div className="grid gap-2 sm:grid-cols-2">
                  <label className="block text-sm">
                    Róg napisu Przed
                    <select
                      value={item.przed}
                      onChange={(event) =>
                        setItems((current) =>
                          current.map((row, rowIndex) => {
                            if (rowIndex !== index) return row;
                            const przed = event.target.value as Corner;
                            return { ...row, ...separateCorners(przed, przed === row.po ? przed : row.po) };
                          }),
                        )
                      }
                      className="mt-1 min-h-11 w-full rounded-xl border border-[#d7e2ee] bg-white px-3 text-sm"
                    >
                      {corners.map(([value, label]) => (
                        <option key={value} value={value}>
                          {label}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label className="block text-sm">
                    Róg napisu Po
                    <select
                      value={item.po}
                      onChange={(event) =>
                        setItems((current) =>
                          current.map((row, rowIndex) => {
                            if (rowIndex !== index) return row;
                            const po = event.target.value as Corner;
                            if (po !== row.przed) return { ...row, po };
                            return { ...row, przed: separateCorners(po, po).po, po };
                          }),
                        )
                      }
                      className="mt-1 min-h-11 w-full rounded-xl border border-[#d7e2ee] bg-white px-3 text-sm"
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
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}
