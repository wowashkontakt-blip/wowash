import { AreaMap } from "@/components/home/area-map";
import { readContent } from "@/lib/site-content";

export async function Area() {
  const content = await readContent();
  const names = content.towns.map((town) => town.name).join(" · ");

  return (
    <section id="obszar" className="bg-white">
      <div className="brand-line h-0.5" aria-hidden />
      <div className="mx-auto grid w-full max-w-6xl gap-8 px-4 py-10 lg:grid-cols-[0.9fr_1.1fr] lg:items-center lg:px-6 lg:py-12">
        <div className="min-w-0">
          <p className="eyebrow">Obszar</p>
          <h2 className="mt-2 text-[1.7rem] font-extrabold leading-tight tracking-tight lg:text-[2rem]">
            Konin i Wielkopolska
          </h2>
          <p className="mt-4 text-base leading-7 text-muted">{content.area}</p>
          <p className="mt-2 text-sm text-muted">Ulicy nie publikujemy. Dojazd ustalamy przy wycenie.</p>
          <p className="mt-5 text-sm leading-7 text-[#0f172a]">{names}</p>
        </div>
        <div className="min-w-0">
          <div className="overflow-hidden rounded-[1.35rem] border border-line bg-[#eef3f8] shadow-[0_18px_40px_-28px_rgba(15,23,42,0.35)]">
            <AreaMap towns={content.towns} />
          </div>
          <p className="mt-3 text-sm text-muted">Mapa obejmuje miejscowości z listy.</p>
        </div>
      </div>
    </section>
  );
}
