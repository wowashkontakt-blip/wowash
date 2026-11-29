import { BrickWall, Building2, Columns3, Fence, PaintRoller, type LucideIcon } from "lucide-react";

import type { ServiceId } from "@/lib/services";

const icons: Record<ServiceId, LucideIcon> = {
  kostka: BrickWall,
  elewacja: Building2,
  taras: Columns3,
  ogrodzenie: Fence,
  malowanie: PaintRoller,
};

export function ServiceIcon({ id }: { id: ServiceId }) {
  const Icon = icons[id];

  return (
    <span className="inline-flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-[#4C1D95] via-[#2563EB] to-[#0EA5E9] text-white shadow-[0_14px_28px_-16px_rgba(37,99,235,0.95)]">
      <Icon className="h-7 w-7" strokeWidth={1.75} aria-hidden />
    </span>
  );
}
