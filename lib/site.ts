export const site = {
  name: "WoWash",
  publicName: "WoWash — Mycie ciśnieniowe",
  tagline: "Mycie ciśnieniowe kostki brukowej i elewacji, Konin i okolice",
  about:
    "Profesjonalne mycie ciśnieniowe. Czyścimy kostkę brukową, elewacje, tarasy, ogrodzenia i inne powierzchnie oraz oferujemy malowanie elewacji.",
  reach: "Konin + 50 km.",
  phoneDisplay: "518 553 391",
  phoneE164: "+48518553391",
  phoneHref: "tel:+48518553391",
  whatsappHref: "https://wa.me/48518553391",
  email: "wowashkontakt@gmail.com",
  instagram: "https://www.instagram.com/wowashmyciecisnieniowe",
  tiktok: "https://www.tiktok.com/@wowashmyciecisnieniowe",
  tiktokHandle: "wowashmyciecisnieniowe",
  facebookName: "WoWash-Mycie ciśnieniowe",
  facebookHref: "https://www.facebook.com/profile.php?id=61578450043862",
  city: "Konin",
  postalCode: "62-500",
  hours: "Pon.–sob. 7:00–20:00",
  area:
    "Dojazd z Konina (62-500). Usługi świadczymy w obrębie 50 km oraz przy większych zleceniach na terenie całej Wielkopolski.",
  mapsLink:
    "https://www.google.com/maps/place/WoWash/@52.1926005,18.2822468,17z/data=!4m8!3m7!1s0xac2ae32e791b95b5:0xf902809eae27e428!8m2!3d52.1926005!4d18.2822468!9m1!1b1!16s%2Fg%2F11z5qrnh62",
  mapsEmbed: "https://maps.google.com/maps?q=52.1926005,18.2822468&z=14&hl=pl&output=embed",
  towns: ["Konin", "Stare Miasto", "Żychlin", "Koło", "Turek", "Słupca"],
} as const;

/** Places from the client's service-area list. Mapped towns with a boundary are drawn on the map. */
export const servedPlaces = [
  "Grojec",
  "Brzeźno k. Konina",
  "Ślesin k. Konina",
  "Turek",
  "Słupca",
  "Koło",
  "Konin",
  "Sompolno",
  "Golina",
  "Zagórów",
  "Rychwał",
  "Tuliszków",
  "Stare Miasto",
  "Kazimierz Biskupi",
  "Żychlin",
  "Kramsk",
  "Krzymów",
  "Wyszyna",
  "Licheń Stary",
  "Kleczew",
] as const;

export const nav = [
  { href: "#dlaczego", label: "Dlaczego WoWash?" },
  { href: "#oferta", label: "Oferta" },
  { href: "#realizacje", label: "Realizacje" },
  { href: "#opinie", label: "Opinie" },
  { href: "#obszar", label: "Obszar" },
  { href: "#faq", label: "FAQ" },
  { href: "#kontakt", label: "Kontakt" },
] as const;

export const why = {
  title: "Dlaczego WoWash?",
  text: "Pracujemy na profesjonalnym sprzęcie — spalinowej myjce ciśnieniowej, a nie urządzeniach marketowych — oraz na markowych akcesoriach, które zwiększają efektywność pracy. Do każdego zlecenia indywidualnie dobieramy technikę czyszczenia i odpowiednią chemię. Stawiamy na skuteczność, bezpieczeństwo i indywidualne podejście do każdego klienta.",
  points: [
    {
      title: "Profesjonalny sprzęt",
      text: "Spalinowa myjka ciśnieniowa i markowe akcesoria, nie urządzenia marketowe.",
    },
    {
      title: "Dobór do zlecenia",
      text: "Technikę czyszczenia i chemię dobieramy indywidualnie do powierzchni.",
    },
    {
      title: "Skutecznie i bezpiecznie",
      text: "Liczy się efekt, bezpieczeństwo powierzchni i podejście do klienta.",
    },
  ],
} as const;

export const quoteSteps = [
  {
    title: "Wyślij zdjęcia i miejscowość",
    text: "Zrób kilka zdjęć kostki, elewacji lub innej powierzchni. Wyślij je przez formularz, WhatsApp, MMS lub zadzwoń.",
  },
  {
    title: "Darmowa wycena w 24 h",
    text: "Na podstawie zdjęć ocenimy zakres prac i odeślemy przybliżoną cenę. Preferujemy oględziny, aby ustalić konkretną kwotę za usługę.",
  },
  {
    title: "Ustalenie terminu",
    text: "Po akceptacji wyceny wybieramy dogodny termin.",
  },
] as const;

export const trustPoints = [
  {
    title: "Darmowa wycena",
    text: "Przybliżona cena w 24 h na podstawie zdjęć.",
  },
  {
    title: "Dojazd w okolicy",
    text: "Konin + 50 km. Większe zlecenia w Wielkopolsce.",
  },
  {
    title: "Wycena ze zdjęć",
    text: "Wystarczy kilka ujęć i miejscowość.",
  },
] as const;
