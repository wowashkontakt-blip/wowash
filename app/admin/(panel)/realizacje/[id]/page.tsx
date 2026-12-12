import Link from "next/link";
import { notFound } from "next/navigation";

import { RealizationForm } from "@/components/admin/realization-form";
import { readRealizationsForEdit } from "@/lib/realizations-store";
import { services as serviceSeed } from "@/lib/services";
import { readContentForEdit } from "@/lib/site-content";

const notes: Record<string, string> = {
  zapis: "Zapisane. Odśwież stronę główną, jeśli karta jeszcze stoi w miejscu.",
  pola: "Tytuł i opis są potrzebne.",
  limit: "Najwyżej 8 zdjęć na karcie, a nowych plików max 3 na jeden zapis.",
  plik: "Tylko obrazy po zmniejszeniu do ok. 1,2 MB (limit Vercel).",
  dysk: "Nie udało się zapisać pliku na dysku.",
  baza: "Baza nie odpowiedziała. Nic nie zmieniłem, żeby nie wgrać starej galerii.",
};

export default async function RealizationEditorPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ zapis?: string; blad?: string }>;
}) {
  const { id } = await params;
  const query = await searchParams;
  const creating = id === "nowa";
  const [items, content] = await Promise.all([readRealizationsForEdit(), readContentForEdit()]);
  if (!creating && !items) {
    return (
      <div className="mx-auto max-w-3xl space-y-4">
        <Link href="/admin/realizacje" className="inline-flex min-h-11 items-center text-sm font-semibold text-[#1e3a8a]">
          Wróć do listy
        </Link>
        <p role="alert" className="rounded-2xl border border-red-200 bg-white px-4 py-3 text-sm text-red-800">
          Baza nie odpowiedziała. Tej realizacji nie otwieram, żeby zapis nie wgrał starej galerii.
        </p>
      </div>
    );
  }
  const item = creating ? undefined : items?.find((entry) => entry.id === id);
  if (!creating && !item) notFound();
  const note = query.zapis ? notes.zapis : query.blad ? notes[query.blad] ?? "" : "";

  return (
    <div className="mx-auto max-w-3xl space-y-4">
      <Link href="/admin/realizacje" className="inline-flex min-h-11 items-center text-sm font-semibold text-[#1e3a8a]">
        Wróć do listy
      </Link>
      {note ? (
        <p
          role={query.blad ? "alert" : "status"}
          className={
            query.blad
              ? "rounded-2xl border border-red-200 bg-white px-4 py-3 text-sm font-medium text-red-800"
              : "rounded-2xl border border-[#d7e2ee] bg-white px-4 py-3 text-sm font-medium"
          }
        >
          {note}
        </p>
      ) : null}
      <RealizationForm item={item} services={content?.services ?? serviceSeed} />
    </div>
  );
}
