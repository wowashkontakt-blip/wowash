"use client";

import { useEffect, useState } from "react";

type InstallPrompt = Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: string }> };

function isStandalone() {
  if (typeof window === "undefined") return false;
  return (
    window.matchMedia("(display-mode: standalone)").matches ||
    ("standalone" in navigator && Boolean((navigator as Navigator & { standalone?: boolean }).standalone))
  );
}

export function InstallAdmin() {
  const [prompt, setPrompt] = useState<InstallPrompt | null>(null);
  const [installed, setInstalled] = useState(false);
  const [ios, setIos] = useState(false);

  useEffect(() => {
    setInstalled(isStandalone());
    setIos(/iphone|ipad|ipod/i.test(navigator.userAgent));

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

  if (installed) {
    return <p className="px-2 text-xs text-white/60">Panel jest na ekranie telefonu.</p>;
  }

  if (prompt) {
    return (
      <button
        type="button"
        className="flex min-h-11 w-full items-center rounded-xl px-2 text-left text-sm font-semibold text-white hover:bg-white/10"
        onClick={() => {
          void prompt.prompt().then(() => prompt.userChoice).then((choice) => {
            if (choice.outcome === "accepted") setInstalled(true);
            setPrompt(null);
          });
        }}
      >
        Zainstaluj panel
      </button>
    );
  }

  if (ios) {
    return (
      <p className="px-2 text-xs leading-5 text-white/60">
        Na iPhonie: Udostępnij → „Do ekranu początkowego”. Otwórz panel w Safari (nie w Chrome).
      </p>
    );
  }

  return (
    <p className="px-2 text-xs leading-5 text-white/60">
      Na Androidzie w Chrome: menu ⋮ → „Zainstaluj aplikację” albo „Dodaj do ekranu głównego”. Wejdź na /admin przez HTTPS.
    </p>
  );
}
