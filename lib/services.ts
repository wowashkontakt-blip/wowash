export const serviceIds = [
  "kostka",
  "elewacja",
  "taras",
  "ogrodzenie",
  "malowanie",
] as const;

export type ServiceId = (typeof serviceIds)[number];

export type Service = {
  id: ServiceId;
  title: string;
  summary: string;
  /** Future price label. Leave unset — the UI must not render it. */
  priceLabel?: string;
};

export const services: readonly Service[] = [
  {
    id: "kostka",
    title: "Mycie kostki brukowej",
    summary:
      "Czyszczenie kostki brukowej, podjazdów, chodników, placów i parkingów. Skutecznie usuwamy brud, mech, osady, zazielenienia oraz plamy olejowe.",
  },
  {
    id: "elewacja",
    title: "Mycie elewacji",
    summary:
      "Profesjonalne mycie elewacji tynkowanych, drewnianych i ceglanych. Czyścimy metodą niskociśnieniową, stosując skuteczną chemię odpowiednio dobraną do rodzaju powierzchni i stopnia zabrudzenia. Usuwamy kurz, osady atmosferyczne, glony, mchy i naloty biologiczne, przywracając elewacji estetyczny wygląd.",
  },
  {
    id: "taras",
    title: "Mycie tarasów",
    summary:
      "Mycie tarasów z płyt betonowych, drewna lub deski kompozytowej. Dobieramy odpowiednią metodę czyszczenia bez ryzyka uszkodzenia powierzchni.",
  },
  {
    id: "ogrodzenie",
    title: "Mycie ogrodzeń",
    summary:
      "Mycie ogrodzeń betonowych, drewnianych, metalowych, ceglanych oraz tynkowanych. Usuwamy mech, glony, zielone naloty i osady bezpiecznie dla czyszczonej powierzchni.",
  },
  {
    id: "malowanie",
    title: "Malowanie elewacji",
    summary:
      "Przygotowujemy, gruntujemy i malujemy powierzchnie, przywracając im estetyczny wygląd i trwałą ochronę przed warunkami atmosferycznymi.",
  },
];

export function serviceTitle(id: ServiceId): string {
  return services.find((service) => service.id === id)?.title ?? id;
}

export function isServiceId(value: string): value is ServiceId {
  return serviceIds.some((id) => id === value);
}
