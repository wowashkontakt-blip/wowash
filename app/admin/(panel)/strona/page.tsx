import { changePassword } from "@/app/actions/password";
import { ContentForm } from "@/components/admin/content-form";
import { AreaMap } from "@/components/home/area-map";
import { readContent } from "@/lib/site-content";
import { site } from "@/lib/site";

const passwordNote = {
  ok: `Hasło zmienione. Wiadomość poszła na ${site.email}.`,
  mail: "Mail nie wyszedł, więc hasło zostało po staremu.",
  krotkie: "Nowe hasło potrzebuje co najmniej 8 znaków.",
  rozne: "Nowe hasło i powtórzenie są różne.",
  zle: "Obecne hasło się nie zgadza.",
  zapis: "Hasło poszło mailem, ale zapis się nie udał. Użyj hasła z maila dopiero, gdy zapis wróci.",
} as const;

export default async function SiteEditorPage({
  searchParams,
}: {
  searchParams: Promise<{ haslo?: string }>;
}) {
  const params = await searchParams;
  const content = await readContent();
  const note = params.haslo && params.haslo in passwordNote ? passwordNote[params.haslo as keyof typeof passwordNote] : "";

  return (
    <div className="space-y-8">
      <div>
        <p className="text-xs font-bold tracking-[0.16em] text-[#2563eb] uppercase">Strona</p>
        <h1 className="mt-2 text-3xl">Treść i obszar</h1>
        <p className="mt-2 max-w-2xl text-sm text-[#3d4f66]">
          Tu zmieniasz teksty i kolejność sekcji. Wyżej i niżej przestawia układ na stronie i w menu. Nowa miejscowość po zapisie dostaje pinezkę.
        </p>
      </div>

      <ContentForm initial={content} />

      <section className="overflow-hidden rounded-2xl border border-[#d7e2ee] bg-white">
        <div className="px-5 pt-5">
          <h2 className="text-lg font-bold">Mapa zapisanych miejscowości</h2>
          <p className="mt-1 text-sm text-[#3d4f66]">{content.towns.map((town) => town.name).join(" · ")}</p>
        </div>
        <div className="mt-4">
          <AreaMap key={content.towns.map((town) => town.name).join("|")} towns={content.towns} />
        </div>
      </section>

      <section className="rounded-2xl border border-[#d7e2ee] bg-white p-5">
        <h2 className="text-lg font-bold">Hasło panelu</h2>
        <p className="mt-2 max-w-2xl text-sm text-[#3d4f66]">
          Nowe hasło wychodzi na {site.email}. Dopiero potem zaczyna obowiązywać.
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
            <input name="next" type="password" required minLength={8} autoComplete="new-password" className="mt-1 min-h-11 w-full rounded-xl border border-[#d7e2ee] px-3" />
          </label>
          <label className="text-sm font-semibold">
            Powtórz nowe hasło
            <input name="again" type="password" required minLength={8} autoComplete="new-password" className="mt-1 min-h-11 w-full rounded-xl border border-[#d7e2ee] px-3" />
          </label>
          <button type="submit" className="inline-flex min-h-11 items-center justify-center rounded-full bg-[#071428] px-5 text-sm font-semibold text-white">
            Zmień i wyślij na mail
          </button>
        </form>
      </section>
    </div>
  );
}
