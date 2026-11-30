import type { Metadata } from "next";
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
import { pageMetadata, siteDescription, siteTitle } from "@/lib/seo";
import type { SectionId } from "@/lib/content-types";
import { readRealizations } from "@/lib/realizations-store";
import { isServiceId } from "@/lib/services";
import { readContent } from "@/lib/site-content";

export const dynamic = "force-dynamic";

export const metadata: Metadata = pageMetadata({
  title: siteTitle,
  description: siteDescription,
  path: "/",
  absoluteTitle: true,
});

export default async function HomePage({
  searchParams,
}: {
  searchParams: Promise<{ usluga?: string }>;
}) {
  const params = await searchParams;
  const initialService = params.usluga && isServiceId(params.usluga) ? params.usluga : "";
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
    contact: <ContactSection initialService={initialService} />,
  };

  return (
    <>
      {content.sectionOrder.map((id) => (
        <Fragment key={id}>{blocks[id]}</Fragment>
      ))}
    </>
  );
}
