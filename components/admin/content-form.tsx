"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition, type ReactNode } from "react";

import { saveSiteContent } from "@/app/actions/content";
import { sectionLabels, type SectionId, type SiteContent } from "@/lib/content-types";

const field = "mt-1 min-h-11 w-full rounded-xl border border-[#d7e2ee] bg-white px-3 text-sm";
const area = `${field} min-h-28 py-2`;

function move<T>(list: T[], index: number, direction: -1 | 1) {
  const target = index + direction;
  if (target < 0 || target >= list.length) return list;
  const next = [...list];
  const [item] = next.splice(index, 1);
  next.splice(target, 0, item);
  return next;
}

function Shift({
  index,
  total,
  onMove,
}: {
  index: number;
  total: number;
  onMove: (direction: -1 | 1) => void;
}) {
  return (
    <span className="flex gap-1">
      <button
        type="button"
        className="inline-flex min-h-10 items-center rounded-full border border-[#d7e2ee] px-3 text-sm font-semibold disabled:opacity-40"
        disabled={index === 0}
        onClick={() => onMove(-1)}
      >
        Wyżej
      </button>
      <button
        type="button"
        className="inline-flex min-h-10 items-center rounded-full border border-[#d7e2ee] px-3 text-sm font-semibold disabled:opacity-40"
        disabled={index === total - 1}
        onClick={() => onMove(1)}
      >
        Niżej
      </button>
    </span>
  );
}

export function ContentForm({ initial }: { initial: SiteContent }) {
  const [content, setContent] = useState(initial);
  const [towns, setTowns] = useState(initial.towns.map((town) => town.name));
  const [draft, setDraft] = useState("");
  const [townNote, setTownNote] = useState("");
  const [message, setMessage] = useState("");
  const [ok, setOk] = useState(false);
  const [pending, start] = useTransition();
  const router = useRouter();

  function save() {
    setMessage("");
    start(async () => {
      const result = await saveSiteContent(
        { ...content, towns: content.towns.map(({ name, lat, lng }) => ({ name, lat, lng })) },
        towns,
      );
      setOk(result.ok);
      setMessage(result.message);
      if (result.ok) router.refresh();
    });
  }

  function addTown() {
    const name = draft.trim();
    if (!name) return;
    if (towns.some((town) => town.toLocaleLowerCase("pl") === name.toLocaleLowerCase("pl"))) {
      setTownNote("Ta miejscowość już jest na liście.");
      return;
    }
    setTowns([...towns, name]);
    setDraft("");
    setTownNote("");
  }

  function shiftSection(index: number, direction: -1 | 1) {
    setContent({ ...content, sectionOrder: move(content.sectionOrder, index, direction) });
  }

  const editors: Record<SectionId, ReactNode> = {
    hero: (
      <section className="rounded-2xl border border-[#d7e2ee] bg-white p-5">
        <h2 className="text-lg font-bold">Nagłówek</h2>
        <label className="mt-4 block text-sm font-semibold">
          Hasło
          <input className={field} value={content.tagline} onChange={(event) => setContent({ ...content, tagline: event.target.value })} />
        </label>
        <label className="mt-3 block text-sm font-semibold">
          Wstęp
          <textarea className={area} value={content.about} onChange={(event) => setContent({ ...content, about: event.target.value })} />
        </label>
        <label className="mt-3 block text-sm font-semibold">
          Zasięg pod wstępem
          <input className={field} value={content.reach} onChange={(event) => setContent({ ...content, reach: event.target.value })} />
        </label>
      </section>
    ),
    why: (
      <section className="rounded-2xl border border-[#d7e2ee] bg-white p-5">
        <h2 className="text-lg font-bold">Dlaczego WoWash?</h2>
        <label className="mt-4 block text-sm font-semibold">
          Tytuł
          <input className={field} value={content.whyTitle} onChange={(event) => setContent({ ...content, whyTitle: event.target.value })} />
        </label>
        <label className="mt-3 block text-sm font-semibold">
          Opis
          <textarea className={area} value={content.whyText} onChange={(event) => setContent({ ...content, whyText: event.target.value })} />
        </label>
        <div className="mt-4 space-y-3">
          {content.whyPoints.map((point, index) => (
            <div key={index} className="rounded-xl bg-[#f3f7fb] p-3">
              <div className="flex items-center justify-between gap-3">
                <p className="text-sm font-semibold">Kafel {index + 1}</p>
                <Shift
                  index={index}
                  total={content.whyPoints.length}
                  onMove={(direction) => setContent({ ...content, whyPoints: move(content.whyPoints, index, direction) })}
                />
              </div>
              <input
                className={field}
                value={point.title}
                onChange={(event) => {
                  const whyPoints = content.whyPoints.map((item, itemIndex) =>
                    itemIndex === index ? { ...item, title: event.target.value } : item,
                  );
                  setContent({ ...content, whyPoints });
                }}
              />
              <textarea
                className={area}
                value={point.text}
                onChange={(event) => {
                  const whyPoints = content.whyPoints.map((item, itemIndex) =>
                    itemIndex === index ? { ...item, text: event.target.value } : item,
                  );
                  setContent({ ...content, whyPoints });
                }}
              />
            </div>
          ))}
        </div>
      </section>
    ),
    services: (
      <section className="rounded-2xl border border-[#d7e2ee] bg-white p-5">
        <h2 className="text-lg font-bold">Oferta</h2>
        <div className="mt-4 space-y-4">
          {content.services.map((service, index) => (
            <div key={service.id} className="rounded-xl bg-[#f3f7fb] p-3">
              <div className="flex items-center justify-between gap-3">
                <p className="text-sm font-semibold">Usługa {index + 1}</p>
                <Shift
                  index={index}
                  total={content.services.length}
                  onMove={(direction) => setContent({ ...content, services: move(content.services, index, direction) })}
                />
              </div>
              <label className="mt-2 block text-sm font-semibold">
                Nazwa
                <input
                  className={field}
                  value={service.title}
                  onChange={(event) =>
                    setContent({
                      ...content,
                      services: content.services.map((item) =>
                        item.id === service.id ? { ...item, title: event.target.value } : item,
                      ),
                    })
                  }
                />
              </label>
              <textarea
                className={area}
                value={service.summary}
                onChange={(event) =>
                  setContent({
                    ...content,
                    services: content.services.map((item) =>
                      item.id === service.id ? { ...item, summary: event.target.value } : item,
                    ),
                  })
                }
              />
            </div>
          ))}
        </div>
      </section>
    ),
    realizations: (
      <section className="rounded-2xl border border-[#d7e2ee] bg-white p-5">
        <h2 className="text-lg font-bold">Realizacje</h2>
        <p className="mt-2 text-sm text-[#3d4f66]">Zdjęcia i opisy dodasz w menu Realizacje. Tutaj ustawiasz tylko miejsce tej sekcji.</p>
      </section>
    ),
    reviews: (
      <section className="rounded-2xl border border-[#d7e2ee] bg-white p-5">
        <h2 className="text-lg font-bold">Opinie</h2>
        <p className="mt-2 text-sm text-[#3d4f66]">Treść opinii zmienisz niżej na tej stronie. Tutaj ustawiasz tylko miejsce sekcji.</p>
      </section>
    ),
    steps: (
      <section className="rounded-2xl border border-[#d7e2ee] bg-white p-5">
        <h2 className="text-lg font-bold">Kroki wyceny</h2>
        <div className="mt-4 space-y-3">
          {content.quoteSteps.map((step, index) => (
            <div key={index} className="rounded-xl bg-[#f3f7fb] p-3">
              <div className="flex items-center justify-between gap-3">
                <p className="text-sm font-semibold">Krok {index + 1}</p>
                <Shift
                  index={index}
                  total={content.quoteSteps.length}
                  onMove={(direction) => setContent({ ...content, quoteSteps: move(content.quoteSteps, index, direction) })}
                />
              </div>
              <input
                className={field}
                value={step.title}
                onChange={(event) => {
                  const quoteSteps = content.quoteSteps.map((item, itemIndex) =>
                    itemIndex === index ? { ...item, title: event.target.value } : item,
                  );
                  setContent({ ...content, quoteSteps });
                }}
              />
              <textarea
                className={area}
                value={step.text}
                onChange={(event) => {
                  const quoteSteps = content.quoteSteps.map((item, itemIndex) =>
                    itemIndex === index ? { ...item, text: event.target.value } : item,
                  );
                  setContent({ ...content, quoteSteps });
                }}
              />
            </div>
          ))}
        </div>
      </section>
    ),
    area: (
      <section className="rounded-2xl border border-[#d7e2ee] bg-white p-5">
        <h2 className="text-lg font-bold">Obszar i mapa</h2>
        <label className="mt-4 block text-sm font-semibold">
          Opis obszaru
          <textarea className={area} value={content.area} onChange={(event) => setContent({ ...content, area: event.target.value })} />
        </label>
        <label className="mt-3 block text-sm font-semibold">
          Godziny
          <input className={field} value={content.hours} onChange={(event) => setContent({ ...content, hours: event.target.value })} />
        </label>
        <p className="mt-4 text-sm font-semibold">Miejscowości</p>
        <p className="mt-1 text-sm font-normal text-[#3d4f66]">
          Tu jest cała lista z mapy. Nową miejscowość da się dodać, gdy jest jej granica. Jak jej nie ma, napisz do Jakuba.
        </p>
        <ul className="mt-2 space-y-2">
          {towns.map((town, index) => (
            <li key={town} className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-[#f3f7fb] px-3 py-2">
              <span className="text-sm font-semibold">{town}</span>
              <span className="flex gap-1">
                <Shift index={index} total={towns.length} onMove={(direction) => setTowns(move(towns, index, direction))} />
                <button
                  type="button"
                  className="inline-flex min-h-10 items-center rounded-full px-3 text-sm font-semibold text-[#64748b]"
                  onClick={() => setTowns(towns.filter((item) => item !== town))}
                >
                  Usuń
                </button>
              </span>
            </li>
          ))}
        </ul>
        <div className="mt-3 flex flex-col gap-2 sm:flex-row">
          <input
            className={field}
            value={draft}
            placeholder="Nowa miejscowość"
            onChange={(event) => {
              setDraft(event.target.value);
              setTownNote("");
            }}
            onKeyDown={(event) => {
              if (event.key !== "Enter") return;
              event.preventDefault();
              addTown();
            }}
          />
          <button
            type="button"
            className="inline-flex min-h-11 items-center justify-center rounded-full bg-[#071428] px-5 text-sm font-semibold text-white"
            onClick={addTown}
          >
            Dodaj
          </button>
        </div>
        {townNote ? <p className="mt-2 text-sm font-medium text-red-800">{townNote}</p> : null}
        <p className="mt-2 text-sm text-[#3d4f66]">Po zapisie granice obejmują całą listę, w tej kolejności. Mapa pod formularzem odświeży się po zapisie.</p>
      </section>
    ),
    faq: (
      <section className="rounded-2xl border border-[#d7e2ee] bg-white p-5">
        <h2 className="text-lg font-bold">Pytania</h2>
        <div className="mt-4 space-y-4">
          {content.faq.map((item, index) => (
            <div key={item.id} className="rounded-xl bg-[#f3f7fb] p-3">
              <div className="flex items-center justify-between gap-3">
                <p className="text-sm font-semibold">Pytanie {index + 1}</p>
                <Shift
                  index={index}
                  total={content.faq.length}
                  onMove={(direction) => setContent({ ...content, faq: move(content.faq, index, direction) })}
                />
              </div>
              <input
                className={field}
                value={item.question}
                onChange={(event) =>
                  setContent({
                    ...content,
                    faq: content.faq.map((entry) =>
                      entry.id === item.id ? { ...entry, question: event.target.value } : entry,
                    ),
                  })
                }
              />
              <textarea
                className={area}
                value={item.answer}
                onChange={(event) =>
                  setContent({
                    ...content,
                    faq: content.faq.map((entry) =>
                      entry.id === item.id ? { ...entry, answer: event.target.value } : entry,
                    ),
                  })
                }
              />
            </div>
          ))}
        </div>
      </section>
    ),
    contact: (
      <section className="rounded-2xl border border-[#d7e2ee] bg-white p-5">
        <h2 className="text-lg font-bold">Kontakt</h2>
        <p className="mt-2 text-sm text-[#3d4f66]">
          Telefon, WhatsApp i formularz zostają. Godziny zmienisz w obszarze. Tutaj ustawiasz miejsce sekcji.
        </p>
      </section>
    ),
  };

  return (
    <div className="space-y-6">
      <section className="rounded-2xl border border-[#d7e2ee] bg-white p-5">
        <h2 className="text-lg font-bold">Układ strony</h2>
        <p className="mt-2 text-sm text-[#3d4f66]">Kolejność tutaj jest kolejnością na stronie i w menu.</p>
        <ol className="mt-4 space-y-2">
          {content.sectionOrder.map((id, index) => (
            <li key={id} className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-[#f3f7fb] px-3 py-2">
              <span className="text-sm font-semibold">
                {index + 1}. {sectionLabels[id]}
              </span>
              <Shift index={index} total={content.sectionOrder.length} onMove={(direction) => shiftSection(index, direction)} />
            </li>
          ))}
        </ol>
      </section>

      {content.sectionOrder.map((id) => (
        <div key={id}>{editors[id]}</div>
      ))}

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <button
          type="button"
          disabled={pending}
          onClick={save}
          className="inline-flex min-h-11 items-center justify-center rounded-full bg-gradient-to-r from-[#4C1D95] to-[#2563EB] px-6 text-sm font-semibold text-white disabled:opacity-60"
        >
          {pending ? "Zapisuję…" : "Zapisz stronę"}
        </button>
        {message ? (
          <p role={ok ? "status" : "alert"} className={ok ? "text-sm font-medium text-[#166534]" : "text-sm font-medium text-red-800"}>
            {message}
          </p>
        ) : null}
      </div>
    </div>
  );
}
