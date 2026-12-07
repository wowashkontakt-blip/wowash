import { realizationJobs } from "@/lib/gallery-jobs";
import { WorkGallery } from "@/components/home/work-gallery";
import type { Realization } from "@/lib/realizations";

export function Realizations({ items }: { items: readonly Realization[] }) {
  const jobs = realizationJobs(items);

  return (
    <section id="realizacje" className="section-mist">
      <div className="brand-line h-0.5" aria-hidden />
      <div className="mx-auto w-full max-w-6xl px-4 py-10 lg:px-6 lg:py-14">
        <p className="eyebrow">Realizacje</p>
        <h2 className="mt-2 max-w-3xl text-[1.7rem] leading-tight lg:text-[2rem]">
          Zobacz efekty naszych prac – przed i po
        </h2>
        {jobs.length === 0 ? (
          <p className="mt-6 text-muted">Realizacje pojawią się tutaj, gdy dodasz je w panelu.</p>
        ) : (
          <WorkGallery jobs={jobs} />
        )}
      </div>
    </section>
  );
}
