"use client"

import * as React from "react"

import { AiProposal, type AiProposalPart } from "@/components/ikas/ai-proposal"
import { SegmentedControl } from "@/components/ikas/segmented-control"
import { photos } from "@/demos/_photos"

const written: AiProposalPart[] = [{ text: "Dana derisinden kartlık, altı kart bölmeli." }, { text: "Ortasında katlanmış para için bir cep var." }]

type View = "loading" | "error" | "empty"

/** The first suggestion is on its way, failed, or there is nothing to suggest. A retry brings the text. */
export default function AiProposalStates() {
  const [view, setView] = React.useState<View | "ready">("loading")
  const timer = React.useRef<ReturnType<typeof setTimeout>>(undefined)
  React.useEffect(() => () => clearTimeout(timer.current), [])

  function show(next: View) {
    clearTimeout(timer.current)
    setView(next)
  }

  return (
    <div className="flex w-full max-w-xl flex-col gap-4">
      <SegmentedControl
        size="sm"
        mode="radio"
        aria-label="Durum"
        value={view === "ready" ? "loading" : view}
        onValueChange={show}
        options={[
          { value: "loading", label: "Yazılıyor" },
          { value: "error", label: "Hata" },
          { value: "empty", label: "Öneri yok" },
        ]}
      />
      <AiProposal
        title="Deri kartlık"
        field="Ürün açıklaması"
        image={photos.cardHolder}
        current="Kartlık. Gerçek deri."
        suggestion={view === "ready" ? written : []}
        loading={view === "loading"}
        error={view === "error"}
        onRetry={() => {
          show("loading")
          timer.current = setTimeout(() => setView("ready"), 1500)
        }}
        onApply={() => undefined}
      />
    </div>
  )
}
