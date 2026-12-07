"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";

import { saveReviews } from "@/app/actions/showcase";
import type { StoredReview } from "@/lib/reviews-store";

export function ReviewsForm({ reviews }: { reviews: StoredReview[] }) {
  const [items, setItems] = useState(reviews);
  const [message, setMessage] = useState("");
  const [ok, setOk] = useState(false);
  const [pending, startTransition] = useTransition();
  const router = useRouter();

  function update(index: number, patch: Partial<StoredReview>) {
    setItems((current) => current.map((item, itemIndex) => (itemIndex === index ? { ...item, ...patch } : item)));
  }

  function move(index: number, delta: number) {
    const next = index + delta;
    if (next < 0 || next >= items.length) return;
    setItems((current) => {
      const copy = [...current];
      const [row] = copy.splice(index, 1);
      if (!row) return current;
      copy.splice(next, 0, row);
      return copy;
    });
  }

  return (
    <form
      className="space-y-4 rounded-2xl border border-[#d7e2ee] bg-white p-5"
      onSubmit={(event) => {
        event.preventDefault();
        startTransition(async () => {
          const result = await saveReviews(items);
          setOk(result.ok);
          setMessage(result.message);
          if (result.ok) router.refresh();
        });
      }}
    >
      <div>
        <h2 className="text-lg font-bold">Opinie</h2>
        <p className="mt-1 text-sm text-[#3d4f66]">Te opinie są na stronie. Możesz je poprawić, usunąć i dodać nową.</p>
      </div>
      <ul className="space-y-3">
        {items.map((item, index) => (
          <li key={item.id} className="space-y-2 rounded-xl border border-[#d7e2ee] p-3">
            <div className="flex flex-wrap gap-2">
              <button type="button" className="min-h-10 rounded-full border border-[#d7e2ee] px-3 text-sm font-semibold" onClick={() => move(index, -1)} disabled={index === 0}>
                Wyżej
              </button>
              <button type="button" className="min-h-10 rounded-full border border-[#d7e2ee] px-3 text-sm font-semibold" onClick={() => move(index, 1)} disabled={index === items.length - 1}>
                Niżej
              </button>
              <button type="button" className="min-h-10 rounded-full px-3 text-sm font-semibold text-[#64748b]" onClick={() => setItems((current) => current.filter((row) => row.id !== item.id))}>
                Usuń
              </button>
            </div>
            <label className="block text-sm font-semibold">
              Autor
              <input value={item.author} onChange={(event) => update(index, { author: event.target.value })} className="mt-1 min-h-11 w-full rounded-xl border border-[#d7e2ee] px-3 font-normal" />
            </label>
            <label className="block text-sm font-semibold">
              Ocena
              <select value={item.rating} onChange={(event) => update(index, { rating: Number(event.target.value) })} className="mt-1 min-h-11 w-full rounded-xl border border-[#d7e2ee] bg-white px-3 font-normal">
                {[5, 4, 3, 2, 1].map((rating) => (
                  <option key={rating} value={rating}>
                    {rating} na 5
                  </option>
                ))}
              </select>
            </label>
            <label className="block text-sm font-semibold">
              Treść
              <textarea value={item.text} onChange={(event) => update(index, { text: event.target.value })} className="mt-1 min-h-28 w-full rounded-xl border border-[#d7e2ee] px-3 py-2 font-normal" />
            </label>
          </li>
        ))}
      </ul>
      <button
        type="button"
        className="min-h-11 rounded-full border border-[#d7e2ee] px-4 text-sm font-semibold"
        onClick={() => setItems((current) => [...current, { id: `opinia-${Date.now()}`, author: "", rating: 5, text: "" }])}
      >
        Dodaj opinię
      </button>
      <button type="submit" disabled={pending} className="inline-flex min-h-11 items-center rounded-full bg-gradient-to-r from-[#4C1D95] to-[#2563EB] px-5 font-semibold text-white disabled:opacity-60">
        {pending ? "Zapisuję…" : "Zapisz opinie"}
      </button>
      {message ? (
        <p role={ok ? "status" : "alert"} className={ok ? "text-sm font-medium text-[#166534]" : "text-sm font-medium text-red-800"}>
          {message}
        </p>
      ) : null}
    </form>
  );
}
