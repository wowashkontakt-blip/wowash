import { AreaMap } from "@/components/home/area-map";
import { readContent } from "@/lib/site-content";

export async function Area() {
  const content = await readContent();

  return (
    <section id="obszar" className="bg-white">
      <div className="brand-line h-0.5" aria-hidden />
      <div className="mx-auto grid w-full max-w-6xl gap-8 px-4 py-12 lg:grid-cols-[minmax(0,0.78fr)_minmax(0,1.22fr)] lg:items-start lg:px-6 lg:py-16">
        <div className="min-w-0 lg:col-start-1 lg:row-start-1">
          <p className="eyebrow">Obszar</p>
          <h2 className="mt-2 text-[1.7rem] font-extrabold leading-tight tracking-tight lg:text-[2rem]">
            Konin i Wielkopolska
          </h2>
          <p className="mt-4 text-base leading-7 text-muted">{content.area}</p>
          <p className="mt-2 text-sm text-muted">Ulicy nie publikujemy. Dojazd ustalamy przy wycenie.</p>
        </div>
        <AreaMap towns={content.towns} />
      </div>
    </section>
  );
}
