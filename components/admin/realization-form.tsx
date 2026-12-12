"use client";

import { useRef, useState, useTransition } from "react";

import { saveRealization } from "@/app/actions/admin";
import { AdminSaveBar } from "@/components/admin/admin-save-bar";
import { DeleteRealization } from "@/components/admin/delete-realization";
import { NewPhotos } from "@/components/admin/new-photos";
import { PhotoList } from "@/components/admin/photo-list";
import { compressImage } from "@/lib/compress-image";
import type { Realization, RealizationPhoto } from "@/lib/realizations";
import { services as serviceSeed } from "@/lib/services";

const fieldClass = "mt-1 min-h-11 w-full rounded-xl border border-[#d7e2ee] bg-white px-3 text-base";

export function RealizationForm({
  item,
  services = serviceSeed,
}: {
  item?: Realization;
  services?: readonly { id: string; title: string }[];
}) {
  const frames: RealizationPhoto[] = item?.image
    ? [
        {
          src: item.image,
          alt: item.imageAlt,
          role: item.imageRole || "razem",
          compare: item.imageCompare,
          przedCorner: item.imagePrzedCorner,
          poCorner: item.imagePoCorner,
        },
        ...item.gallery,
      ]
    : [];
  const prefix = item?.id ?? "nowa";
  const formRef = useRef<HTMLFormElement>(null);
  const [pending, start] = useTransition();
  const [status, setStatus] = useState("");
  const [error, setError] = useState("");

  function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    setError("");
    setStatus("Przygotowuję zdjęcia…");
    start(async () => {
      try {
        const data = new FormData(form);
        const files = data.getAll("photos").filter((value): value is File => value instanceof File && value.size > 0);
        if (files.length) {
          data.delete("photos");
          for (const file of files) {
            data.append("photos", await compressImage(file));
          }
        }
        setStatus("Zapisuję…");
        await saveRealization(data);
      } catch (cause) {
        const digest = cause && typeof cause === "object" && "digest" in cause ? String(cause.digest) : "";
        if (digest.startsWith("NEXT_REDIRECT")) throw cause;
        setError(cause instanceof Error && cause.message === "duze" ? "Zdjęcie jest za duże nawet po zmniejszeniu." : "Zapis się zawiesił. Spróbuj ponownie.");
        setStatus("");
      }
    });
  }

  return (
    <form ref={formRef} onSubmit={onSubmit} className="space-y-4 rounded-2xl border border-[#d7e2ee] bg-white p-5 pb-28 shadow-sm sm:p-6">
      <div>
        <h2 className="text-2xl">{item ? "Edycja" : "Nowa realizacja"}</h2>
        <p className="mt-1 text-sm text-[#3d4f66]">
          Jedna karta to jedno zlecenie: tytuł, własny opis i lokalizacja. Przy każdym zdjęciu ustaw Przed albo Po. Zapis od razu wchodzi na stronę główną.
        </p>
      </div>
      {item ? <input type="hidden" name="id" value={item.id} /> : null}
      <label className="block text-sm font-semibold" htmlFor={`${prefix}-title`}>
        Tytuł
        <input id={`${prefix}-title`} name="title" required defaultValue={item?.title} className={fieldClass} />
      </label>
      <label className="block text-sm font-semibold" htmlFor={`${prefix}-place`}>
        Lokalizacja
        <input
          id={`${prefix}-place`}
          name="place"
          defaultValue={item?.place}
          placeholder="np. Gosławice, Konin"
          className={fieldClass}
        />
        <span className="mt-1 block text-sm font-normal text-[#3d4f66]">
          Tu wpisz gdzie było zlecenie — miejscowość, dzielnica albo krótki opis miejsca. Zostaw puste, gdy nie podajesz.
        </span>
      </label>
      <label className="block text-sm font-semibold" htmlFor={`${prefix}-service`}>
        Usługa w formularzu wyceny
        <select id={`${prefix}-service`} name="serviceId" defaultValue={item?.serviceId ?? ""} className={fieldClass}>
          <option value="">Bez wstępnego wyboru</option>
          {services.map((service) => (
            <option key={service.id} value={service.id}>
              {service.title}
            </option>
          ))}
        </select>
      </label>
      <label className="block text-sm font-semibold" htmlFor={`${prefix}-description`}>
        Opis
        <textarea
          id={`${prefix}-description`}
          name="description"
          required
          rows={5}
          defaultValue={item?.description}
          placeholder="Co zrobiłeś, jaki był efekt, kontekst zlecenia…"
          className="mt-1 w-full rounded-xl border border-[#d7e2ee] px-3 py-2 text-base"
        />
      </label>
      <PhotoList frames={frames} />
      <NewPhotos inputId={`${prefix}-photos`} />
      {item ? (
        <div className="pt-1">
          <DeleteRealization id={item.id} />
        </div>
      ) : null}
      {error ? (
        <p role="alert" className="text-sm font-medium text-red-800">
          {error}
        </p>
      ) : null}
      <AdminSaveBar
        label={item ? "Zapisz zmiany" : "Dodaj realizację"}
        pending={pending}
        status={status}
        message={error || undefined}
        ok={false}
        onSave={() => formRef.current?.requestSubmit()}
        hint="Przycisk zostaje na dole. Duże zdjęcia najpierw zmniejszam, potem zapisuję."
      />
    </form>
  );
}
