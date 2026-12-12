import type { ReactNode } from "react";

import { TrafficBeacon } from "@/components/analytics/traffic-beacon";
import { ContactStrip } from "@/components/layout/contact-strip";
import { MobileBar } from "@/components/layout/mobile-bar";
import { SiteFooter } from "@/components/layout/site-footer";
import { SiteHeader } from "@/components/layout/site-header";
import { UnregisterPublicPwa } from "@/components/pwa/unregister-public";
import { navFromOrder } from "@/lib/content-types";
import { readContent } from "@/lib/site-content";

export const maxDuration = 30;

export default async function PublicLayout({ children }: { children: ReactNode }) {
  const content = await readContent();
  const links = navFromOrder(content.sectionOrder, content.hiddenSections);
  return (
    <>
      <a href="#tresc" className="skip-link">
        Przejdź do treści
      </a>
      <div className="flex min-h-screen flex-col">
        <ContactStrip />
        <SiteHeader links={links} />
        <main id="tresc" className="flex-1">
          {children}
        </main>
        <SiteFooter />
      </div>
      <MobileBar />
      <TrafficBeacon />
      <UnregisterPublicPwa />
    </>
  );
}
