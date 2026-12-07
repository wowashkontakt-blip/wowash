import { AreaMap } from "@/components/home/area-map";
import { ringsFor } from "@/lib/area-boundaries";
import type { MapTown } from "@/lib/content-types";
import { readContent } from "@/lib/site-content";

function townFrom(name: string, lat = 0, lng = 0, rings = ringsFor(name)): MapTown | null {
  const ring = rings[0];
  if (!ring) return null;
  let sumLat = lat;
  let sumLng = lng;
  if (!lat || !lng) {
    sumLat = 0;
    sumLng = 0;
    const count = Math.max(ring.length - 1, 1);
    for (let index = 0; index < count; index += 1) {
      sumLat += ring[index][0];
      sumLng += ring[index][1];
    }
    return { name: name.replace(" k. Konina", ""), lat: sumLat / count, lng: sumLng / count, rings };
  }
  return { name: name.replace(" k. Konina", ""), lat, lng, rings };
}

function areaTowns(saved: readonly MapTown[]): MapTown[] {
  const towns: MapTown[] = [];
  for (const place of saved) {
    const rings = place.rings?.length ? place.rings : ringsFor(place.name);
    const town = townFrom(place.name, place.lat, place.lng, rings);
    if (town) towns.push(town);
  }
  return towns;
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
        <AreaMap towns={areaTowns(content.towns)} />
      </div>
    </section>
  );
}
