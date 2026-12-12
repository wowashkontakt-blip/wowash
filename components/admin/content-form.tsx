"use client";

import { ChevronDown, ChevronUp, Eye, EyeOff, GripVertical } from "lucide-react";
import { useRouter } from "next/navigation";
import { forwardRef, useImperativeHandle, useRef, useState, useTransition, type ReactNode } from "react";

import { saveSiteContent } from "@/app/actions/content";
import { AdminSaveBar } from "@/components/admin/admin-save-bar";
import { sectionLabels, type FaqItem, type SectionId, type SiteContent, type TextPair } from "@/lib/content-types";
import { cn } from "@/lib/utils";

export type ContentFormHandle = {
  save: () => Promise<{ ok: boolean; message: string }>;
};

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

function newFaqId(existing: readonly FaqItem[]) {
  const stamp = Date.now().toString(36);
  let id = `faq-${stamp}`;
  let n = 1;
  while (existing.some((item) => item.id === id)) {
    id = `faq-${stamp}-${n}`;
    n += 1;
  }
  return id;
}

export const ContentForm = forwardRef<ContentFormHandle, { initial: SiteContent; docked?: boolean }>(
  function ContentForm({ initial, docked = false }, ref) {
  const [content, setContent] = useState(initial);
  const [towns, setTowns] = useState(initial.towns.map((town) => town.name));
  const [draft, setDraft] = useState("");
  const [townNote, setTownNote] = useState("");
  const [message, setMessage] = useState("");
  const [ok, setOk] = useState(false);
  const [status, setStatus] = useState("");
  const [openId, setOpenId] = useState<SectionId | null>(initial.sectionOrder[0] ?? null);
  const [dragId, setDragId] = useState<SectionId | null>(null);
  const [pending, start] = useTransition();
  const router = useRouter();
  const hidden = new Set(content.hiddenSections);
  const contentRef = useRef(content);
  const townsRef = useRef(towns);
  contentRef.current = content;
  townsRef.current = towns;

  async function saveNow() {
    setStatus("Zapisuję teksty…");
    const snapshot = contentRef.current;
    const result = await saveSiteContent(
      { ...snapshot, towns: snapshot.towns.map(({ name, lat, lng }) => ({ name, lat, lng })) },
      townsRef.current,
    );
    setOk(result.ok);
    setMessage(result.message);
    setStatus("");
    if (result.ok) router.refresh();
    return result;
  }

  useImperativeHandle(ref, () => ({ save: saveNow }));

  function save() {
    setMessage("");
    start(async () => {
      await saveNow();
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

  function dropSectionOn(targetId: SectionId) {
    if (!dragId || dragId === targetId) return;
    const order = content.sectionOrder;
    const from = order.indexOf(dragId);
    const to = order.indexOf(targetId);
    if (from < 0 || to < 0) return;
    const next = [...order];
    const [item] = next.splice(from, 1);
    next.splice(to, 0, item);
    setContent({ ...content, sectionOrder: next });
    setDragId(null);
  }

  function toggleHidden(id: SectionId) {
    if (id === "hero" || id === "contact") return;
    setContent({
      ...content,
      hiddenSections: hidden.has(id)
        ? content.hiddenSections.filter((item) => item !== id)
        : [...content.hiddenSections, id],
    });
  }

  function updatePairs(key: "whyPoints" | "quoteSteps", next: TextPair[]) {
    setContent({ ...content, [key]: next });
  }

  function updateFaq(next: FaqItem[]) {
    setContent({ ...content, faq: next });
  }

  const editors: Record<SectionId, ReactNode> = {
    hero: (
      <div className="space-y-3">
        <label className="block text-sm font-semibold">
          Hasło
          <input className={field} value={content.tagline} onChange={(event) => setContent({ ...content, tagline: event.target.value })} />
        </label>
        <label className="block text-sm font-semibold">
          Wstęp
          <textarea className={area} value={content.about} onChange={(event) => setContent({ ...content, about: event.target.value })} />
        </label>
        <label className="block text-sm font-semibold">
          Zasięg pod wstępem
          <input className={field} value={content.reach} onChange={(event) => setContent({ ...content, reach: event.target.value })} />
        </label>
      </div>
    ),
    why: (
      <div className="space-y-3">
        <label className="block text-sm font-semibold">
          Tytuł
          <input className={field} value={content.whyTitle} onChange={(event) => setContent({ ...content, whyTitle: event.target.value })} />
        </label>
        <label className="block text-sm font-semibold">
          Opis
          <textarea className={area} value={content.whyText} onChange={(event) => setContent({ ...content, whyText: event.target.value })} />
        </label>
        <div className="space-y-3">
          {content.whyPoints.map((point, index) => (
            <div key={index} className="rounded-xl bg-[#f3f7fb] p-3">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <p className="text-sm font-semibold">Kafel {index + 1}</p>
                <span className="flex flex-wrap gap-1">
                  <Shift
                    index={index}
                    total={content.whyPoints.length}
                    onMove={(direction) => updatePairs("whyPoints", move(content.whyPoints, index, direction))}
                  />
                  <button
                    type="button"
                    className="inline-flex min-h-10 items-center rounded-full px-3 text-sm font-semibold text-[#64748b] disabled:opacity-40"
                    disabled={content.whyPoints.length <= 1}
                    onClick={() => updatePairs("whyPoints", content.whyPoints.filter((_, itemIndex) => itemIndex !== index))}
                  >
                    Usuń
                  </button>
                </span>
              </div>
              <input
                className={field}
                value={point.title}
                onChange={(event) => {
                  updatePairs(
                    "whyPoints",
                    content.whyPoints.map((item, itemIndex) =>
                      itemIndex === index ? { ...item, title: event.target.value } : item,
                    ),
                  );
                }}
              />
              <textarea
                className={area}
                value={point.text}
                onChange={(event) => {
                  updatePairs(
                    "whyPoints",
                    content.whyPoints.map((item, itemIndex) =>
                      itemIndex === index ? { ...item, text: event.target.value } : item,
                    ),
                  );
                }}
              />
            </div>
          ))}
        </div>
        {content.whyPoints.length < 8 ? (
          <button
            type="button"
            className="inline-flex min-h-11 items-center justify-center rounded-full border border-[#d7e2ee] px-5 text-sm font-semibold"
            onClick={() => updatePairs("whyPoints", [...content.whyPoints, { title: "Nowy kafel", text: "" }])}
          >
            Dodaj kafel
          </button>
        ) : null}
      </div>
    ),
    services: (
      <div className="space-y-4">
        <p className="text-sm text-[#3d4f66]">Nazwy i opisy możesz zmieniać. Kolejność też. Same usługi zostają — są powiązane z formularzem wyceny.</p>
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
    ),
    realizations: (
      <p className="text-sm text-[#3d4f66]">Zdjęcia, tytuł, opis i lokalizację dodasz w menu Realizacje. Tutaj ustawiasz tylko miejsce i widoczność tej sekcji.</p>
    ),
    reviews: (
      <p className="text-sm text-[#3d4f66]">Treść opinii zmienisz niżej na tej stronie. Tutaj ustawiasz tylko miejsce i widoczność sekcji.</p>
    ),
    steps: (
      <div className="space-y-3">
        {content.quoteSteps.map((step, index) => (
          <div key={index} className="rounded-xl bg-[#f3f7fb] p-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <p className="text-sm font-semibold">Krok {index + 1}</p>
              <span className="flex flex-wrap gap-1">
                <Shift
                  index={index}
                  total={content.quoteSteps.length}
                  onMove={(direction) => updatePairs("quoteSteps", move(content.quoteSteps, index, direction))}
                />
                <button
                  type="button"
                  className="inline-flex min-h-10 items-center rounded-full px-3 text-sm font-semibold text-[#64748b] disabled:opacity-40"
                  disabled={content.quoteSteps.length <= 1}
                  onClick={() => updatePairs("quoteSteps", content.quoteSteps.filter((_, itemIndex) => itemIndex !== index))}
                >
                  Usuń
                </button>
              </span>
            </div>
            <input
              className={field}
              value={step.title}
              onChange={(event) => {
                updatePairs(
                  "quoteSteps",
                  content.quoteSteps.map((item, itemIndex) =>
                    itemIndex === index ? { ...item, title: event.target.value } : item,
                  ),
                );
              }}
            />
            <textarea
              className={area}
              value={step.text}
              onChange={(event) => {
                updatePairs(
                  "quoteSteps",
                  content.quoteSteps.map((item, itemIndex) =>
                    itemIndex === index ? { ...item, text: event.target.value } : item,
                  ),
                );
              }}
            />
          </div>
        ))}
        {content.quoteSteps.length < 8 ? (
          <button
            type="button"
            className="inline-flex min-h-11 items-center justify-center rounded-full border border-[#d7e2ee] px-5 text-sm font-semibold"
            onClick={() => updatePairs("quoteSteps", [...content.quoteSteps, { title: "Nowy krok", text: "" }])}
          >
            Dodaj krok
          </button>
        ) : null}
      </div>
    ),
    area: (
      <div className="space-y-3">
        <label className="block text-sm font-semibold">
          Opis obszaru
          <textarea className={area} value={content.area} onChange={(event) => setContent({ ...content, area: event.target.value })} />
        </label>
        <label className="block text-sm font-semibold">
          Godziny
          <input className={field} value={content.hours} onChange={(event) => setContent({ ...content, hours: event.target.value })} />
        </label>
        <p className="text-sm font-semibold">Miejscowości</p>
        <p className="text-sm font-normal text-[#3d4f66]">
          Tu jest cała lista z mapy. Nową miejscowość da się dodać, gdy jest jej granica. Jak jej nie ma, napisz do Jakuba.
        </p>
        <ul className="space-y-2">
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
        <div className="flex flex-col gap-2 sm:flex-row">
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
        {townNote ? <p className="text-sm font-medium text-red-800">{townNote}</p> : null}
        <p className="text-sm text-[#3d4f66]">Po zapisie granice obejmują całą listę, w tej kolejności. Mapa pod formularzem odświeży się po zapisie.</p>
      </div>
    ),
    faq: (
      <div className="space-y-4">
        <p className="text-sm text-[#3d4f66]">
          Możesz dodać i usunąć pytania. Na stronie pojawia się dokładnie to, co tu zapiszesz — nic nie dokleja się samo.
        </p>
        {content.faq.map((item, index) => (
          <div key={item.id} className="rounded-xl bg-[#f3f7fb] p-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <p className="text-sm font-semibold">Pytanie {index + 1}</p>
              <span className="flex flex-wrap gap-1">
                <Shift
                  index={index}
                  total={content.faq.length}
                  onMove={(direction) => updateFaq(move(content.faq, index, direction))}
                />
                <button
                  type="button"
                  className="inline-flex min-h-10 items-center rounded-full px-3 text-sm font-semibold text-[#64748b] disabled:opacity-40"
                  disabled={content.faq.length <= 1}
                  onClick={() => updateFaq(content.faq.filter((entry) => entry.id !== item.id))}
                >
                  Usuń
                </button>
              </span>
            </div>
            <input
              className={field}
              value={item.question}
              onChange={(event) =>
                updateFaq(
                  content.faq.map((entry) =>
                    entry.id === item.id ? { ...entry, question: event.target.value } : entry,
                  ),
                )
              }
            />
            <textarea
              className={area}
              value={item.answer}
              onChange={(event) =>
                updateFaq(
                  content.faq.map((entry) =>
                    entry.id === item.id ? { ...entry, answer: event.target.value } : entry,
                  ),
                )
              }
            />
          </div>
        ))}
        {content.faq.length < 20 ? (
          <button
            type="button"
            className="inline-flex min-h-11 items-center justify-center rounded-full border border-[#d7e2ee] px-5 text-sm font-semibold"
            onClick={() =>
              updateFaq([...content.faq, { id: newFaqId(content.faq), question: "Nowe pytanie", answer: "" }])
            }
          >
            Dodaj pytanie
          </button>
        ) : null}
      </div>
    ),
    contact: (
      <div className="space-y-3">
        <p className="text-sm text-[#3d4f66]">
          Telefon, WhatsApp i formularz zostają. Tu ustawisz adres widoczny w kontakcie i w stopce oraz godziny w obszarze.
        </p>
        <label className="block text-sm font-semibold">
          Ulica i numer
          <input
            className={field}
            value={content.contactStreet}
            placeholder="np. ul. Przykładowa 12"
            onChange={(event) => setContent({ ...content, contactStreet: event.target.value })}
          />
          <span className="mt-1 block text-sm font-normal text-[#3d4f66]">Zostaw puste, jeśli ulicy nie pokazujesz.</span>
        </label>
        <label className="block text-sm font-semibold">
          Miasto
          <input
            className={field}
            value={content.contactCity}
            onChange={(event) => setContent({ ...content, contactCity: event.target.value })}
          />
        </label>
        <label className="block text-sm font-semibold">
          Kod pocztowy
          <input
            className={field}
            value={content.contactPostalCode}
            onChange={(event) => setContent({ ...content, contactPostalCode: event.target.value })}
          />
        </label>
      </div>
    ),
  };

  return (
    <div className={cn("space-y-6", !docked && "pb-28")}>
      <section className="rounded-2xl border border-[#d7e2ee] bg-white p-5">
        <h2 className="text-lg font-bold">Układ strony</h2>
        <p className="mt-2 text-sm text-[#3d4f66]">
          Rozwiń kafelek, żeby edytować treść. Przeciągnij uchwyt albo użyj strzałek. Oko ukrywa sekcję na stronie i w menu — nagłówek i kontakt zostają zawsze.
        </p>
        <ul className="mt-4 space-y-3">
          {content.sectionOrder.map((id, index) => {
            const open = openId === id;
            const isHidden = hidden.has(id);
            const canHide = id !== "hero" && id !== "contact";
            return (
              <li
                key={id}
                onDragOver={(event) => event.preventDefault()}
                onDrop={() => dropSectionOn(id)}
                className={cn(
                  "overflow-hidden rounded-xl border bg-white",
                  isHidden ? "border-dashed border-[#cbd5e1] opacity-70" : "border-[#d7e2ee]",
                  dragId === id && "ring-2 ring-[#4C1D95]/25",
                )}
              >
                <div className="flex items-center gap-1 px-3 py-2.5">
                  <button
                    type="button"
                    draggable
                    onDragStart={() => setDragId(id)}
                    onDragEnd={() => setDragId(null)}
                    className="cursor-grab text-[#94a3b8] hover:text-[#64748b]"
                    aria-label="Przeciągnij sekcję"
                  >
                    <GripVertical className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    className="min-w-0 flex-1 text-left text-sm font-semibold text-[#071428]"
                    onClick={() => setOpenId(open ? null : id)}
                  >
                    {sectionLabels[id]}
                    {isHidden ? <span className="ml-2 text-xs font-medium text-[#64748b]">ukryte</span> : null}
                  </button>
                  <button
                    type="button"
                    aria-label="Wyżej"
                    className="inline-flex h-10 w-10 items-center justify-center rounded-full text-[#64748b] hover:bg-[#f3f7fb] disabled:opacity-30"
                    disabled={index === 0}
                    onClick={() => shiftSection(index, -1)}
                  >
                    <ChevronUp className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    aria-label="Niżej"
                    className="inline-flex h-10 w-10 items-center justify-center rounded-full text-[#64748b] hover:bg-[#f3f7fb] disabled:opacity-30"
                    disabled={index === content.sectionOrder.length - 1}
                    onClick={() => shiftSection(index, 1)}
                  >
                    <ChevronDown className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    aria-label={isHidden ? "Pokaż" : "Ukryj"}
                    className={cn(
                      "inline-flex h-10 w-10 items-center justify-center rounded-full hover:bg-[#f3f7fb] disabled:opacity-30",
                      isHidden ? "text-[#94a3b8]" : "text-[#4C1D95]",
                    )}
                    disabled={!canHide}
                    onClick={() => toggleHidden(id)}
                  >
                    {isHidden ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
                {open ? <div className="border-t border-[#e8eef5] px-4 py-4">{editors[id]}</div> : null}
              </li>
            );
          })}
        </ul>
      </section>

      {!docked ? (
        <AdminSaveBar
          label="Zapisz stronę"
          pending={pending}
          status={status}
          message={message}
          ok={ok}
          onSave={save}
        />
      ) : null}
    </div>
  );
});

