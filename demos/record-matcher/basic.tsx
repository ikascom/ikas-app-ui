"use client"

import * as React from "react"

import { RecordMatcher, applyMatchDecision, type MatchDecision, type MatchRecord, type RecordMatch } from "@/components/ikas/record-matcher"
import { photos } from "@/demos/_photos"

const products: MatchRecord[] = [
  { id: "sapka", title: "Nakışlı şapka, pembe", image: photos.capPink, barcode: "8690000001015", price: 799 },
  { id: "sapka-mavi", title: "Nakışlı şapka, mavi", image: photos.capBlue, barcode: "8690000001022", price: 799 },
  { id: "kapusonlu", title: "Oversize kapüşonlu, bordo", image: photos.hoodieRed, barcode: null, price: 1349 },
  { id: "kapusonlu-mavi", title: "Oversize kapüşonlu, açık mavi", image: photos.hoodieBlue, barcode: "8690000001046", price: 1349 },
  { id: "valiz", title: "Kabin boy valiz", image: photos.suitcase, barcode: "8690000001053", price: 4499 },
  { id: "kartlik", title: "Deri kartlık, taba", image: photos.cardHolder, barcode: "8690000001060", price: 649 },
  { id: "gozluk", title: "Yuvarlak güneş gözlüğü", image: photos.glasses, barcode: "8690000001077", price: 899 },
]

const initial: RecordMatch[] = [
  { record: { id: "p1", title: "Unisex Bordo Kapüşonlu Sweatshirt Oversize Kalıp", image: photos.hoodieRed, barcode: "8690000001039", price: 1399, note: "86 yorum" }, productId: "kapusonlu", state: "waiting" },
  { record: { id: "p2", title: "Nakış İşlemeli Beyzbol Şapkası Mavi Siperli", image: photos.capBlue, barcode: null, price: 849, note: "41 yorum" }, productId: "sapka", state: "waiting" },
  { record: { id: "p3", title: "Çapraz Bel Çantası Su Geçirmez", image: photos.beltBag, barcode: "8690000001084", price: 749, note: "12 yorum" }, productId: null, state: "waiting" },
  { record: { id: "p4", title: "Kabin Boy Sert Kapaklı Valiz Siyah", image: photos.suitcase, barcode: "8690000001053", price: 4699, note: "124 yorum" }, productId: "valiz", state: "matched", reason: "barkodu aynı" },
  { record: { id: "p5", title: "Hakiki Deri Kartlık Taba", image: photos.cardHolder, barcode: "8690000001060", price: 649, note: "58 yorum" }, productId: "kartlik", state: "matched", reason: "barkodu aynı" },
]

/** Sure ones arrive matched by barcode. The rest are asked one by one. */
export default function RecordMatcherBasic() {
  const [matches, setMatches] = React.useState(initial)

  async function decide(decision: MatchDecision) {
    // Your server saves the decision here.
    await new Promise((resolve) => setTimeout(resolve, 350))
    setMatches((before) => applyMatchDecision(before, decision))
  }

  return (
    <div className="w-full max-w-2xl rounded-xl bg-card p-4 shadow-card sm:p-5">
      <RecordMatcher source="Örnek Pazaryeri" matches={matches} products={products} onDecide={decide} />
    </div>
  )
}
