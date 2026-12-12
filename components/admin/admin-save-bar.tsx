"use client";

import { Loader2 } from "lucide-react";

import { cn } from "@/lib/utils";

export function AdminSaveBar({
  label,
  pending,
  status,
  message,
  ok,
  onSave,
  disabled,
  hint = "Zmiany wchodzą na stronę po zapisie.",
}: {
  label: string;
  pending: boolean;
  status?: string;
  message?: string;
  ok?: boolean;
  onSave: () => void;
  disabled?: boolean;
  hint?: string;
}) {
  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-0 z-40 lg:left-64">
      <div className="pointer-events-auto border-t border-[#d7e2ee] bg-white/95 px-4 py-3 shadow-[0_-12px_40px_-20px_rgba(7,20,40,0.35)] backdrop-blur">
        <div className="mx-auto flex w-full max-w-6xl flex-col gap-2 sm:flex-row sm:items-center sm:gap-4">
          <button
            type="button"
            disabled={pending || disabled}
            onClick={onSave}
            className={cn(
              "inline-flex min-h-11 items-center justify-center gap-2 rounded-full bg-gradient-to-r from-[#4C1D95] to-[#2563EB] px-6 text-sm font-semibold text-white transition disabled:opacity-60",
              pending && "pr-5",
            )}
          >
            {pending ? <Loader2 className="h-4 w-4 shrink-0 animate-spin" aria-hidden /> : null}
            {pending ? status || "Zapisuję…" : label}
          </button>
          {message ? (
            <p
              role={ok ? "status" : "alert"}
              className={cn(
                "text-sm font-medium transition-opacity",
                ok ? "text-[#166534]" : "text-red-800",
              )}
            >
              {message}
            </p>
          ) : (
            <p className="text-sm text-[#3d4f66]">{hint}</p>
          )}
        </div>
      </div>
    </div>
  );
}
