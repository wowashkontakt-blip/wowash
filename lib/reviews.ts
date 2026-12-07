import { site } from "@/lib/site";

export const googleReviewsHref = site.mapsLink;

export function isGoogleReview(id: string) {
  return googleReviews.some((item) => item.id === id);
}

export function opinionCountLabel(count: number) {
  if (count === 1) return "1 opinia";
  const last = count % 10;
  const hundred = count % 100;
  if (last >= 2 && last <= 4 && (hundred < 12 || hundred > 14)) return `${count} opinie`;
  return `${count} opinii`;
}

export const reviewsSummary = {
  ratingValue: "5,0",
  ratingNumeric: 5,
  count: 5,
  source: "Google",
  href: googleReviewsHref,
} as const;

export const googleReviews = [
  {
    id: "grzegorz",
    author: "Grzegorz Trzmiel",
    rating: 5,
    text: "Od początku wszystko się zgadza. Skrupulatne oględziny domu i wycena zlecenia czyszczenia i malowania elewacji. Terminowość, dokładność, precyzja i sumienność to niewątpliwie cechy tej Firmy. Bez problemu ogarnięto też inne problemy nie związane ze zleceniem, które wyszły w trakcie. Polecam Firmę Pana Bartka, który przy okazji jest bardzo kulturalnym, słownym i sympatycznym człowiekiem.",
  },
  {
    id: "szymon",
    author: "Szymon",
    rating: 5,
    text: "Polecam serdecznie te usługi. Pan Bartosz podjął się trudnego zlecenia na ok 130m2 kostki wraz z podjazdem i muszę przyznać że nie spodziewałem się takiej różnicy. Wcześniej nie zdawałem sobie sprawy że kostka może być aż tak brudna.",
  },
  {
    id: "agnieszka",
    author: "Agnieszka Woźniak",
    rating: 5,
    text: "Polecam! Jestem bardzo zadowolona z odświeżenia mojej ponad 20 letniej kostki brukowej, z którą chciałam się już pożegnać i wymienić ją na nową, po odświeżeniu wygląda jak nowa.",
  },
  {
    id: "arleta",
    author: "Arleta Olejnik",
    rating: 5,
    text: "Pełen profesjonalizm i świetne podejście do klienta. Usługa została wykonana terminowo i z dbałością o każdy detal. Z czystym sumieniem polecam!",
  },
  {
    id: "jakub",
    author: "Jakub Wiśniewski",
    rating: 5,
    text: "Jestem bardzo zadowolony z usługi mycia kostki brukowej na moim podwórku. Praca została wykonana dokładnie, sprawnie i z dużą starannością. Kostka po czyszczeniu wygląda jak nowa — zniknęły zabrudzenia, naloty i plamy, a całe podwórko odzyskało świeży i estetyczny wygląd. Widać profesjonalne podejście, dobry sprzęt i dbałość o szczegóły. Zdecydowanie polecam tę usługę każdemu, kto chce odświeżyć wygląd swojej posesji.",
  },
] as const;
