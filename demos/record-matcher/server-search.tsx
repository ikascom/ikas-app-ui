"use client"

import * as React from "react"

import { foldText } from "@/lib/store-format"
import { RecordMatcher, applyMatchDecision, type MatchDecision, type MatchRecord, type RecordMatch } from "@/components/ikas/record-matcher"
import { photos } from "@/demos/_photos"

/** Stands in for a catalog that is too large to send to the browser. */
const catalog: MatchRecord[] = [
  { title: "Nakışlı şapka, pembe", image: photos.capPink },
  { title: "Nakışlı şapka, mavi", image: photos.capBlue },
  { title: "Örgü bere, yeşil", image: photos.beanie },
  { title: "Laptop kılıfı", image: photos.laptopSleeve },
  { title: "Bel çantası", image: photos.beltBag },
  { title: "Yuvarlak güneş gözlüğü", image: photos.glasses },
].map((product, index) => ({ ...product, id: `u${index}`, sku: `AK-${100 + index}`, price: 449 + index * 50 }))

const initial: RecordMatch[] = [
  { record: { id: "k1", title: "Beyzbol Şapkası Nakışlı Mavi Siperli", image: photos.capBlue, sku: "AK-101", price: 529 }, productId: "u0", state: "waiting" },
  { record: { id: "k2", title: "15 İnç Su İtici Laptop Kılıfı Siyah", image: photos.laptopSleeve, sku: "KLF-7", price: 649 }, productId: null, state: "waiting" },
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
