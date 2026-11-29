import Link from "next/link";
import { notFound } from "next/navigation";

import { RealizationForm } from "@/components/admin/realization-form";
import { readRealizations } from "@/lib/realizations-store";

const notes: Record<string, string> = {
  zapis: "Zapisane. Odśwież stronę główną, jeśli karta jeszcze stoi w miejscu.",
  pola: "Tytuł i opis są potrzebne.",
  limit: "Najwyżej 8 zdjęć przy jednej realizacji.",
  plik: "Tylko obrazy, do 8 MB każdy.",
  dysk: "Nie udało się zapisać pliku na dysku.",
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
  const items = await readRealizations();
  const item = creating ? undefined : items.find((entry) => entry.id === id);
  if (!creating && !item) notFound();
  const note = query.zapis ? notes.zapis : query.blad ? notes[query.blad] ?? "" : "";

  return (
    <div className="mx-auto max-w-3xl space-y-4">
      <Link href="/admin/realizacje" className="inline-flex min-h-11 items-center text-sm font-semibold text-[#1e3a8a]">
        Wróć do listy
      </Link>
      {note ? (
        <p role="status" className="rounded-2xl border border-[#d7e2ee] bg-white px-4 py-3 text-sm font-medium">
          {note}
        </p>
      ) : null}
      <RealizationForm item={item} />
    </div>
  );
}
