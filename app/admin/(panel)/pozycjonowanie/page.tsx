import { getSiteUrl } from "@/lib/seo";
import { readContentForEdit } from "@/lib/site-content";
import { site } from "@/lib/site";

const checks = [
  "Jeden tytuł strony z usługą i miastem, bez upychania fraz.",
  "Opis, który Google może pokazać pod wynikiem.",
  "Mapa strony i plik robots z adresem tej mapy.",
  "Dane firmy: nazwa, telefon, Konin 62-500, godziny, opinie i obszar — bez ulicy.",
  "Osobne dane usług i pytań FAQ, żeby wynik mógł pokazać rozwijane odpowiedzi.",
  "Zdjęcia realizacji mają opis. Nowe karty dodajesz w Realizacjach, nie na tej stronie.",
  "Adres kanoniczny wskazuje na tę jedną stronę.",
];

export default async function SeoPage() {
  const content = await readContentForEdit();
  if (!content) {
    return (
      <div className="space-y-4">
        <h1 className="text-3xl">Pozycjonowanie</h1>
        <p role="alert" className="rounded-2xl border border-red-200 bg-white px-4 py-3 text-sm text-red-800">
          Baza nie odpowiedziała. Nie pokazuję tu zapasowych tekstów, bo to nie jest to, co jest teraz na stronie.
        </p>
      </div>
    );
  }
  const title = `WoWash — ${content.tagline}`.replace(/\s+/g, " ").trim();
  const description = content.about.replace(/\s+/g, " ").trim().slice(0, 180);
  const origin = getSiteUrl();

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs font-bold tracking-[0.16em] text-[#2563eb] uppercase">Google</p>
        <h1 className="mt-2 text-3xl">Pozycjonowanie</h1>
        <p className="mt-2 max-w-2xl text-sm text-[#3d4f66]">
          Strona jest przygotowana pod lokalne wyszukiwanie. W Google Search Console dodaj właściwość
          https://www.wowash.pl, wklej mapę strony i poproś o zaindeksowanie strony głównej. Miejsce w
          wynikach zależy też od wizytówki Google, opinii i linków.
        </p>
      </div>

      <section className="rounded-2xl border border-[#d7e2ee] bg-white p-5">
        <h2 className="text-xl">To widzi wyszukiwarka</h2>
        <dl className="mt-4 space-y-3 text-sm">
          <div>
            <dt className="font-semibold">Tytuł</dt>
            <dd className="text-[#3d4f66]">{title}</dd>
          </div>
          <div>
            <dt className="font-semibold">Opis</dt>
            <dd className="text-[#3d4f66]">{description}</dd>
          </div>
          <div>
            <dt className="font-semibold">Adres</dt>
            <dd className="break-all text-[#3d4f66]">{origin}</dd>
          </div>
          <div>
            <dt className="font-semibold">Mapa strony</dt>
            <dd>
              <a href="/sitemap.xml" className="font-semibold text-[#1e3a8a] underline-offset-2 hover:underline">
                {origin}/sitemap.xml
              </a>
            </dd>
          </div>
          <div>
            <dt className="font-semibold">Firma w danych</dt>
            <dd className="text-[#3d4f66]">
              {site.publicName}, {site.phoneDisplay}, {site.city} {site.postalCode}, {site.hours}
            </dd>
          </div>
        </dl>
      </section>

      <section className="rounded-2xl border border-[#d7e2ee] bg-white p-5">
        <h2 className="text-xl">Co już jest na stronie</h2>
        <ul className="mt-4 space-y-2 text-sm">
          {checks.map((item) => (
            <li key={item} className="flex gap-2">
              <span className="font-bold text-[#2563eb]" aria-hidden>
                ✓
              </span>
              <span>{item}</span>
            </li>
          ))}
        </ul>
      </section>

      <section className="rounded-2xl border border-[#d7e2ee] bg-white p-5 text-sm text-[#3d4f66]">
        <h2 className="text-xl text-[#071428]">Po publikacji</h2>
        <ol className="mt-4 list-decimal space-y-2 pl-5">
          <li>W Google Search Console dodaj adres strony i wskaż mapę sitemap.xml.</li>
          <li>W wizytówce Google ustaw stronę jako witrynę i zostaw te same godziny oraz telefon.</li>
          <li>Proś klientów o opinię przy tej wizytówce. Opinie na stronie są już z Google.</li>
          <li>Nowe zdjęcia realizacji dodajesz w menu Realizacje, z miejscowością i opisem każdego zdjęcia.</li>
        </ol>
      </section>
    </div>
  );
}
