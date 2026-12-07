import Link from "next/link";

import { readRealizationsForEdit } from "@/lib/realizations-store";
import { serviceTitle, isServiceId } from "@/lib/services";

function photoLabel(count: number) {
  if (count === 1) return "1 zdjęcie";
  const last = count % 10;
  const hundred = count % 100;
  if (last >= 2 && last <= 4 && (hundred < 12 || hundred > 14)) return `${count} zdjęcia`;
  return `${count} zdjęć`;
}

const notes: Record<string, string> = {
  zapis: "Zapisane. Po odświeżeniu widać to na stronie głównej.",
  dysk: "Nie udało się zapisać pliku na dysku.",
  baza: "Baza nie odpowiedziała. Nic nie zmieniłem, żeby nie wgrać starej galerii.",
};

export default async function RealizationsPage({
  searchParams,
}: {
  searchParams: Promise<{ zapis?: string; blad?: string }>;
}) {
  const params = await searchParams;
  const items = await readRealizationsForEdit();
  const note = params.zapis ? notes.zapis : params.blad ? notes[params.blad] ?? "" : "";

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-bold tracking-[0.16em] text-[#2563eb] uppercase">Strona</p>
          <h1 className="mt-2 text-3xl">Realizacje</h1>
          <p className="mt-2 max-w-xl text-sm text-[#3d4f66]">
            To jest ta sama lista co na stronie. Przy zdjęciu ustawiasz Przed albo Po, a zapis trafia do bazy.
          </p>
        </div>
        <Link
          href="/admin/realizacje/nowa"
          className="inline-flex min-h-11 items-center justify-center rounded-full bg-gradient-to-r from-[#4C1D95] to-[#2563EB] px-5 text-sm font-semibold text-white"
        >
          Nowa realizacja
        </Link>
      </div>

      {note ? (
        <p
          role={params.blad ? "alert" : "status"}
          className={
            params.blad
              ? "rounded-2xl border border-red-200 bg-white px-4 py-3 text-sm font-medium text-red-800"
              : "rounded-2xl border border-[#d7e2ee] bg-white px-4 py-3 text-sm font-medium"
          }
        >
          {note}
        </p>
      ) : null}

      {items ? null : (
        <p role="alert" className="rounded-2xl border border-red-200 bg-white px-4 py-3 text-sm text-red-800">
          Baza nie odpowiedziała. Listy nie pokazuję, żeby nie edytować starej galerii.
        </p>
      )}

      <ul className="grid gap-4 sm:grid-cols-2">
        {[...(items ?? [])].reverse().map((item) => (
          <li key={item.id} className="overflow-hidden rounded-2xl border border-[#d7e2ee] bg-white">
            {item.image ? (
              <img src={item.image} alt="" className="aspect-[16/10] w-full object-cover" />
            ) : (
              <div className="flex aspect-[16/10] items-center justify-center bg-[#eef4fa] text-sm text-[#3d4f66]">
                Brak zdjęcia
              </div>
            )}
            <div className="space-y-2 p-4">
              <h2 className="text-xl">{item.title}</h2>
              <p className="text-sm text-[#3d4f66]">
                {item.place || "Bez miejscowości"}
                {isServiceId(item.serviceId) ? ` · ${serviceTitle(item.serviceId)}` : ""}
                {` · ${photoLabel((item.image ? 1 : 0) + item.gallery.length)}`}
              </p>
              <p className="line-clamp-3 text-sm text-[#3d4f66]">{item.description}</p>
              <Link href={`/admin/realizacje/${item.id}`} className="inline-flex min-h-11 items-center text-sm font-semibold text-[#1e3a8a]">
                Edytuj
              </Link>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
