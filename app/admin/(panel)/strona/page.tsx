import { changePassword } from "@/app/actions/password";
import { SiteEditor } from "@/components/admin/site-editor";
import { readHeroForEdit } from "@/lib/hero-store";
import { readReviewsForEdit } from "@/lib/reviews-store";
import { readContentForEdit } from "@/lib/site-content";

const passwordNote = {
  ok: "Hasło zmienione. Działa w tej przeglądarce. Treści hasła nie wysyłamy mailem.",
  krotkie: "Nowe hasło potrzebuje co najmniej 10 znaków.",
  rozne: "Nowe hasło i powtórzenie są różne.",
  zle: "Obecne hasło się nie zgadza.",
  zapis: "Zapis hasła nie wyszedł. Zostało po staremu.",
} as const;

export default async function SiteEditorPage({
  searchParams,
}: {
  searchParams: Promise<{ haslo?: string }>;
}) {
  const params = await searchParams;
  const [content, slides, reviews] = await Promise.all([readContentForEdit(), readHeroForEdit(), readReviewsForEdit()]);
  const note = params.haslo && params.haslo in passwordNote ? passwordNote[params.haslo as keyof typeof passwordNote] : "";
  const ready = Boolean(content && slides && reviews);

  return (
    <div className="space-y-8">
      <div>
        <p className="text-xs font-bold tracking-[0.16em] text-[#2563eb] uppercase">Strona</p>
        <h1 className="mt-2 text-3xl">Treść i obszar</h1>
        <p className="mt-2 max-w-2xl text-sm text-[#3d4f66]">
          Rozwiń kafelek, edytuj treść, ukryj sekcję okiem albo przesuń wyżej / niżej. Przycisk zapisu zostaje zawsze na dole i zapisuje sekcję, którą właśnie widzisz.
        </p>
        <nav className="mt-4 flex flex-wrap gap-2" aria-label="Części tej strony">
          {[
            ["#teksty", "Teksty"],
            ["#mapa", "Mapa"],
            ["#naglowek", "Nagłówek"],
            ["#opinie-admin", "Opinie"],
            ["#haslo", "Hasło"],
          ].map(([href, label]) => (
            <a key={href} href={href} className="inline-flex min-h-11 items-center rounded-full border border-[#d7e2ee] bg-white px-4 text-sm font-semibold text-[#1e3a8a]">
              {label}
            </a>
          ))}
        </nav>
      </div>

      {ready && content && slides && reviews ? (
        <SiteEditor content={content} slides={slides} reviews={reviews} />
      ) : (
        <p id="teksty" className="scroll-mt-20 rounded-2xl border border-red-200 bg-white px-4 py-3 text-sm text-red-800">
          Baza nie odpowiedziała. Tekstów, nagłówka i opinii nie edytuj teraz, żeby nie zapisać starej wersji.
        </p>
      )}

      <section id="haslo" className="scroll-mt-20 rounded-2xl border border-[#d7e2ee] bg-white p-5">
        <h2 className="text-lg font-bold">Hasło panelu</h2>
        <p className="mt-2 max-w-2xl text-sm text-[#3d4f66]">
          Hasło zostaje w panelu. Nie wysyłamy go mailem. Po zmianie stare sesje przestają działać.
        </p>
        {note ? (
          <p role={params.haslo === "ok" ? "status" : "alert"} className={params.haslo === "ok" ? "mt-3 text-sm font-medium text-[#166534]" : "mt-3 text-sm font-medium text-red-800"}>
            {note}
          </p>
        ) : null}
        <form action={changePassword} className="mt-4 grid max-w-md gap-3">
          <label className="text-sm font-semibold">
            Obecne hasło
            <input name="current" type="password" required autoComplete="current-password" className="mt-1 min-h-11 w-full rounded-xl border border-[#d7e2ee] px-3" />
          </label>
          <label className="text-sm font-semibold">
            Nowe hasło
            <input name="next" type="password" required minLength={10} autoComplete="new-password" className="mt-1 min-h-11 w-full rounded-xl border border-[#d7e2ee] px-3" />
          </label>
          <label className="text-sm font-semibold">
            Powtórz nowe hasło
            <input name="again" type="password" required minLength={10} autoComplete="new-password" className="mt-1 min-h-11 w-full rounded-xl border border-[#d7e2ee] px-3" />
          </label>
          <button type="submit" className="inline-flex min-h-11 items-center justify-center rounded-full bg-[#071428] px-5 text-sm font-semibold text-white">
            Zmień hasło
          </button>
        </form>
      </section>
    </div>
  );
}
