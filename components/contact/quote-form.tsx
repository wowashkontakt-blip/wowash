"use client";

import { useActionState, useEffect, useId, useRef, useState, useTransition, type ReactNode } from "react";
import { useSearchParams } from "next/navigation";

import { submitQuote, type QuoteActionState } from "@/app/actions/quote";
import { isServiceId, services, type ServiceId } from "@/lib/services";
import { cn } from "@/lib/utils";
import { quotePhotoError, type QuoteValues } from "@/lib/validations/quote";

const initialState: QuoteActionState = { ok: false, message: "" };

const controlClass =
  "mt-1 min-h-11 w-full max-w-full rounded-xl border bg-white px-3 text-base text-foreground";

type ControlProps = {
  id: string;
  className: string;
  "aria-invalid"?: boolean;
  "aria-describedby"?: string;
};

export function QuoteFormForQuery({
  serviceOptions,
}: {
  serviceOptions: readonly { id: ServiceId; title: string }[];
}) {
  const params = useSearchParams();
  const value = params.get("usluga");
  const initialService = value && isServiceId(value) ? value : "";
  return <QuoteForm key={initialService} initialService={initialService} serviceOptions={serviceOptions} />;
}

async function compressPhoto(file: File) {
  const bitmap = await createImageBitmap(file);
  const maxEdge = 1600;
  const scale = Math.min(1, maxEdge / Math.max(bitmap.width, bitmap.height));
  const width = Math.max(1, Math.round(bitmap.width * scale));
  const height = Math.max(1, Math.round(bitmap.height * scale));
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext("2d");
  if (!context) throw new Error("zdjecie");
  context.drawImage(bitmap, 0, 0, width, height);
  bitmap.close();
  let quality = 0.72;
  let blob: Blob | null = null;
  for (let attempt = 0; attempt < 4; attempt += 1) {
    blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/jpeg", quality));
    if (blob && blob.size <= 1_400_000) break;
    quality -= 0.15;
  }
  if (!blob) throw new Error("zdjecie");
  if (blob.size > 1_400_000) throw new Error("duze");
  return new File([blob], "zdjecie.jpg", { type: "image/jpeg" });
}

export function QuoteForm({
  initialService,
  serviceOptions = services,
}: {
  initialService: ServiceId | "";
  serviceOptions?: readonly { id: ServiceId; title: string }[];
}) {
  const [state, formAction, pending] = useActionState(submitQuote, initialState);
  const [preparing, setPreparing] = useState(false);
  const [, startTransition] = useTransition();
  const [fileError, setFileError] = useState<string | null>(null);
  const [consentError, setConsentError] = useState<string | null>(null);
  const [fileNames, setFileNames] = useState<string[]>([]);
  const photosRef = useRef<HTMLInputElement>(null);
  const formRef = useRef<HTMLFormElement>(null);
  const feedbackRef = useRef<HTMLDivElement>(null);
  const photosHintId = useId();

  useEffect(() => {
    if (!state.message) return;
    if (state.ok) {
      formRef.current?.reset();
      setFileNames([]);
      setFileError(null);
      setConsentError(null);
    }
    feedbackRef.current?.focus();
  }, [state]);

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const agreed = new FormData(event.currentTarget).get("consent") === "on";
    if (!agreed) {
      setConsentError("Zaznacz zgodę na przetwarzanie danych.");
      return;
    }
    setConsentError(null);
    const files = Array.from(photosRef.current?.files ?? []);
    const error = quotePhotoError(files);
    setFileError(error);
    if (error) return;
    setPreparing(true);
    const data = new FormData(event.currentTarget);
    data.delete("photos");
    try {
      for (const file of files) data.append("photos", await compressPhoto(file));
    } catch (error) {
      setFileError(
        error instanceof Error && error.message === "duze"
          ? "Po zmniejszeniu zdjęcie dalej jest za duże. Wybierz inne."
          : "Tego zdjęcia nie dało się odczytać. Zapisz je jako JPG.",
      );
      setPreparing(false);
      return;
    }
    setPreparing(false);
    startTransition(() => {
      formAction(data);
    });
  }

  function onPhotosChange(event: React.ChangeEvent<HTMLInputElement>) {
    const files = Array.from(event.target.files ?? []);
    setFileNames(files.map((file) => file.name));
    setFileError(quotePhotoError(files));
  }

  const feedback = state.message ? (
    <div
      ref={feedbackRef}
      tabIndex={-1}
      role={state.ok ? "status" : "alert"}
      className={cn(
        "scroll-mt-28 rounded-2xl border p-4",
        state.ok ? "border-[#15803d] bg-[#f0fdf4] text-[#166534]" : "border-red-700 bg-white",
      )}
    >
      <p className="font-semibold">{state.message}</p>
      {state.mailto ? (
        <>
          <p className="mt-2 text-sm text-muted">
            Serwer nie wysłał tej wiadomości. Otwórz e-mail, jeśli chcesz ją nadać. Zdjęć w tej
            treści nie ma.
          </p>
          <a
            href={state.mailto}
            className="mt-2 inline-flex min-h-11 items-center font-semibold text-[#1e3a8a] underline-offset-4 hover:underline"
          >
            Otwórz e-mail z treścią wyceny
          </a>
        </>
      ) : null}
    </div>
  ) : null;

  return (
    <form
      ref={formRef}
      id="formularz"
      action={formAction}
      onSubmit={onSubmit}
      noValidate
      className="min-w-0 scroll-mt-28 space-y-4 rounded-[1.35rem] border border-white/80 bg-white/90 p-5 shadow-[0_18px_40px_-28px_rgba(7,20,40,0.4)] backdrop-blur-sm sm:p-7"
    >
      <div>
        <h3 className="text-xl font-semibold">Dane do wyceny</h3>
        <p className="mt-2 text-sm text-muted">
          Odpowiemy w czasie 24 h. Jeśli mail z potwierdzeniem nie dojdzie, i tak mamy zapytanie.
        </p>
      </div>
      <input
        name="website"
        tabIndex={-1}
        autoComplete="off"
        aria-hidden
        className="absolute -left-[9999px] h-0 w-0 opacity-0"
      />

      <div className="grid gap-4 sm:grid-cols-2">
        <Field id="name" label="Imię" required error={fieldError(state, "name")}>
          {(props) => (
            <input {...props} name="name" type="text" autoComplete="name" maxLength={80} />
          )}
        </Field>
        <Field id="phone" label="Telefon" required error={fieldError(state, "phone")}>
          {(props) => (
            <input
              {...props}
              name="phone"
              type="tel"
              inputMode="tel"
              autoComplete="tel"
              maxLength={30}
            />
          )}
        </Field>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <Field id="email" label="E-mail" required error={fieldError(state, "email")}>
          {(props) => (
            <input {...props} name="email" type="email" autoComplete="email" maxLength={120} />
          )}
        </Field>
        <Field id="city" label="Miejscowość" required error={fieldError(state, "city")}>
          {(props) => (
            <input
              {...props}
              name="city"
              type="text"
              autoComplete="address-level2"
              maxLength={80}
            />
          )}
        </Field>
      </div>

      <Field id="service" label="Rodzaj usługi" required error={fieldError(state, "service")}>
        {(props) => (
          <select {...props} name="service" defaultValue={initialService}>
            <option value="">Wybierz rodzaj usługi</option>
            {serviceOptions.map((service) => (
              <option key={service.id} value={service.id}>
                {service.title}
              </option>
            ))}
          </select>
        )}
      </Field>

      <Field id="message" label="Wiadomość" error={fieldError(state, "message")}>
        {(props) => (
          <textarea
            {...props}
            name="message"
            rows={5}
            maxLength={2000}
            className={cn(props.className, "min-h-32 py-2")}
            placeholder="Podaj orientacyjny metraż i opisz zabrudzenia (opcjonalnie)"
          />
        )}
      </Field>

      <div>
        <label htmlFor="photos" className="block text-sm font-semibold">
          Zdjęcia
          <span className="font-normal text-muted"> (opcjonalnie)</span>
        </label>
        <input
          ref={photosRef}
          id="photos"
          type="file"
          accept="image/*"
          multiple
          onChange={onPhotosChange}
          aria-invalid={fileError ? true : undefined}
          aria-describedby={fileError ? `${photosHintId} photos-error` : photosHintId}
          className="sr-only"
        />
        <button
          type="button"
          onClick={() => photosRef.current?.click()}
          className="mt-2 inline-flex min-h-11 items-center justify-center rounded-full border border-[#c7d2fe] bg-white px-5 text-sm font-semibold text-[#1e3a8a]"
        >
          {fileNames.length > 0 ? "Zmień zdjęcia" : "Dodaj zdjęcia"}
        </button>
        <p id={photosHintId} className="mt-1 text-sm text-muted">
          JPG, PNG lub WEBP, najwyżej 8 plików, do 8 MB każdy. Przed wysłaniem zmniejszamy je w przeglądarce.
        </p>
        {fileNames.length > 0 ? (
          <ul className="mt-2 space-y-1 text-sm text-muted">
            {fileNames.map((name, index) => (
              <li key={`${name}-${index}`} className="truncate">
                {name}
              </li>
            ))}
          </ul>
        ) : null}
        {fileError ? (
          <p id="photos-error" className="mt-1 text-sm font-medium text-red-800">
            {fileError}
          </p>
        ) : null}
      </div>

      {feedback}

      <div>
        <label className="flex items-start gap-3 text-sm leading-6">
          <input
            name="consent"
            type="checkbox"
            value="on"
            className="mt-1 h-5 w-5 shrink-0 accent-[#4C1D95]"
            aria-invalid={Boolean(consentError || fieldError(state, "consent")) || undefined}
            onChange={() => setConsentError(null)}
          />
          <span>
            Zgadzam się na przetwarzanie imienia, telefonu, e-maila, miejscowości, opisu i zdjęć przez WoWash w celu
            wyceny i kontaktu w sprawie zlecenia. Nie sprzedajemy tych danych.
          </span>
        </label>
        {consentError || fieldError(state, "consent") ? (
          <p className="mt-1 text-sm font-medium text-red-800">{consentError || fieldError(state, "consent")}</p>
        ) : null}
      </div>

      <button
        type="submit"
        disabled={pending || preparing}
        className="inline-flex min-h-11 w-full items-center justify-center rounded-full bg-gradient-to-r from-[#4C1D95] to-[#2563EB] px-5 font-semibold text-white disabled:opacity-70 sm:w-auto"
      >
        {preparing ? "Przygotowuję zdjęcia…" : pending ? "Wysyłanie…" : "Wyślij zapytanie"}
      </button>
    </form>
  );
}

function fieldError(state: QuoteActionState, key: keyof QuoteValues): string | undefined {
  return state.fieldErrors?.[key]?.[0];
}

function Field({
  id,
  label,
  required,
  error,
  children,
}: {
  id: string;
  label: string;
  required?: boolean;
  error?: string;
  children: (props: ControlProps) => ReactNode;
}) {
  const errorId = `${id}-error`;

  return (
    <div className="min-w-0">
      <label htmlFor={id} className="block text-sm font-semibold">
        {label}
        {required ? <span className="sr-only"> (wymagane)</span> : null}
      </label>
      {children({
        id,
        className: cn(controlClass, error ? "border-red-700" : "border-line"),
        "aria-invalid": error ? true : undefined,
        "aria-describedby": error ? errorId : undefined,
      })}
      {error ? (
        <p id={errorId} className="mt-1 text-sm font-medium text-red-800">
          {error}
        </p>
      ) : null}
    </div>
  );
}
