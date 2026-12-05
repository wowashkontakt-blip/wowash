import { AreaMap } from "@/components/home/area-map";
import { ringsFor } from "@/lib/area-boundaries";
import type { MapTown } from "@/lib/content-types";
import { readContent } from "@/lib/site-content";
import { servedPlaces } from "@/lib/site";

function areaTowns(): MapTown[] {
  return servedPlaces.flatMap((place) => {
    const rings = ringsFor(place);
    const ring = rings[0];
    if (!ring) return [];
    let lat = 0;
    let lng = 0;
    const count = Math.max(ring.length - 1, 1);
    for (let index = 0; index < count; index += 1) {
      lat += ring[index][0];
      lng += ring[index][1];
    }
    return [
      {
        name: place.replace(" k. Konina", ""),
        lat: lat / count,
        lng: lng / count,
        rings,
      },
    ];
  });
}

export async function Area() {
  const content = await readContent();

  return (
    <section id="obszar" className="bg-white">
      <div className="brand-line h-0.5" aria-hidden />
      <div className="mx-auto w-full max-w-6xl px-4 py-12 lg:px-6 lg:py-16">
        <div className="max-w-2xl">
          <p className="eyebrow">Obszar</p>
          <h2 className="mt-2 text-[1.7rem] font-extrabold leading-tight tracking-tight lg:text-[2rem]">
            Konin i Wielkopolska
          </h2>
          <p className="mt-4 text-base leading-7 text-muted">{content.area}</p>
        </div>
        <AreaMap towns={areaTowns()} />
      </div>
    </section>
  );
}
