import type { StoreReview } from "@/lib/review-display"

export const marketplace = "Örnek Pazaryeri"

/** An empty pixel stands in for a customer's photo; your data has the image URL here. */
const photo = "data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw=="

export const reviews: StoreReview[] = [
  { id: "r1", stars: 5, text: "Kabine sorunsuz aldılar. Tekerlekleri sessiz, dolu hâlde bile rahat çekiliyor.", name: "Elif Yılmaz", date: "2026-12-18", helpful: 14, source: marketplace },
  { id: "r2", stars: 4, text: "Üç günlük gezi için yeterli. İç bölmesi biraz daha derin olabilirdi.", name: "Mert Kaya", date: "2026-12-15", helpful: 9, source: marketplace, photo },
  { id: "r3", stars: 5, text: "İkinci alışım, bu sefer eşime aldım. Kargo ertesi gün geldi.", name: "Zeynep Demir", date: "2026-12-12", helpful: 3 },
  { id: "r4", stars: 2, text: "Ürün güzel ama kutusu ezik geldi, köşesinde çizik vardı. Değiştirdiler.", name: "Can Öztürk", date: "2026-12-09", helpful: 22, source: marketplace },
  { id: "r5", stars: 5, text: "Kilidi sağlam duruyor, sapı iki kademede kalıyor.", name: "Ayşe Çelik", date: "2026-12-04", helpful: 6, source: marketplace },
  { id: "r6", stars: 3, text: "Fiyatına göre iyi. Beklediğimden biraz ağır.", name: "Deniz Uslu", date: "2026-12-01", helpful: 5, source: marketplace },
]
