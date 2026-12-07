import { markInquiry, removeInquiryAction, sendClientMail } from "@/app/actions/mail";
import { readMail } from "@/lib/inquiries-store";
import { fillLetter, readLetters } from "@/lib/letters";
import { mailtoLink, mailFromServer } from "@/lib/mail";
import { quotePhotoHref } from "@/lib/quote-photos";
import { plDate } from "@/lib/pl-date";
import { serviceTitle } from "@/lib/services";
import { site } from "@/lib/site";

const statusLabel = {
  nowe: "Nowe",
  poczta: "Czeka w poczcie",
  wyslane: "Wysłane",
  zalatwione: "Załatwione",
} as const;

export default async function MailPage({
  searchParams,
}: {
  searchParams: Promise<{ zapytanie?: string; wyslane?: string; poczta?: string; list?: string; blad?: string; powod?: string; oznaczone?: string; usuniete?: string }>;
}) {
  const params = await searchParams;
  const [mail, letters] = await Promise.all([readMail(), readLetters()]);
  const inquiries = await Promise.all(
    mail.inquiries.map(async (item) => ({
      ...item,
      photoLinks: (
        await Promise.all(item.photos.map((photo) => quotePhotoHref(photo.name, 60 * 60)))
      ).filter((link): link is string => Boolean(link)),
    })),
  );
  const selected = inquiries.find((item) => item.id === params.zapytanie);
  const prepared = mail.sent.find((item) => item.id === params.list);
  const draft = selected
    ? {
        subject: fillLetter(letters.customer.subject, {
          imie: selected.name,
          telefon: selected.phone,
          email: selected.email,
          miejscowosc: selected.city,
          usluga: serviceTitle(selected.service),
          wiadomosc: selected.message,
        }),
        body: fillLetter(letters.customer.body, {
          imie: selected.name,
          telefon: selected.phone,
          email: selected.email,
          miejscowosc: selected.city,
          usluga: serviceTitle(selected.service),
          wiadomosc: selected.message,
        }),
      }
    : { subject: "WoWash — wiadomość", body: `Dzień dobry,\n\n\nPozdrawiam\nWoWash\n${site.phoneDisplay}` };
  const serverReady = Boolean(mailFromServer());
  const openInMail = prepared ? mailtoLink(prepared.to, prepared.subject, prepared.body) : "";

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs font-bold tracking-[0.16em] text-[#2563eb] uppercase">Klienci</p>
        <h1 className="mt-2 text-3xl">Poczta</h1>
        <p className="mt-2 max-w-2xl text-sm text-[#3d4f66]">
          {serverReady
            ? "Zapytania z formularza lądują tutaj. Odpowiedź wychodzi z serwera na adres klienta."
            : "Zapytania i zdjęcia lądują tutaj. Serwer wyśle maila, gdy w Vercelu jest klucz Resend. Nadawcą jest kontakt@wowash.pl."}
        </p>
      </div>

      {params.wyslane ? (
        <p role="status" className="rounded-2xl border border-[#d7e2ee] bg-white px-4 py-3 text-sm font-medium">
          Wiadomość wyszła z serwera.
        </p>
      ) : null}
      {params.poczta && openInMail ? (
        <div className="rounded-2xl border border-[#d7e2ee] bg-white px-4 py-4 text-sm">
          <p className="font-semibold">
            {params.powod === "brak"
              ? "Serwer poczty nie jest jeszcze podłączony. Wyślij tę treść ze skrzynki WoWash."
              : "Serwer nie przyjął wiadomości. Wyślij ją ze skrzynki WoWash."}
          </p>
          <a
            href={openInMail}
            className="mt-3 inline-flex min-h-11 items-center justify-center rounded-full bg-gradient-to-r from-[#4C1D95] to-[#2563EB] px-5 font-semibold text-white"
          >
            Otwórz w poczcie
          </a>
        </div>
      ) : null}
      {params.oznaczone ? (
        <p role="status" className="rounded-2xl border border-[#d7e2ee] bg-white px-4 py-3 text-sm font-medium">
          Zapytanie oznaczone jako załatwione.
        </p>
      ) : null}
      {params.usuniete ? (
        <p role="status" className="rounded-2xl border border-[#d7e2ee] bg-white px-4 py-3 text-sm font-medium">
          Zapytanie usunięte.
        </p>
      ) : null}
      {params.blad === "zapis" ? (
        <p role="alert" className="rounded-2xl border border-red-200 bg-white px-4 py-3 text-sm font-medium text-red-800">
          Zapis nie wszedł. Spróbuj jeszcze raz.
        </p>
      ) : null}
      {params.blad === "pola" ? (
        <p role="alert" className="rounded-2xl border border-red-200 bg-white px-4 py-3 text-sm font-medium text-red-800">
          Podaj adres, temat i treść.
        </p>
      ) : null}

      <form action={sendClientMail} className="space-y-4 rounded-2xl border border-[#d7e2ee] bg-white p-5">
        <h2 className="text-xl">{selected ? `Odpowiedź dla ${selected.name}` : "Nowa wiadomość"}</h2>
        {selected ? <input type="hidden" name="inquiryId" value={selected.id} /> : null}
        <label className="block text-sm font-semibold" htmlFor="to">
          Adres klienta
          <input
            id="to"
            name="to"
            type="email"
            required
            defaultValue={selected?.email ?? ""}
            className="mt-1 min-h-11 w-full rounded-xl border border-[#d7e2ee] px-3"
          />
        </label>
        <label className="block text-sm font-semibold" htmlFor="subject">
          Temat
          <input
            id="subject"
            name="subject"
            required
            defaultValue={draft.subject}
            className="mt-1 min-h-11 w-full rounded-xl border border-[#d7e2ee] px-3"
          />
        </label>
        <label className="block text-sm font-semibold" htmlFor="body">
          Treść
          <textarea
            id="body"
            name="body"
            required
            rows={8}
            defaultValue={draft.body}
            className="mt-1 w-full rounded-xl border border-[#d7e2ee] px-3 py-2"
          />
        </label>
        <button
          type="submit"
          className="inline-flex min-h-11 items-center justify-center rounded-full bg-gradient-to-r from-[#4C1D95] to-[#2563EB] px-5 font-semibold text-white"
        >
          {serverReady ? "Wyślij" : "Przygotuj w poczcie"}
        </button>
      </form>

      <section className="overflow-hidden rounded-2xl border border-[#d7e2ee] bg-white">
        <h2 className="border-b border-[#e6eef6] px-5 py-4 text-xl">Zapytania z formularza</h2>
        {inquiries.length === 0 ? (
          <p className="px-5 py-6 text-sm text-[#3d4f66]">Brak zapytań.</p>
        ) : (
          <ul className="divide-y divide-[#e6eef6]">
            {inquiries.map((item) => (
              <li key={item.id} className="px-5 py-4">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="font-semibold">
                      {item.name}{" "}
                      <span className="text-sm font-medium text-[#2563eb]">{statusLabel[item.status]}</span>
                    </p>
                    <p className="text-sm text-[#3d4f66]">
                      {item.email} · {item.phone} · {item.city}
                    </p>
                    <p className="mt-1 text-sm text-[#3d4f66]">
                      {serviceTitle(item.service)} · {plDate(item.createdAt)}
                    </p>
                    <p className="mt-2 text-sm">{item.message}</p>
                    {item.photoLinks.length > 0 ? (
                      <ul className="mt-3 flex flex-wrap gap-2">
                        {item.photoLinks.map((link) => (
                          <li key={link}>
                            <a href={link} target="_blank" rel="noopener noreferrer">
                              <img src={link} alt={`Zdjęcie do wyceny od ${item.name}`} className="h-16 w-16 rounded-lg object-cover" />
                            </a>
                          </li>
                        ))}
                      </ul>
                    ) : null}
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <a href={`/admin/poczta?zapytanie=${item.id}`} className="inline-flex min-h-11 items-center text-sm font-semibold text-[#1e3a8a]">
                      Odpowiedz
                    </a>
                    {item.status !== "zalatwione" ? (
                      <form action={markInquiry}>
                        <input type="hidden" name="id" value={item.id} />
                        <input type="hidden" name="status" value="zalatwione" />
                        <button type="submit" className="inline-flex min-h-11 items-center text-sm font-semibold text-[#1e3a8a]">
                          Załatwione
                        </button>
                      </form>
                    ) : null}
                    <form action={removeInquiryAction}>
                      <input type="hidden" name="id" value={item.id} />
                      <button type="submit" className="inline-flex min-h-11 items-center text-sm font-semibold text-[#64748b]">
                        Usuń
                      </button>
                    </form>
                  </div>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
