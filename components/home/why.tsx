import { readContent } from "@/lib/site-content";

export async function Why() {
  const content = await readContent();
  return (
    <section id="dlaczego" className="bg-white">
      <div className="brand-line h-0.5" aria-hidden />
      <div className="mx-auto w-full max-w-6xl px-4 py-10 lg:px-6 lg:py-14">
        <div className="max-w-3xl">
          <p className="eyebrow">WoWash</p>
          <h2 className="mt-2 text-[1.7rem] leading-tight lg:text-[2rem]">{content.whyTitle}</h2>
          <p className="mt-4 text-base leading-7 text-muted">{content.whyText}</p>
        </div>
        <ul className="mt-8 grid gap-4 md:grid-cols-3">
          {content.whyPoints.map((point, index) => (
            <li
              key={point.title}
              className="rounded-[1.25rem] border border-line bg-[#f7fbfe] px-5 py-5"
            >
              <p className="text-xs font-bold tracking-[0.16em] text-[#2563eb]">0{index + 1}</p>
              <h3 className="mt-2 text-lg font-bold leading-snug text-[#071428]">{point.title}</h3>
              <p className="mt-2 text-sm leading-6 text-muted">{point.text}</p>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
