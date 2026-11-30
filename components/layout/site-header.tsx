"use client";

import Link from "next/link";
import { useState } from "react";

import { site } from "@/lib/site";

export function SiteHeader({ links }: { links: readonly { href: string; label: string }[] }) {
  const [open, setOpen] = useState(false);

  return (
    <header className="sticky top-0 z-30 border-b border-line/70 bg-white/90 backdrop-blur-md">
      <div className="mx-auto flex h-12 w-full max-w-6xl items-center justify-between gap-3 px-4 max-[380px]:px-[max(1rem,env(safe-area-inset-left))] max-[380px]:pr-[max(1rem,env(safe-area-inset-right))] lg:h-16">
        <Link href="/" className="inline-flex min-w-0 shrink items-center" aria-label="WoWash — strona główna">
          <img
            src="/logo-mark.png"
            alt=""
            width={498}
            height={386}
            className="h-8 w-auto object-contain object-left max-[380px]:max-w-[42vw] lg:h-10"
          />
        </Link>

        <nav className="hidden min-w-0 items-center lg:flex" aria-label="Sekcje strony">
          {links.map((item) => (
            <a
              key={item.href}
              href={item.href}
              className="inline-flex min-h-11 items-center whitespace-nowrap rounded-full px-2 text-[0.75rem] font-semibold text-[#071428] hover:bg-[#eef4fa] xl:px-2.5 xl:text-[0.8125rem]"
            >
              {item.label}
            </a>
          ))}
        </nav>

        <div className="flex shrink-0 items-center gap-2">
          <a
            href={site.phoneHref}
            className="cta-solid btn-glow hidden min-h-11 items-center gap-1.5 rounded-full px-4 text-sm font-semibold text-white md:inline-flex"
          >
            Zadzwoń {site.phoneDisplay}
          </a>
          <button
            type="button"
            className="inline-flex min-h-11 items-center rounded-full border border-line bg-white px-3 text-sm font-semibold lg:hidden"
            aria-expanded={open}
            aria-controls="menu-mobilne"
            onClick={() => setOpen((value) => !value)}
          >
            {open ? "Zamknij" : "Menu"}
          </button>
        </div>
      </div>

      {open ? (
        <nav id="menu-mobilne" className="menu-panel border-t border-line bg-white px-4 py-2 lg:hidden" aria-label="Sekcje strony">
          {links.map((item) => (
            <a
              key={item.href}
              href={item.href}
              className="flex min-h-11 items-center text-base font-semibold"
              onClick={() => setOpen(false)}
            >
              {item.label}
            </a>
          ))}
        </nav>
      ) : null}
      <div className="brand-line h-px" />
    </header>
  );
}
