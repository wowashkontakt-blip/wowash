"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";

import { saveLetters } from "@/app/actions/letters";

type Letters = {
  customer: { subject: string; body: string };
  owner: { subject: string; body: string };
};

const field = "mt-1 min-h-11 w-full rounded-xl border border-[#d7e2ee] px-3 text-sm";

function Tile({
  title,
  note,
  value,
  onChange,
}: {
  title: string;
  note: string;
  value: { subject: string; body: string };
  onChange: (next: { subject: string; body: string }) => void;
}) {
  return (
    <article className="overflow-hidden rounded-2xl border border-[#d7e2ee] bg-white">
      <div className="h-1 bg-gradient-to-r from-[#4c1d95] via-[#2563eb] to-[#38bdf8]" />
      <div className="p-5">
        <img src="/logo-mark.png" alt="" className="h-10 w-auto" />
        <h2 className="mt-4 text-lg font-bold">{title}</h2>
        <p className="mt-1 text-sm text-[#3d4f66]">{note}</p>
        <label className="mt-4 block text-sm font-semibold">
          Temat
          <input className={field} value={value.subject} onChange={(event) => onChange({ ...value, subject: event.target.value })} />
        </label>
        <label className="mt-3 block text-sm font-semibold">
          Treść
          <textarea className={`${field} min-h-48 py-2`} value={value.body} onChange={(event) => onChange({ ...value, body: event.target.value })} />
        </label>
        <div className="mt-4 rounded-2xl bg-[#f3f7fb] p-4">
          <p className="text-xs font-bold tracking-[0.14em] text-[#2563eb] uppercase">Podgląd</p>
          <p className="mt-2 text-sm font-semibold">{value.subject || "Temat"}</p>
          <p className="mt-2 whitespace-pre-wrap text-sm leading-6 text-[#0f172a]">{value.body}</p>
        </div>
      </div>
    </article>
  );
}

export function LettersForm({ initial }: { initial: Letters }) {
  const [letters, setLetters] = useState(initial);
  const [message, setMessage] = useState("");
  const [ok, setOk] = useState(false);
  const [pending, start] = useTransition();
  const router = useRouter();

  return (
    <div className="space-y-4">
      <div className="grid gap-4 xl:grid-cols-2">
        <Tile
          title="Do klienta"
          note="Wychodzi automatycznie po formularzu. Znaczniki: {imie} {miejscowosc} {usluga} {telefon} {email} {wiadomosc}."
          value={letters.customer}
          onChange={(customer) => setLetters({ ...letters, customer })}
        />
        <Tile
          title="Do WoWash"
          note="Kopia na wowashkontakt@gmail.com, żeby zapytanie nie zginęło w skrzynce."
          value={letters.owner}
          onChange={(owner) => setLetters({ ...letters, owner })}
        />
      </div>
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <button
          type="button"
          disabled={pending}
          className="inline-flex min-h-11 items-center justify-center rounded-full bg-gradient-to-r from-[#4C1D95] to-[#2563EB] px-6 text-sm font-semibold text-white disabled:opacity-60"
          onClick={() => {
            setMessage("");
            start(async () => {
              const result = await saveLetters(letters);
              setOk(result.ok);
              setMessage(result.message);
              if (result.ok) router.refresh();
            });
          }}
        >
          {pending ? "Zapisuję…" : "Zapisz odpowiedzi"}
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
