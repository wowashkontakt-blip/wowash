import { readTraffic, viewsOn } from "@/lib/traffic-store";

const pathLabel: Record<string, string> = {
  "/": "Strona główna",
};

export default async function TrafficPage() {
  const loaded = await readTraffic();
  if (!loaded.ok) {
    return (
      <div className="space-y-4">
        <h1 className="text-3xl">Ruch</h1>
        <p role="alert" className="rounded-2xl border border-red-200 bg-white px-4 py-3 text-sm text-red-800">
          Baza nie odpowiedziała. Nie pokazuję zera, bo odsłony mogą tam być.
        </p>
      </div>
    );
  }
  const traffic = loaded.data;
  const days = viewsOn(traffic.days, 14);
  const peak = Math.max(1, ...days.map((day) => day.value));
  const today = days.at(-1)?.value ?? 0;
  const week = days.slice(-7).reduce((sum, day) => sum + day.value, 0);
  const paths = Object.entries(traffic.paths).sort((a, b) => b[1] - a[1]);

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs font-bold tracking-[0.16em] text-[#2563eb] uppercase">Strona</p>
        <h1 className="mt-2 text-3xl">Ruch</h1>
        <p className="mt-2 max-w-2xl text-sm text-[#3d4f66]">
          Odsłony liczymy na serwerze, bez nazwisk i bez piksela reklamowego. Jedno otwarcie karty to jedna odsłona.
          Wejścia z panelu się nie liczą.
        </p>
      </div>

      <ul className="grid gap-3 sm:grid-cols-3">
        {[
          ["Dziś", String(today)],
          ["Ostatnie 7 dni", String(week)],
          ["Łącznie", String(traffic.total)],
        ].map(([label, value]) => (
          <li key={label} className="rounded-2xl border border-[#d7e2ee] bg-white p-4">
            <p className="text-sm font-semibold text-[#3d4f66]">{label}</p>
            <p className="mt-2 text-3xl font-extrabold tracking-tight">{value}</p>
          </li>
        ))}
      </ul>

      <section className="rounded-2xl border border-[#d7e2ee] bg-white p-5">
        <h2 className="text-xl">Ostatnie 14 dni</h2>
        <div className="mt-5 flex h-40 items-end gap-1.5">
          {days.map((day) => (
            <div key={day.key} className="flex min-w-0 flex-1 flex-col items-center gap-2">
              <div className="flex h-28 w-full items-end">
                <div
                  className="w-full rounded-t-md bg-gradient-to-t from-[#4C1D95] to-[#38bdf8]"
                  style={{ height: `${Math.max(4, Math.round((day.value / peak) * 100))}%` }}
                  title={`${day.label}: ${day.value}`}
                />
              </div>
              <span className="text-[10px] text-[#3d4f66]">{day.label}</span>
            </div>
          ))}
        </div>
      </section>

      <section className="overflow-hidden rounded-2xl border border-[#d7e2ee] bg-white">
        <h2 className="border-b border-[#e6eef6] px-5 py-4 text-xl">Gdzie wchodzą</h2>
        {paths.length === 0 ? (
          <p className="px-5 py-6 text-sm text-[#3d4f66]">Licznik ruszy po pierwszym wejściu na stronę.</p>
        ) : (
          <ul className="divide-y divide-[#e6eef6]">
            {paths.map(([path, count]) => (
              <li key={path} className="flex items-center justify-between gap-3 px-5 py-3 text-sm">
                <span className="font-semibold">{pathLabel[path] ?? path}</span>
                <span className="text-[#3d4f66]">{count}</span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
