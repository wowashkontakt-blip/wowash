import Link from "next/link";
import { Eye, Images, Mail, MousePointerClick } from "lucide-react";

import { countNewInquiries, readMail } from "@/lib/inquiries-store";
import { plDate } from "@/lib/pl-date";
import { readRealizations } from "@/lib/realizations-store";
import { serviceTitle } from "@/lib/services";
import { readTraffic, trafficDayKey, viewsOn } from "@/lib/traffic-store";

export default async function AdminHomePage() {
  const [traffic, items, mail, fresh] = await Promise.all([
    readTraffic(),
    readRealizations(),
    readMail(),
    countNewInquiries(),
  ]);
  const today = traffic.days[trafficDayKey()] ?? 0;
  const week = viewsOn(traffic.days, 7).reduce((sum, day) => sum + day.value, 0);
  const latest = mail.inquiries.slice(0, 4);

  const stats = [
    { label: "Odsłony dziś", value: String(today), hint: "Wejścia na stronę", icon: Eye },
    { label: "Ostatnie 7 dni", value: String(week), hint: `${traffic.total} łącznie`, icon: MousePointerClick },
    { label: "Realizacje", value: String(items.length), hint: "Karty na stronie", icon: Images },
    { label: "Nowe zapytania", value: String(fresh), hint: "Jeszcze bez odpowiedzi", icon: Mail },
  ];

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs font-bold tracking-[0.16em] text-[#2563eb] uppercase">Pulpit</p>
        <h1 className="mt-2 text-3xl">WoWash</h1>
        <p className="mt-2 max-w-2xl text-sm text-[#3d4f66]">
          Realizacje, poczta do klientów i odsłony strony. Zapis trzyma się na tym komputerze, w plikach obok projektu.
        </p>
      </div>

      <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {stats.map((stat) => {
          const Icon = stat.icon;
          return (
            <li key={stat.label} className="rounded-2xl border border-[#d7e2ee] bg-white p-4">
              <div className="flex items-center justify-between gap-3">
                <p className="text-sm font-semibold text-[#3d4f66]">{stat.label}</p>
                <Icon className="h-4 w-4 text-[#2563eb]" aria-hidden />
              </div>
              <p className="mt-3 text-3xl font-extrabold tracking-tight">{stat.value}</p>
              <p className="mt-1 text-xs text-[#3d4f66]">{stat.hint}</p>
            </li>
          );
        })}
      </ul>

      <div className="grid gap-4 lg:grid-cols-2">
        <section className="rounded-2xl border border-[#d7e2ee] bg-white p-5">
          <div className="flex items-center justify-between gap-3">
            <h2 className="text-xl">Ostatnie zapytania</h2>
            <Link href="/admin/poczta" className="text-sm font-semibold text-[#1e3a8a]">
              Poczta
            </Link>
          </div>
          {latest.length === 0 ? (
            <p className="mt-4 text-sm text-[#3d4f66]">Jeszcze nikt nie wysłał formularza z tej strony.</p>
          ) : (
            <ul className="mt-4 divide-y divide-[#e6eef6]">
              {latest.map((item) => (
                <li key={item.id} className="py-3">
                  <Link href={`/admin/poczta?zapytanie=${item.id}`} className="font-semibold hover:underline">
                    {item.name}
                  </Link>
                  <p className="text-sm text-[#3d4f66]">
                    {serviceTitle(item.service)} · {item.city} · {plDate(item.createdAt)}
                  </p>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="rounded-2xl border border-[#d7e2ee] bg-white p-5">
          <div className="flex items-center justify-between gap-3">
            <h2 className="text-xl">Realizacje</h2>
            <Link href="/admin/realizacje/nowa" className="text-sm font-semibold text-[#1e3a8a]">
              Dodaj
            </Link>
          </div>
          <ul className="mt-4 divide-y divide-[#e6eef6]">
            {items.map((item) => (
              <li key={item.id} className="flex items-center justify-between gap-3 py-3">
                <div className="min-w-0">
                  <p className="truncate font-semibold">{item.title}</p>
                  <p className="text-sm text-[#3d4f66]">{item.place || "Bez miejscowości"}</p>
                </div>
                <Link href={`/admin/realizacje/${item.id}`} className="shrink-0 text-sm font-semibold text-[#1e3a8a]">
                  Edytuj
                </Link>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </div>
  );
}
