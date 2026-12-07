"use client";

import { useEffect, useState } from "react";

type InstallPrompt = Event & { prompt: () => Promise<void> };

export function InstallAdmin() {
  const [prompt, setPrompt] = useState<InstallPrompt | null>(null);
  const [installed, setInstalled] = useState(false);

  useEffect(() => {
    const onPrompt = (event: Event) => {
      event.preventDefault();
      setPrompt(event as InstallPrompt);
    };
    const onInstalled = () => {
      setInstalled(true);
      setPrompt(null);
    };
    window.addEventListener("beforeinstallprompt", onPrompt);
    window.addEventListener("appinstalled", onInstalled);
    return () => {
      window.removeEventListener("beforeinstallprompt", onPrompt);
      window.removeEventListener("appinstalled", onInstalled);
    };
  }, []);

  if (installed) return <p className="px-2 text-xs text-white/60">Panel jest na ekranie telefonu.</p>;

  if (prompt) {
    return (
      <button
        type="button"
        className="flex min-h-11 w-full items-center rounded-xl px-2 text-left text-sm font-semibold text-white hover:bg-white/10"
        onClick={() => void prompt.prompt()}
      >
        Zainstaluj panel
      </button>
    );
  }

  return (
    <p className="px-2 text-xs leading-5 text-white/60">
      Na Androidzie w Chrome: menu przeglądarki, potem „Dodaj do ekranu głównego”. Panel otworzy się jak aplikacja.
    </p>
  );
}
