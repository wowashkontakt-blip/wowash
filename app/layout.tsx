import type { Metadata, Viewport } from "next";
import { Outfit, Plus_Jakarta_Sans } from "next/font/google";

import { faqJsonLd, jsonLd, localBusinessJsonLd, getSiteUrl } from "@/lib/seo";
import { withTownList } from "@/lib/faq";
import { readContent } from "@/lib/site-content";
import { site } from "@/lib/site";

import "./globals.css";

const plusJakarta = Plus_Jakarta_Sans({
  subsets: ["latin", "latin-ext"],
  weight: ["400", "500", "600", "700", "800"],
  variable: "--font-plus-jakarta",
  display: "swap",
});

const outfit = Outfit({
  subsets: ["latin", "latin-ext"],
  weight: ["500", "600", "700", "800"],
  variable: "--font-outfit",
  display: "swap",
});

export async function generateMetadata(): Promise<Metadata> {
  const content = await readContent();
  const title = `WoWash — ${content.tagline}`.replace(/\s+/g, " ").trim();
  const description = content.about.replace(/\s+/g, " ").trim().slice(0, 180);
  return {
  metadataBase: new URL(getSiteUrl()),
  title: {
    default: title,
    template: `%s | ${site.name}`,
  },
  description,
  applicationName: site.publicName,
  appleWebApp: { capable: true, title: "WoWash", statusBarStyle: "default" },
  alternates: { canonical: "/" },
  openGraph: {
    type: "website",
    locale: "pl_PL",
    siteName: site.name,
    title,
    description,
    images: [{ url: "/logo-mark.png", width: 498, height: 386, alt: "WoWash" }],
  },
  twitter: {
    card: "summary",
    title,
    description,
    images: ["/logo-mark.png"],
  },
  robots: {
    index: true,
    follow: true,
    googleBot: { index: true, follow: true, "max-image-preview": "large", "max-snippet": -1 },
  },
  icons: {
    icon: [
      { url: "/icon-192.png", sizes: "192x192", type: "image/png" },
      { url: "/icon-512.png", sizes: "512x512", type: "image/png" },
    ],
    apple: [{ url: "/icon-192.png", sizes: "192x192" }],
  },
  formatDetection: { telephone: false, email: false, address: false },
  };
}

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#f3f7fb",
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const content = await readContent();
  const business = localBusinessJsonLd({
    about: content.about,
    area: content.area,
    towns: content.towns.map((town) => ({ name: town.name })),
    services: content.services,
  });
  return (
    <html lang="pl" className={`${plusJakarta.variable} ${outfit.variable}`}>
      <body className={`${plusJakarta.className} min-h-full antialiased`}>
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: jsonLd(business) }}
        />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: jsonLd(
              faqJsonLd(
                content.faq.map((item) => ({
                  ...item,
                  answer: withTownList(
                    item.answer,
                    item.id,
                    content.towns.map((town) => town.name),
                  ),
                })),
              ),
            ),
          }}
        />
        {children}
      </body>
    </html>
  );
}
