"use client";

import { useRouter } from "next/navigation";
import { useRef, useState, useTransition } from "react";

import { saveHero } from "@/app/actions/showcase";
import type { HeroSlide } from "@/lib/hero-store";

export function HeroForm({ slides }: { slides: HeroSlide[] }) {
  const [items, setItems] = useState(slides);
  const [names, setNames] = useState<string[]>([]);
  const filesRef = useRef<HTMLInputElement>(null);
  const [message, setMessage] = useState("");
  const [ok, setOk] = useState(false);
  const [pending, startTransition] = useTransition();
  const router = useRouter();

  function move(index: number, delta: number) {
    const next = index + delta;
    if (next < 0 || next >= items.length) return;
    const copy = [...items];
    const [row] = copy.splice(index, 1);
    if (!row) return;
    copy.splice(next, 0, row);
    setItems(copy);
  }

  return (
    <form
      action={(formData) => {
        startTransition(async () => {
          const result = await saveHero(formData);
          setOk(result.ok);
          setMessage(result.message);
          if (result.ok) {
            setItems(result.slides);
            setNames([]);
            if (filesRef.current) filesRef.current.value = "";
            router.refresh();
          }
        });
      }}
      className="space-y-4 rounded-2xl border border-[#d7e2ee] bg-white p-5"
    >
      <div>
        <h2 className="text-lg font-bold">Zdjęcia w nagłówku</h2>
        <p className="mt-1 text-sm text-[#3d4f66]">Te slajdy są na górze strony. Możesz je usunąć, ułożyć i dopisać podpis.</p>
      </div>
      <ul className="space-y-3">
        {items.map((slide, index) => (
          <li key={slide.src} className="grid gap-3 rounded-xl border border-[#d7e2ee] p-3 sm:grid-cols-[6rem_1fr]">
            <img src={slide.src} alt="" className="aspect-square w-full rounded-lg object-cover" />
            <div className="space-y-2">
              <div className="flex flex-wrap gap-2">
                <button type="button" className="min-h-10 rounded-full border border-[#d7e2ee] px-3 text-sm font-semibold" onClick={() => move(index, -1)} disabled={index === 0}>
                  Wyżej
                </button>
                <button type="button" className="min-h-10 rounded-full border border-[#d7e2ee] px-3 text-sm font-semibold" onClick={() => move(index, 1)} disabled={index === items.length - 1}>
                  Niżej
                </button>
              </div>
              <input type="hidden" name="slideSrc" value={slide.src} />
              <label className="block text-sm font-semibold">
                Miejscowość
                <input name="slidePlace" defaultValue={slide.place} className="mt-1 min-h-11 w-full rounded-xl border border-[#d7e2ee] px-3 font-normal" />
              </label>
              <label className="block text-sm font-semibold">
                Podpis pod zdjęciem
                <input name="slideCaption" defaultValue={slide.caption} className="mt-1 min-h-11 w-full rounded-xl border border-[#d7e2ee] px-3 font-normal" />
              </label>
              <label className="block text-sm font-semibold">
                Opis zdjęcia
                <input name="slideAlt" defaultValue={slide.alt} className="mt-1 min-h-11 w-full rounded-xl border border-[#d7e2ee] px-3 font-normal" />
              </label>
              <label className="flex min-h-11 items-center gap-2 text-sm">
                <input type="checkbox" name="slideCompare" value={slide.src} defaultChecked={slide.compare} />
                Na zdjęciu widać przed i po
              </label>
              <label className="flex min-h-11 items-center gap-2 text-sm">
                <input type="checkbox" name="slideRemove" value={slide.src} />
                Usuń z nagłówka
              </label>
            </div>
          </li>
        ))}
      </ul>
      <label className="block text-sm font-semibold">
        Dodaj zdjęcia
        <input
          ref={filesRef}
          name="photos"
          type="file"
          accept="image/*"
          multiple
          className="mt-2 block w-full text-sm"
          onChange={(event) => setNames([...(event.target.files ?? [])].map((file) => file.name))}
        />
      </label>
      {names.map((name, index) => (
        <div key={`${name}-${index}`} className="grid gap-2 rounded-xl bg-[#f3f7fb] p-3">
          <p className="truncate text-sm font-semibold">{name}</p>
          <input name="placeNew" placeholder="Miejscowość" className="min-h-11 rounded-xl border border-[#d7e2ee] px-3" />
          <input name="captionNew" placeholder="Podpis" className="min-h-11 rounded-xl border border-[#d7e2ee] px-3" />
          <input name="altNew" placeholder="Opis zdjęcia" className="min-h-11 rounded-xl border border-[#d7e2ee] px-3" />
          <label className="flex min-h-11 items-center gap-2 text-sm">
            <input type="checkbox" name="compareNew" value={String(index)} />
            Przed i po na jednym zdjęciu
          </label>
        </div>
      ))}
      <button type="submit" disabled={pending} className="inline-flex min-h-11 items-center rounded-full bg-gradient-to-r from-[#4C1D95] to-[#2563EB] px-5 font-semibold text-white disabled:opacity-60">
        {pending ? "Zapisuję…" : "Zapisz nagłówek"}
      </button>
      {message ? (
        <p role={ok ? "status" : "alert"} className={ok ? "text-sm font-medium text-[#166534]" : "text-sm font-medium text-red-800"}>
          {message}
        </p>
      ) : null}
    </form>
  );
}
