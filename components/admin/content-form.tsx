"use client";

import { useState, useTransition } from "react";

import { saveSiteContent } from "@/app/actions/content";
import type { SiteContent } from "@/lib/content-types";

const field = "mt-1 min-h-11 w-full rounded-xl border border-[#d7e2ee] bg-white px-3 text-sm";
const area = `${field} min-h-28 py-2`;

export function ContentForm({ initial }: { initial: SiteContent }) {
  const [content, setContent] = useState(initial);
  const [towns, setTowns] = useState(initial.towns.map((town) => town.name));
  const [draft, setDraft] = useState("");
  const [message, setMessage] = useState("");
  const [ok, setOk] = useState(false);
  const [pending, start] = useTransition();

  function save() {
    setMessage("");
    start(async () => {
      const result = await saveSiteContent(content, towns);
      setOk(result.ok);
      setMessage(result.message);
    });
  }

  return (
    <div className="space-y-6">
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
        <div className="mt-4 grid gap-3 md:grid-cols-3">
          {content.whyPoints.map((point, index) => (
            <div key={index} className="rounded-xl bg-[#f3f7fb] p-3">
              <label className="block text-sm font-semibold">
                Kafel {index + 1}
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
              </label>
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

      <section className="rounded-2xl border border-[#d7e2ee] bg-white p-5">
        <h2 className="text-lg font-bold">Oferta</h2>
        <div className="mt-4 space-y-4">
          {content.services.map((service) => (
            <div key={service.id}>
              <label className="block text-sm font-semibold">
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

      <section className="rounded-2xl border border-[#d7e2ee] bg-white p-5">
        <h2 className="text-lg font-bold">Kroki wyceny</h2>
        <div className="mt-4 grid gap-3 md:grid-cols-3">
          {content.quoteSteps.map((step, index) => (
            <div key={index}>
              <label className="block text-sm font-semibold">
                Krok {index + 1}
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
              </label>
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
        <ul className="mt-2 flex flex-wrap gap-2">
          {towns.map((town) => (
            <li key={town}>
              <button
                type="button"
                className="inline-flex min-h-10 items-center rounded-full border border-[#d7e2ee] bg-[#f3f7fb] px-3 text-sm font-semibold"
                onClick={() => setTowns(towns.filter((item) => item !== town))}
              >
                {town}
                <span className="ml-2 text-[#64748b]">usuń</span>
              </button>
            </li>
          ))}
        </ul>
        <div className="mt-3 flex flex-col gap-2 sm:flex-row">
          <input
            className={field}
            value={draft}
            placeholder="Nowa miejscowość"
            onChange={(event) => setDraft(event.target.value)}
            onKeyDown={(event) => {
              if (event.key !== "Enter") return;
              event.preventDefault();
              const name = draft.trim();
              if (!name || towns.some((town) => town.toLocaleLowerCase("pl") === name.toLocaleLowerCase("pl"))) return;
              setTowns([...towns, name]);
              setDraft("");
            }}
          />
          <button
            type="button"
            className="inline-flex min-h-11 items-center justify-center rounded-full bg-[#071428] px-5 text-sm font-semibold text-white"
            onClick={() => {
              const name = draft.trim();
              if (!name || towns.some((town) => town.toLocaleLowerCase("pl") === name.toLocaleLowerCase("pl"))) return;
              setTowns([...towns, name]);
              setDraft("");
            }}
          >
            Dodaj
          </button>
        </div>
        <p className="mt-2 text-sm text-[#3d4f66]">
          Po zapisie pinezki obejmują całą listę. Nowa miejscowość jest szukana w Wielkopolsce.
        </p>
      </section>

      <section className="rounded-2xl border border-[#d7e2ee] bg-white p-5">
        <h2 className="text-lg font-bold">Pytania</h2>
        <div className="mt-4 space-y-4">
          {content.faq.map((item) => (
            <div key={item.id}>
              <label className="block text-sm font-semibold">
                Pytanie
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
              </label>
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
          <p role="status" className={ok ? "text-sm font-medium text-[#166534]" : "text-sm font-medium text-red-800"}>
            {message}
          </p>
        ) : null}
      </div>
    </div>
  );
}
