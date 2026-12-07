import { LettersForm } from "@/components/admin/letters-form";
import { readLettersForEdit } from "@/lib/letters";

export default async function LettersPage() {
  const letters = await readLettersForEdit();
  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs font-bold tracking-[0.16em] text-[#2563eb] uppercase">Poczta</p>
        <h1 className="mt-2 text-3xl">Odpowiedzi</h1>
        <p className="mt-2 max-w-2xl text-sm text-[#3d4f66]">
          Te dwie wiadomości wychodzą same, gdy ktoś wyśle formularz. Mail ma logo WoWash i pasek w kolorach marki.
        </p>
      </div>
      {letters ? (
        <LettersForm initial={letters} />
      ) : (
        <p role="alert" className="rounded-2xl border border-red-200 bg-white px-4 py-3 text-sm text-red-800">
          Baza nie odpowiedziała. Szablonów nie edytuj, żeby nie wgrać starej treści.
        </p>
      )}
    </div>
  );
}
