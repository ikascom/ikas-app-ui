"use client"

import * as React from "react"

import { Card, CardContent } from "@/components/ui/card"
import { FirstSync, type FirstSyncProps } from "@/components/ikas/first-sync"

export default function FirstSyncUnknownTotals() {
  const [phase, setPhase] = React.useState<FirstSyncProps["phase"]>("running")
  const [tick, setTick] = React.useState(2)

  React.useEffect(() => {
    if (phase !== "running") return
    const timer = setInterval(() => setTick((value) => value + 1), 400)
    return () => clearInterval(timer)
  }, [phase])

  const products = Math.min(650, tick * 40)
  const customers = Math.min(2140, Math.max(0, tick - 8) * 110)
  if (phase === "running" && customers === 2140) setPhase("done")

  return (
    <Card className="w-full max-w-2xl">
      <CardContent>
        <FirstSync
          phase={phase}
          // The totals arrive with the last page of each list; until then the tiles only count up.
          sources={[
            { id: "products", label: "ürün", description: "Önerilerde göstermek için", done: products, total: products === 650 ? 650 : undefined },
            { id: "customers", label: "müşteri", description: "Kime gösterileceğini seçmek için", done: customers, total: tick > 14 ? 2140 : undefined },
          ]}
          onStart={() => setPhase("running")}
          result={{ title: "Mağazanız hazır", description: "650 ürün ve 2.140 müşteri geldi." }}
        />
      </CardContent>
    </Card>
  )
}
