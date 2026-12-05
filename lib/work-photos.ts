export type Compare = "side" | "stack" | "quad" | "flip";

export type WorkPhoto = {
  src: string;
  alt: string;
  compare?: Compare;
};

const compareByFile: Record<string, Compare> = {
  "01": "side",
  "02": "side",
  "03": "stack",
  "04": "stack",
  "06": "stack",
  "07": "stack",
  "08": "side",
  "09": "side",
  "12": "quad",
  "16": "flip",
};

export const clientWorks: readonly WorkPhoto[] = Array.from({ length: 23 }, (_, index) => {
  const file = String(index + 1).padStart(2, "0");
  return {
    src: `/realizacje/galeria/${file}.jpg`,
    alt: "Zdjęcie realizacji WoWash",
    compare: compareByFile[file],
  };
});
