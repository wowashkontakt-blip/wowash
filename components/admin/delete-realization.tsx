"use client";

import { deleteRealization } from "@/app/actions/admin";

export function DeleteRealization({ id }: { id: string }) {
  return (
    <form
      action={deleteRealization}
      onSubmit={(event) => {
        if (!window.confirm("Usunąć tę realizację ze strony?")) event.preventDefault();
      }}
    >
      <input type="hidden" name="id" value={id} />
      <button type="submit" className="inline-flex min-h-11 items-center text-sm font-semibold text-red-800">
        Usuń
      </button>
    </form>
  );
}
