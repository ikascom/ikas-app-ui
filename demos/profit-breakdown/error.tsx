"use client"

import * as React from "react"

import { Card, CardContent } from "@/components/ui/card"
import { ProfitBreakdown, type ProfitCost } from "@/components/ikas/profit-breakdown"

const costs: ProfitCost[] = [
  { id: "goods", label: "Ürün maliyeti", amount: 81300 },
  { id: "shipping", label: "Kargo", amount: 23950 },
  { id: "fees", label: "Komisyon", amount: 16580 },
  { id: "ads", label: "Reklam", amount: 31300 },
]

export default function ProfitBreakdownError() {
  const [state, setState] = React.useState<"failed" | "loading" | "ready">("failed")

  function retry() {
    setState("loading")
    setTimeout(() => setState("ready"), 1200)
  }

  return (
    <Card className="w-full max-w-2xl">
      <CardContent>
        <ProfitBreakdown revenue={184200} costs={costs} loading={state === "loading"} error={state === "failed"} onRetry={retry} />
      </CardContent>
    </Card>
  )
}
