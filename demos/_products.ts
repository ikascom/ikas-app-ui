/** One fake catalog for the demos and examples, so they read as the same store. */
const sizes = (id: string, price: number, labels: string[], soldOut: string[] = []) =>
  labels.map((title) => ({ id: `${id}-${title}`, title, price, stock: soldOut.includes(title) ? 0 : 12 }))

export const products = [
  { id: "tisort", title: "Basic oversize tişört", group: "Üst giyim", price: 449, variants: sizes("tisort", 449, ["Siyah / S", "Siyah / M", "Siyah / L", "Ekru / M"], ["Siyah / L"]) },
  { id: "gomlek", title: "Keten gömlek", group: "Üst giyim", price: 899, variants: sizes("gomlek", 899, ["Beyaz / M", "Beyaz / L", "Haki / M"]) },
  { id: "canta", title: "Günlük sırt çantası", group: "Aksesuar", price: 1299 },
  { id: "saat", title: "Deri kayışlı saat", group: "Aksesuar", price: 2450, variants: sizes("saat", 2450, ["Kahve", "Siyah"]) },
  { id: "gozluk", title: "Yuvarlak güneş gözlüğü", group: "Aksesuar", price: 749 },
  { id: "ayakkabi", title: "Hafif koşu ayakkabısı", group: "Ayakkabı", price: 1890, variants: sizes("ayakkabi", 1890, ["39", "40", "41", "42", "43"], ["39"]) },
  { id: "kupa", title: "Seramik kupa", group: "Ev", price: 219 },
]

export const categories = [
  { id: "ust-giyim", title: "Üst giyim", count: 312 },
  { id: "aksesuar", title: "Aksesuar", count: 184 },
  { id: "ayakkabi", title: "Ayakkabı", count: 96 },
  { id: "ev", title: "Ev", count: 58 },
]
