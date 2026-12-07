import { changePassword } from "@/app/actions/password";
import { ContentForm } from "@/components/admin/content-form";
import { HeroForm } from "@/components/admin/hero-form";
import { ReviewsForm } from "@/components/admin/reviews-form";
import { AreaMap } from "@/components/home/area-map";
import { readHeroSlides } from "@/lib/hero-store";
import { readStoredReviews } from "@/lib/reviews-store";
import { readContent } from "@/lib/site-content";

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
  const [content, slides, reviews] = await Promise.all([readContent(), readHeroSlides(), readStoredReviews()]);
  const note = params.haslo && params.haslo in passwordNote ? passwordNote[params.haslo as keyof typeof passwordNote] : "";

  return (
    <div className="space-y-8">
      <div>
        <p className="text-xs font-bold tracking-[0.16em] text-[#2563eb] uppercase">Strona</p>
        <h1 className="mt-2 text-3xl">Treść i obszar</h1>
        <p className="mt-2 max-w-2xl text-sm text-[#3d4f66]">
          Tu zmieniasz teksty, kolejność sekcji i miejscowości. Na liście są wszystkie miejscowości z mapy. Nowa wejdzie, gdy da się narysować jej granicę. Jak się nie da, napisz do Jakuba.
        </p>
      </div>

      <ContentForm initial={content} />
      <HeroForm slides={slides} />
      <ReviewsForm reviews={reviews} />

      <section className="overflow-hidden rounded-2xl border border-[#d7e2ee] bg-white">
        <div className="px-5 pt-5">
          <h2 className="text-lg font-bold">Granice zapisanych miejscowości</h2>
          <p className="mt-1 text-sm text-[#3d4f66]">{content.towns.map((town) => town.name).join(" · ")}</p>
        </div>
        <div className="mt-4">
          <AreaMap key={content.towns.map((town) => town.name).join("|")} towns={content.towns} />
        </div>
      </section>

      <section className="rounded-2xl border border-[#d7e2ee] bg-white p-5">
        <h2 className="text-lg font-bold">Hasło panelu</h2>
        <p className="mt-2 max-w-2xl text-sm text-[#3d4f66]">
          Hasło zostaje w panelu. Nie wysyłamy go mailem. Po zmianie stare sesje przestają działać.
        </p>
        {note ? (
          <p role="status" className="mt-3 text-sm font-medium text-[#1e3a8a]">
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
