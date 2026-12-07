import { saveRealization } from "@/app/actions/admin";
import { DeleteRealization } from "@/components/admin/delete-realization";
import { NewPhotos } from "@/components/admin/new-photos";
import { PhotoList } from "@/components/admin/photo-list";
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

  return (
    <form action={saveRealization} className="space-y-4 rounded-2xl border border-[#d7e2ee] bg-white p-5 shadow-sm sm:p-6">
      <div>
        <h2 className="text-2xl">{item ? "Edycja" : "Nowa realizacja"}</h2>
        <p className="mt-1 text-sm text-[#3d4f66]">
          Jedna karta to jedno zlecenie. Przy każdym zdjęciu ustaw Przed albo Po. Zapis od razu wchodzi na stronę
          główną.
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
      <PhotoList frames={frames} />
      <NewPhotos inputId={`${prefix}-photos`} />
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
