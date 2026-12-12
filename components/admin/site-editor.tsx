"use client";

import { useEffect, useRef, useState, useTransition } from "react";

import { AdminSaveBar } from "@/components/admin/admin-save-bar";
import { ContentForm, type ContentFormHandle } from "@/components/admin/content-form";
import { HeroForm, type HeroFormHandle } from "@/components/admin/hero-form";
import { ReviewsForm, type ReviewsFormHandle } from "@/components/admin/reviews-form";
import { AreaMap } from "@/components/home/area-map";
import type { SiteContent } from "@/lib/content-types";
import type { HeroSlide } from "@/lib/hero-store";
import type { StoredReview } from "@/lib/reviews-store";

type Section = "teksty" | "naglowek" | "opinie";

const labels: Record<Section, string> = {
  teksty: "Zapisz teksty",
  naglowek: "Zapisz nagłówek",
  opinie: "Zapisz opinie",
};

export function SiteEditor({
  content,
  slides,
  reviews,
}: {
  content: SiteContent;
  slides: HeroSlide[];
  reviews: StoredReview[];
}) {
  const contentRef = useRef<ContentFormHandle>(null);
  const heroRef = useRef<HeroFormHandle>(null);
  const reviewsRef = useRef<ReviewsFormHandle>(null);
  const [active, setActive] = useState<Section>("teksty");
  const [pending, start] = useTransition();
  const [status, setStatus] = useState("");
  const [message, setMessage] = useState("");
  const [ok, setOk] = useState(false);

  useEffect(() => {
    const nodes: Array<[Section, HTMLElement | null]> = [
      ["teksty", document.getElementById("teksty")],
      ["naglowek", document.getElementById("naglowek")],
      ["opinie", document.getElementById("opinie-admin")],
    ];
    const visible = new Map<Section, number>();
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          const id = entry.target.id;
          const key: Section | null =
            id === "teksty" ? "teksty" : id === "naglowek" ? "naglowek" : id === "opinie-admin" ? "opinie" : null;
          if (!key) continue;
          visible.set(key, entry.isIntersecting ? entry.intersectionRatio : 0);
        }
        let best: Section = "teksty";
        let score = -1;
        for (const [key, ratio] of visible) {
          if (ratio > score) {
            best = key;
            score = ratio;
          }
        }
        if (score > 0) setActive(best);
      },
      { rootMargin: "-20% 0px -45% 0px", threshold: [0, 0.15, 0.35, 0.6] },
    );
    for (const [, node] of nodes) {
      if (node) observer.observe(node);
    }
    return () => observer.disconnect();
  }, []);

  function save() {
    setMessage("");
    start(async () => {
      try {
        if (active === "teksty") {
          setStatus("Zapisuję teksty…");
          const result = await contentRef.current!.save();
          setOk(result.ok);
          setMessage(result.message);
          return;
        }
        if (active === "naglowek") {
          setStatus("Zapisuję nagłówek…");
          const result = await heroRef.current!.save();
          setOk(result.ok);
          setMessage(result.message);
          return;
        }
        setStatus("Zapisuję opinie…");
        const result = await reviewsRef.current!.save();
        setOk(result.ok);
        setMessage(result.message);
      } catch {
        setOk(false);
        setMessage("Zapis się zawiesił. Spróbuj ponownie.");
      } finally {
        setStatus("");
      }
    });
  }

  return (
    <div className="space-y-8 pb-28">
      <div id="teksty" className="scroll-mt-20">
        <ContentForm ref={contentRef} initial={content} docked />
      </div>
      <section id="mapa" className="scroll-mt-20 overflow-hidden rounded-2xl border border-[#d7e2ee] bg-white">
        <div className="px-5 pt-5">
          <h2 className="text-lg font-bold">Granice zapisanych miejscowości</h2>
          <p className="mt-1 text-sm text-[#3d4f66]">{content.towns.map((town) => town.name).join(" · ")}</p>
        </div>
        <div className="mt-4">
          <AreaMap
            key={content.towns.map((town) => town.name).join("|")}
            towns={content.towns.filter((town) => town.rings?.some((ring) => ring.length >= 4))}
          />
        </div>
      </section>
      <div id="naglowek" className="scroll-mt-20">
        <HeroForm ref={heroRef} slides={slides} docked />
      </div>
      <div id="opinie-admin" className="scroll-mt-20">
        <ReviewsForm ref={reviewsRef} reviews={reviews} docked />
      </div>
      <AdminSaveBar
        label={labels[active]}
        pending={pending}
        status={status}
        message={message}
        ok={ok}
        onSave={save}
        hint="Pasek zostaje na dole. Zapisuje sekcję, którą właśnie przeglądasz."
      />
    </div>
  );
}
