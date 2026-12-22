"use client"

import * as React from "react"
import { BackpackIcon, GlassesIcon, ShirtIcon, WatchIcon } from "lucide-react"

import { RecordMatcher, applyMatchDecision, type MatchDecision, type MatchRecord, type RecordMatch } from "@/components/ikas/record-matcher"

const products: MatchRecord[] = [
  { id: "tisort", title: "Basic oversize tişört, bordo", media: <ShirtIcon />, barcode: null, price: 449 },
  { id: "gomlek", title: "Keten gömlek, beyaz", media: <ShirtIcon />, barcode: "8690000001022", price: 899 },
  { id: "gomlek-haki", title: "Keten gömlek, haki", media: <ShirtIcon />, barcode: "8690000001039", price: 899 },
  { id: "canta", title: "Günlük sırt çantası", media: <BackpackIcon />, barcode: "8690000001053", price: 1299 },
  { id: "saat", title: "Deri kayışlı saat, kahve", media: <WatchIcon />, barcode: "8690000001060", price: 2450 },
  { id: "gozluk", title: "Yuvarlak güneş gözlüğü", media: <GlassesIcon />, barcode: "8690000001077", price: 749 },
]

const initial: RecordMatch[] = [
  { record: { id: "p1", title: "Unisex Bordo Oversize Kalıp Pamuklu Tişört", media: <ShirtIcon />, barcode: "8690000001015", price: 479, note: "86 yorum" }, productId: "tisort", state: "waiting" },
  { record: { id: "p2", title: "Yazlık Keten Gömlek Haki Uzun Kollu", media: <ShirtIcon />, barcode: null, price: 949, note: "41 yorum" }, productId: "gomlek", state: "waiting" },
  { record: { id: "p3", title: "Çapraz Bel Çantası Su Geçirmez", media: <BackpackIcon />, barcode: "8690000001084", price: 599, note: "12 yorum" }, productId: null, state: "waiting" },
  { record: { id: "p4", title: "Laptop Bölmeli Sırt Çantası Siyah", media: <BackpackIcon />, barcode: "8690000001053", price: 1349, note: "124 yorum" }, productId: "canta", state: "matched", reason: "barkodu aynı" },
  { record: { id: "p5", title: "Klasik Kol Saati Hakiki Deri Kayış", media: <WatchIcon />, barcode: "8690000001060", price: 2450, note: "58 yorum" }, productId: "saat", state: "matched", reason: "barkodu aynı" },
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
