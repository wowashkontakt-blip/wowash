"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState, type ReactNode } from "react";
import {
  ExternalLink,
  FileText,
  Images,
  LayoutDashboard,
  Mail,
  Mails,
  Menu,
  MousePointerClick,
  Search,
  X,
} from "lucide-react";

import { logout } from "@/app/actions/admin";
import { InstallAdmin } from "@/components/admin/install-admin";
import { cn } from "@/lib/utils";

const nav = [
  { href: "/admin", label: "Pulpit", icon: LayoutDashboard, exact: true },
  { href: "/admin/strona", label: "Strona", icon: FileText },
  { href: "/admin/realizacje", label: "Realizacje", icon: Images },
  { href: "/admin/poczta", label: "Poczta", icon: Mail },
  { href: "/admin/odpowiedzi", label: "Odpowiedzi", icon: Mails },
  { href: "/admin/ruch", label: "Ruch", icon: MousePointerClick },
  { href: "/admin/pozycjonowanie", label: "Pozycjonowanie", icon: Search },
] as const;

function active(pathname: string, href: string, exact?: boolean) {
  if (exact) return pathname === href;
  return pathname === href || pathname.startsWith(`${href}/`);
}

export function AdminShell({
  children,
  newInquiries,
}: {
  children: ReactNode;
  newInquiries: number;
}) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);

  const links = (
    <nav className="mt-6 flex flex-col gap-1" aria-label="Panel">
      {nav.map((item) => {
        const Icon = item.icon;
        const on = active(pathname, item.href, "exact" in item && item.exact);
        return (
          <Link
            key={item.href}
            href={item.href}
            onClick={() => setOpen(false)}
            className={cn(
              "flex min-h-11 items-center gap-3 rounded-xl px-3 text-sm font-semibold",
              on ? "bg-white text-[#1e3a8a]" : "text-white/80 hover:bg-white/10 hover:text-white",
            )}
          >
            <Icon className="h-4 w-4 shrink-0" aria-hidden />
            <span className="min-w-0 flex-1">{item.label}</span>
            {item.href === "/admin/poczta" && newInquiries > 0 ? (
              <span className="rounded-full bg-[#38bdf8] px-2 py-0.5 text-xs font-bold text-[#071428]">
                {newInquiries}
              </span>
            ) : null}
          </Link>
        );
      })}
    </nav>
  );

  return (
    <div className="min-h-screen bg-[#f3f7fb] text-[#071428]">
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 flex-col bg-[#071428] px-4 py-5 lg:flex">
        <Link href="/admin" className="px-2">
          <span className="inline-flex rounded-xl bg-white px-2.5 py-1.5">
            <img src="/logo-mark.png" alt="" width={498} height={386} className="h-9 w-auto" />
          </span>
          <p className="mt-3 text-xs font-semibold tracking-[0.16em] text-white/50 uppercase">Panel</p>
        </Link>
        {links}
        <div className="mt-auto space-y-1 px-1 pt-6">
          <InstallAdmin />
          <a
            href="/"
            className="flex min-h-11 items-center gap-2 rounded-xl px-2 text-sm font-semibold text-white/80 hover:bg-white/10"
          >
            <ExternalLink className="h-4 w-4" aria-hidden />
            Zobacz stronę
          </a>
          <form action={logout}>
            <button type="submit" className="flex min-h-11 w-full items-center rounded-xl px-2 text-sm font-semibold text-white/80 hover:bg-white/10">
              Wyloguj
            </button>
          </form>
        </div>
      </aside>

      {open ? (
        <div className="fixed inset-0 z-40 lg:hidden">
          <button type="button" className="absolute inset-0 bg-[#071428]/50" aria-label="Zamknij menu" onClick={() => setOpen(false)} />
          <aside className="absolute inset-y-0 left-0 flex w-72 flex-col bg-[#071428] px-4 py-5">
            <div className="flex items-center justify-between px-2">
              <p className="text-sm font-bold text-white">WoWash</p>
              <button type="button" className="inline-flex min-h-11 min-w-11 items-center justify-center text-white" onClick={() => setOpen(false)} aria-label="Zamknij">
                <X className="h-5 w-5" />
              </button>
            </div>
            {links}
            <div className="mt-auto space-y-1 px-1 pt-6">
              <InstallAdmin />
              <a
                href="/"
                className="flex min-h-11 items-center gap-2 rounded-xl px-2 text-sm font-semibold text-white/80 hover:bg-white/10"
              >
                <ExternalLink className="h-4 w-4" aria-hidden />
                Zobacz stronę
              </a>
              <form action={logout}>
                <button type="submit" className="flex min-h-11 w-full items-center rounded-xl px-2 text-sm font-semibold text-white/80 hover:bg-white/10">
                  Wyloguj
                </button>
              </form>
            </div>
          </aside>
        </div>
      ) : null}

      <div className="lg:pl-64">
        <header className="sticky top-0 z-20 flex h-14 items-center justify-between border-b border-[#d7e2ee] bg-white/90 px-4 backdrop-blur lg:hidden">
          <button
            type="button"
            className="inline-flex min-h-11 items-center gap-2 text-sm font-semibold"
            onClick={() => setOpen(true)}
          >
            <Menu className="h-4 w-4" aria-hidden />
            Menu
          </button>
          <a href="/" className="text-sm font-semibold text-[#1e3a8a]">
            Strona
          </a>
        </header>
        <div className="mx-auto w-full max-w-6xl px-4 py-6 lg:px-8 lg:py-8">{children}</div>
      </div>
    </div>
  );
}
