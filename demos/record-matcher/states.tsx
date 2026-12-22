"use client"

import * as React from "react"

import { RecordMatcher, applyMatchDecision, type MatchDecision, type MatchRecord, type RecordMatch } from "@/components/ikas/record-matcher"
import { SegmentedControl } from "@/components/ikas/segmented-control"
import { photos } from "@/demos/_photos"

const products: MatchRecord[] = [{ id: "kartlik", title: "Deri kartlık, taba", image: photos.cardHolder, barcode: "8690000001060", price: 649 }]
const matched: RecordMatch[] = [
  { record: { id: "p1", title: "Hakiki Deri Kartlık Taba", image: photos.cardHolder, barcode: "8690000001060", price: 649, note: "58 yorum" }, productId: "kartlik", state: "matched", reason: "barkodu aynı" },
]

type View = "done" | "loading" | "error" | "empty"

/** Nothing left to decide, loading, failed, and nothing from the other side yet. */
export default function RecordMatcherStates() {
  const [view, setView] = React.useState<View>("done")
  const [matches, setMatches] = React.useState(matched)
  const timer = React.useRef<ReturnType<typeof setTimeout>>(undefined)
  React.useEffect(() => () => clearTimeout(timer.current), [])

  function show(next: View) {
    clearTimeout(timer.current)
    setView(next)
  }

  return (
    <div className="flex w-full max-w-2xl flex-col gap-4">
      <SegmentedControl
        size="sm"
        mode="radio"
        aria-label="Durum"
        value={view}
        onValueChange={show}
        options={[
          { value: "done", label: "Bitti" },
          { value: "loading", label: "Yükleniyor" },
          { value: "error", label: "Hata" },
          { value: "empty", label: "Boş" },
        ]}
      />
      <div className="rounded-xl bg-card p-4 shadow-card sm:p-5">
        <RecordMatcher
          source="Örnek Pazaryeri"
          matches={view === "done" ? matches : []}
          products={products}
          loading={view === "loading"}
          error={view === "error"}
          onRetry={() => {
            show("loading")
            timer.current = setTimeout(() => setView("done"), 1200)
          }}
          onDecide={(decision: MatchDecision) => setMatches((before) => applyMatchDecision(before, decision))}
        />
      </div>
    </div>
  )
}
