"use client"

import * as React from "react"
import { CoffeeIcon, PackageIcon } from "lucide-react"

import { foldText } from "@/lib/store-format"
import { RecordMatcher, applyMatchDecision, type MatchDecision, type MatchRecord, type RecordMatch } from "@/components/ikas/record-matcher"

/** Stands in for a catalog that is too large to send to the browser. */
const catalog: MatchRecord[] = [
  "Seramik kupa, beyaz",
  "Seramik kupa, mavi",
  "Seramik kupa, siyah",
  "Cam sürahi",
  "Ahşap kesme tahtası",
  "Keten mutfak önlüğü",
  "Pamuklu el havlusu",
  "Soya mumu, lavanta",
].map((title, index) => ({ id: `u${index}`, title, media: title.includes("kupa") ? <CoffeeIcon /> : <PackageIcon />, sku: `EV-${100 + index}`, price: 219 + index * 40 }))

const initial: RecordMatch[] = [
  { record: { id: "k1", title: "El Yapımı Seramik Kupa Mavi 300 ml", media: <CoffeeIcon />, sku: "EV-101", price: 259 }, productId: "u0", state: "waiting" },
  { record: { id: "k2", title: "Lavantalı Doğal Soya Mumu", media: <PackageIcon />, sku: "MUM-7", price: 499 }, productId: null, state: "waiting" },
]

/** Products come from the server. The first search and the first decision fail; both can be tried again. */
export default function RecordMatcherServerSearch() {
  const [matches, setMatches] = React.useState(initial)
  const searches = React.useRef(0)
  const saves = React.useRef(0)

  async function search(text: string) {
    await new Promise((resolve) => setTimeout(resolve, 600))
    if (++searches.current === 1) throw new Error("Ürün listesine ulaşılamadı.")
    return catalog.filter((product) => foldText(`${product.title} ${product.sku}`).includes(foldText(text)))
  }

  async function decide(decision: MatchDecision) {
    await new Promise((resolve) => setTimeout(resolve, 600))
    if (++saves.current === 1) throw new Error("Örnek Pazaryeri yanıt vermedi. Birazdan tekrar deneyin.")
    setMatches((before) => applyMatchDecision(before, decision))
  }

  return (
    <div className="w-full max-w-2xl rounded-xl bg-card p-4 shadow-card sm:p-5">
      {/* `products` holds only the guesses. */}
      <RecordMatcher source="Örnek Pazaryeri" matches={matches} products={catalog.slice(0, 1)} onSearch={search} onDecide={decide} />
    </div>
  )
}
