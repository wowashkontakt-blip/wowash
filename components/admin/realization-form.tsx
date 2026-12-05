import { saveRealization } from "@/app/actions/admin";
import { DeleteRealization } from "@/components/admin/delete-realization";
import type { Realization } from "@/lib/realizations";
import { services } from "@/lib/services";

const fieldClass = "mt-1 min-h-11 w-full rounded-xl border border-[#d7e2ee] bg-white px-3 text-base";

export function RealizationForm({ item }: { item?: Realization }) {
  const frames = item?.image ? [{ src: item.image, alt: item.imageAlt }, ...item.gallery] : [];
  const prefix = item?.id ?? "nowa";

  return (
    <form action={saveRealization} className="space-y-4 rounded-2xl border border-[#d7e2ee] bg-white p-5 shadow-sm sm:p-6">
      <div>
        <h2 className="text-2xl">{item ? "Edycja" : "Nowa realizacja"}</h2>
        <p className="mt-1 text-sm text-[#3d4f66]">
          Jedna karta to jedno zlecenie. Wgraj tu porównanie przed i po oraz dodatkowe ujęcia tej samej pracy, na
          przykład zbliżenie chodnika i szersze zdjęcie obok. Nie zakładaj nowej realizacji dla każdego kolejnego
          zdjęcia. Pierwsze zdjęcie jest okładką.
        </p>
      </div>
      {item ? <input type="hidden" name="id" value={item.id} /> : null}
      <label className="block text-sm font-semibold" htmlFor={`${prefix}-title`}>
        Tytuł
        <input id={`${prefix}-title`} name="title" required defaultValue={item?.title} className={fieldClass} />
      </label>
      <label className="block text-sm font-semibold" htmlFor={`${prefix}-place`}>
        Miejscowość
        <input id={`${prefix}-place`} name="place" defaultValue={item?.place} className={fieldClass} />
        <span className="mt-1 block text-sm font-normal text-[#3d4f66]">Bez ulicy. Zostaw puste, gdy jej nie podajesz.</span>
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
          className="mt-1 w-full rounded-xl border border-[#d7e2ee] px-3 py-2 text-base"
        />
      </label>
      <label className="block text-sm font-semibold" htmlFor={`${prefix}-alt`}>
        Opis zdjęcia
        <input id={`${prefix}-alt`} name="imageAlt" defaultValue={item?.imageAlt} className={fieldClass} />
        <span className="mt-1 block text-sm font-normal text-[#3d4f66]">Krótko, co widać. Czytniki ekranu tego używają.</span>
      </label>
      {frames.length > 0 ? (
        <fieldset>
          <legend className="text-sm font-semibold">Zdjęcia tej realizacji</legend>
          <ul className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-3">
            {frames.map((frame, index) => (
              <li key={frame.src} className="overflow-hidden rounded-2xl border border-[#d7e2ee]">
                <img src={frame.src} alt={frame.alt} className="aspect-square w-full object-cover" />
                <p className="px-3 pt-2 text-xs font-semibold text-[#2563eb]">{index === 0 ? "Okładka" : `Zdjęcie ${index + 1}`}</p>
                <label className="flex min-h-11 items-center gap-2 px-3 text-sm">
                  <input type="checkbox" name="remove" value={frame.src} />
                  Usuń to zdjęcie
                </label>
              </li>
            ))}
          </ul>
        </fieldset>
      ) : null}
      <label className="block text-sm font-semibold" htmlFor={`${prefix}-photos`}>
        Dodaj zdjęcia
        <input
          id={`${prefix}-photos`}
          name="photos"
          type="file"
          accept="image/*"
          multiple
          className="mt-2 block w-full text-sm file:mr-3 file:inline-flex file:min-h-11 file:items-center file:rounded-full file:border-0 file:bg-[#eef4fa] file:px-4 file:font-semibold"
        />
        <span className="mt-1 block text-sm font-normal text-[#3d4f66]">
          Możesz wybrać kilka plików naraz. Najwyżej 8 zdjęć razem, do 8 MB każdy. Zdjęcie, które nie jest porównaniem
          przed i po, zostaw jako kolejne ujęcie — bez nowej karty.
        </span>
      </label>
      <div className="flex flex-wrap items-center gap-4 pt-2">
        <button
          type="submit"
          className="inline-flex min-h-11 items-center justify-center rounded-full bg-gradient-to-r from-[#4C1D95] to-[#2563EB] px-5 font-semibold text-white"
        >
          {item ? "Zapisz zmiany" : "Dodaj realizację"}
        </button>
        {item ? <DeleteRealization id={item.id} /> : null}
      </div>
    </form>
  );
}
