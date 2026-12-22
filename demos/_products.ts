import { photos } from "@/demos/_photos"

/** One fake catalog for the demos and examples, so they read as the same store. */
const sizes = (id: string, price: number, labels: string[], soldOut: string[] = []) =>
  labels.map((title) => ({ id: `${id}-${title}`, title, price, stock: soldOut.includes(title) ? 0 : 12 }))

export const products = [
  { id: "kapusonlu", title: "Oversize kapüşonlu", group: "Üst giyim", image: photos.hoodieRed, price: 1349, variants: sizes("kapusonlu", 1349, ["Bordo / S", "Bordo / M", "Bordo / L", "Mavi / M"], ["Bordo / L"]) },
  { id: "bere", title: "Örgü bere", group: "Aksesuar", image: photos.beanie, price: 449, variants: sizes("bere", 449, ["Yeşil", "Lila", "Siyah"]) },
  { id: "canta", title: "Bel çantası", group: "Aksesuar", image: photos.beltBag, price: 749 },
  { id: "kartlik", title: "Deri kartlık", group: "Aksesuar", image: photos.cardHolder, price: 649, variants: sizes("kartlik", 649, ["Taba", "Yeşil"]) },
  { id: "gozluk", title: "Yuvarlak güneş gözlüğü", group: "Aksesuar", image: photos.glasses, price: 899 },
  { id: "valiz", title: "Kabin boy valiz", group: "Seyahat", image: photos.suitcase, price: 4499 },
  { id: "kilif", title: "Laptop kılıfı", group: "Teknoloji", image: photos.laptopSleeve, price: 899 },
]

export const categories = [
  { id: "ust-giyim", title: "Üst giyim", count: 312 },
  { id: "aksesuar", title: "Aksesuar", count: 184 },
  { id: "seyahat", title: "Seyahat", count: 96 },
  { id: "teknoloji", title: "Teknoloji", count: 58 },
]
