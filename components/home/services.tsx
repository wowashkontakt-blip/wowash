import { ServiceIcon } from "@/components/home/service-icon";
import { readContent } from "@/lib/site-content";
import { cn } from "@/lib/utils";

export async function Services() {
  const content = await readContent();
  return (
    <section id="oferta" className="bg-[#e8eef5]">
      <div className="brand-line h-0.5" aria-hidden />
      <div className="mx-auto w-full max-w-6xl px-4 py-10 lg:px-6 lg:py-14">
        <div className="max-w-2xl">
          <p className="eyebrow">Oferta</p>
          <h2 className="mt-2 text-[1.7rem] leading-tight lg:text-[2rem]">Usługi mycia i malowania</h2>
        </div>

        <ul className="mt-8 grid gap-4 md:grid-cols-2 xl:grid-cols-6">
          {content.services.map((service, index) => (
            <li
              key={service.id}
              className={cn(
                "flex h-full flex-col rounded-[1.25rem] border border-white bg-white p-5 shadow-[0_18px_40px_-30px_rgba(7,20,40,0.45)]",
                index === 3 && "xl:col-start-2",
                index === 4 && "xl:col-start-4",
                "xl:col-span-2",
              )}
            >
              <ServiceIcon id={service.id} />
              <h3 className="mt-4 text-lg font-bold leading-snug text-[#071428]">{service.title}</h3>
              <p className="mt-2 text-sm leading-6 text-muted">{service.summary}</p>
              <a
                href={`/?usluga=${service.id}#formularz`}
                className="mt-auto inline-flex min-h-11 items-center pt-4 text-sm font-semibold text-[#1e3a8a] underline-offset-4 hover:underline"
              >
                Poproś o wycenę
              </a>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
