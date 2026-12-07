export type Compare = "side" | "stack" | "quad" | "flip";

export type Corner = "tl" | "tr" | "bl" | "br";

export function cornersFor(compare?: Compare): { przed: Corner; po: Corner } {
  if (compare === "stack") return { przed: "tl", po: "bl" };
  if (compare === "quad") return { przed: "tl", po: "br" };
  if (compare === "flip") return { przed: "br", po: "bl" };
  return { przed: "bl", po: "br" };
}

const cornerOrder: Corner[] = ["bl", "br", "tl", "tr"];

export function separateCorners(przed: Corner, po: Corner): { przed: Corner; po: Corner } {
  if (przed !== po) return { przed, po };
  const next = cornerOrder.find((corner) => corner !== przed) ?? "br";
  return { przed, po: next };
}

export const cornerClass: Record<Corner, string> = {
  tl: "top-3 left-3",
  tr: "top-3 right-3",
  bl: "bottom-3 left-3",
  br: "bottom-3 right-3",
};

export type Mark = "przed" | "po" | "trwa";

export type WorkPhoto = {
  src: string;
  alt: string;
  /** One frame that already contains both states. */
  compare?: Compare;
  /** A single state, when the before and after are separate files. */
  mark?: Mark;
  przedCorner?: Corner;
  poCorner?: Corner;
};

export type WorkJob = {
  id: string;
  title: string;
  place?: string;
  description?: string;
  photos: readonly WorkPhoto[];
};

function photo(file: string, alt: string, extra?: Compare | Mark): WorkPhoto {
  const src = `/realizacje/galeria/${file}.jpg`;
  if (extra === "przed" || extra === "po" || extra === "trwa") return { src, alt, mark: extra };
  return { src, alt, compare: extra };
}

/** One job can hold a before/after frame and extra shots of the same work. */
export const clientJobs: readonly WorkJob[] = [
  {
    id: "chodnik-cegla",
    title: "Mycie chodnika przy ścianie",
    photos: [
      photo("16", "Pas kostki przy ścianie: po lewej już umyty, po prawej jeszcze brudny.", "flip"),
      photo("17", "Zbliżenie tej kostki przed myciem.", "przed"),
      photo("18", "Chodnik z kostki wzdłuż ściany z cegły po myciu.", "po"),
    ],
  },
  {
    id: "chodnik-luk",
    title: "Mycie chodnika z kostki",
    photos: [
      photo("14", "Zbliżenie tej kostki przed myciem, z mchem w fugach.", "przed"),
      photo("15", "Zbliżenie tej samej kostki po myciu.", "po"),
    ],
  },
  {
    id: "elewacja-krem",
    title: "Mycie i malowanie elewacji",
    photos: [
      photo("12", "Zestawienie tej elewacji: przed, w trakcie i po.", "quad"),
      photo("10", "Ściana szczytowa przed pracą, z zaciekami.", "przed"),
      photo("11", "Zbliżenie zacieków na tej elewacji.", "przed"),
      photo("22", "Elewacja po myciu i malowaniu.", "po"),
      photo("23", "Elewacja po malowaniu, widok od podjazdu.", "po"),
    ],
  },
  {
    id: "szczyt",
    title: "Mycie ściany szczytowej",
    photos: [
      photo("09", "Ściana szczytowa: po lewej przed myciem, po prawej po.", "side"),
      photo("08", "Drugi kadr tej ściany szczytowej, przed i po.", "side"),
    ],
  },
  {
    id: "plac",
    title: "Mycie okrągłego placu",
    photos: [photo("03", "Okrągły plac z kostki: u góry przed myciem, u dołu po.", "stack")],
  },
  {
    id: "podjazd",
    title: "Mycie podjazdu",
    photos: [photo("02", "Podjazd z kostki: po lewej przed myciem, po prawej po.", "side")],
  },
  {
    id: "plyty",
    title: "Mycie płyt kostki",
    photos: [photo("01", "Płyty kostki: po lewej jeszcze brudne, po prawej już umyte.", "side")],
  },
  {
    id: "naroznik",
    title: "Mycie narożnika elewacji",
    photos: [photo("04", "Narożnik elewacji: u góry przed myciem, u dołu po.", "stack")],
  },
  {
    id: "zadaszenie",
    title: "Mycie ściany pod zadaszeniem",
    photos: [photo("05", "Ściana pod zadaszeniem: u góry przed myciem, u dołu po.", "stack")],
  },
  {
    id: "dom-zielony",
    title: "Malowanie elewacji",
    photos: [photo("06", "Dom: u góry przed malowaniem, u dołu po.", "stack")],
  },
  {
    id: "balkon",
    title: "Mycie elewacji z balkonem",
    photos: [photo("07", "Elewacja z balkonem: u góry przed myciem, u dołu po.", "stack")],
  },
];

export function framesOf(job: WorkJob): WorkPhoto[] {
  return [
    ...job.photos.filter((item) => item.compare),
    ...job.photos.filter((item) => item.mark === "przed"),
    ...job.photos.filter((item) => item.mark === "po"),
    ...job.photos.filter((item) => item.mark === "trwa"),
  ];
}
