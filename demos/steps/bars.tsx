"use client"

import * as React from "react"

import { Button } from "@/components/ui/button"
import { Steps } from "@/components/ikas/steps"

/** What each step asks, and what it says once it is done. */
const wizard = [
  { id: "goal", label: "Hedef", asks: "Ne kazanmak istiyorsunuz?", chosen: "Sepeti büyütmek" },
  { id: "audience", label: "Kitle", asks: "Kim görsün?", chosen: "Yeni müşteriler" },
  { id: "offer", label: "Teklif", asks: "Ne vereceksiniz?", chosen: "%10 indirim" },
  { id: "review", label: "Önizleme", asks: "Yayından önce bakın", chosen: "Onaylandı" },
]

/** One bar per step. The note under the name turns into the answer, and a finished step is the way back to it. */
export default function StepsBars() {
  const [current, setCurrent] = React.useState(1)
  const [failed, setFailed] = React.useState(false)
  const go = (to: number) => {
    setFailed(false)
    setCurrent(Math.max(0, Math.min(wizard.length, to)))
  }

  return (
    <div className="flex w-full max-w-3xl flex-col gap-6">
      <Steps
        orientation="bars"
        label="Kampanya adımları"
        current={current}
        onStepSelect={go}
        steps={wizard.map(({ id, label, asks, chosen }, index) => ({
          id,
          label,
          note: index < current ? chosen : asks,
          error: failed && index === current ? "Kaydedilemedi" : undefined,
        }))}
      />
      <div className="flex flex-wrap justify-center gap-2 border-t pt-5">
        <Button type="button" size="sm" variant="outline" disabled={current === 0} onClick={() => go(current - 1)}>
          Geri
        </Button>
        <Button type="button" size="sm" disabled={current >= wizard.length} onClick={() => go(current + 1)}>
          İleri
        </Button>
        <Button type="button" size="sm" variant="outline" disabled={current >= wizard.length} onClick={() => setFailed(true)}>
          Hata
        </Button>
      </div>
    </div>
  )
}
