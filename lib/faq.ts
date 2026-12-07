export function withTownList(answer: string, id: string, towns: readonly string[]) {
  if (id !== "dojazd" || towns.length === 0 || answer.includes("Miejscowości:")) return answer;
  return `${answer} Miejscowości: ${towns.join(", ")}.`;
}

export const faq = [
  {
    id: "czas",
    question: "Ile trwa realizacja?",
    answer:
      "Zależy od powierzchni i zakresu. Po zdjęciach mówimy, ile pracy wchodzi i kiedy możemy przyjechać.",
  },
  {
    id: "wycena",
    question: "Jak wygląda wycena i zdjęcia?",
    answer:
      "Wycena jest bezpłatna. Najwygodniej wysłać zdjęcia powierzchni — potem doprecyzujemy zakres rozmową albo wiadomością.",
  },
  {
    id: "pogoda",
    question: "Co, gdy przeszkadza pogoda?",
    answer:
      "Pracę planujemy pod warunki. Gdy pogoda się psuje, termin przekładamy.",
  },
  {
    id: "impregnacja",
    question: "Czy robicie impregnację?",
    answer:
      "Zapytaj przy wycenie — potwierdzimy, czy przy tej powierzchni impregnacja wchodzi w zakres.",
  },
  {
    id: "dojazd",
    question: "Gdzie dojeżdżacie?",
    answer:
      "Dojazd z Konina (62-500). Usługi świadczymy w obrębie 50 km oraz przy większych zleceniach na terenie całej Wielkopolski.",
  },
] as const;
