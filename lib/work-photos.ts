export type WorkPhoto = { src: string; alt: string };

export const clientWorks: readonly WorkPhoto[] = Array.from({ length: 23 }, (_, index) => ({
  src: `/realizacje/galeria/${String(index + 1).padStart(2, "0")}.jpg`,
  alt: "Zdjęcie realizacji WoWash",
}));
