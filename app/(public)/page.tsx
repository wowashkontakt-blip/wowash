import { Fragment, type ReactNode } from "react";

import { ContactSection } from "@/components/home/contact";
import { Area } from "@/components/home/area";
import { Faq } from "@/components/home/faq";
import { Hero } from "@/components/home/hero";
import { Realizations } from "@/components/home/realizations";
import { Reviews } from "@/components/home/reviews";
import { Services } from "@/components/home/services";
import { Steps } from "@/components/home/steps";
import { Why } from "@/components/home/why";
import type { SectionId } from "@/lib/content-types";
import { readRealizations } from "@/lib/realizations-store";
import { readContent } from "@/lib/site-content";

export const revalidate = 3600;

export default async function HomePage() {
  const [content, items] = await Promise.all([readContent(), readRealizations()]);
  const blocks: Record<SectionId, ReactNode> = {
    hero: <Hero />,
    why: <Why />,
    services: <Services />,
    realizations: <Realizations items={items} />,
    reviews: <Reviews />,
    steps: <Steps />,
    area: <Area />,
    faq: <Faq />,
    contact: <ContactSection />,
  };

  const hidden = new Set(content.hiddenSections);
  return (
    <>
      {content.sectionOrder.map((id) => {
        if (hidden.has(id)) return null;
        return <Fragment key={id}>{blocks[id]}</Fragment>;
      })}
    </>
  );
}
