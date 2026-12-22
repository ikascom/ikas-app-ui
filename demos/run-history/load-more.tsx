"use client"

import * as React from "react"

import { Card } from "@/components/ui/card"
import { RunHistory, type HistoryRun } from "@/components/ikas/run-history"

const names = ["Ali T.", "Seda K.", "Okan B.", "Elif Y.", "Zeynep D.", "Mert K.", "Deniz A.", "Ece S."]
const all: HistoryRun[] = names.map((title, index) => ({
  id: `r${index}`,
  title,
  detail: `₺${(index + 2) * 145} sepet`,
  at: `${20 - index} Ara`,
  state: index === 6 ? "failed" : "done",
  stopAt: index === 6 ? "sms" : undefined,
  reason: index === 6 ? "SMS sağlayıcısı yanıt vermedi. Mesaj gitmedi." : undefined,
}))

/** `counts` knows about the failed run before its page is loaded. The first request for older runs fails. */
export default function RunHistoryLoadMore() {
  const [shown, setShown] = React.useState(4)
  const tries = React.useRef(0)

  async function loadMore() {
    await new Promise((resolve) => setTimeout(resolve, 700))
    if (tries.current++ === 0) throw new Error("Bağlantı koptu. Yeniden deneyin.")
    setShown(all.length)
  }

  return (
    <Card className="h-[24rem] w-full max-w-md gap-0 overflow-hidden py-0">
      <RunHistory
        className="flex-1"
        runs={all.slice(0, shown)}
        counts={{ failed: 1 }}
        onLoadMore={shown < all.length ? loadMore : undefined}
        stepsOf={(run) => [
          { id: "trigger", label: "Sepet yarım kaldı", at: run.at },
          { id: "sms", label: "Kısa sepet hatırlatması", detail: "SMS", at: run.at },
        ]}
      />
    </Card>
  )
}
