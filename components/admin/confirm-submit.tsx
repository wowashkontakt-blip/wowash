"use client";

export function ConfirmSubmit({
  action,
  id,
  label,
  question,
  tone = "muted",
}: {
  action: (formData: FormData) => void;
  id: string;
  label: string;
  question: string;
  tone?: "muted" | "strong";
}) {
  return (
    <form
      action={action}
      onSubmit={(event) => {
        if (!window.confirm(question)) event.preventDefault();
      }}
    >
      <input type="hidden" name="id" value={id} />
      {label === "Załatwione" ? <input type="hidden" name="status" value="zalatwione" /> : null}
      <button
        type="submit"
        className={
          tone === "strong"
            ? "inline-flex min-h-11 items-center text-sm font-semibold text-[#1e3a8a]"
            : "inline-flex min-h-11 items-center text-sm font-semibold text-[#64748b]"
        }
      >
        {label}
      </button>
    </form>
  );
}
