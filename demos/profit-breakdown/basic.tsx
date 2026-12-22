"use client"

import * as React from "react"

import { Card, CardContent } from "@/components/ui/card"
import { ProfitBreakdown } from "@/components/ikas/profit-breakdown"
import { SegmentedControl } from "@/components/ikas/segmented-control"

/** One cost is incomplete: the result says it is an estimate until the merchant fills it in. */
export default function ProfitBreakdownBasic() {
  const [view, setView] = React.useState<"total" | "order">("total")
  const [complete, setComplete] = React.useState(false)

  return (
    <Card className="w-full max-w-2xl">
      <CardContent className="flex flex-col gap-6">
        <SegmentedControl
          size="sm"
          mode="radio"
          aria-label="Tutarları göster"
          className="self-start"
          value={view}
          onValueChange={setView}
          options={[
            { value: "total", label: "Toplam" },
            { value: "order", label: "Sipariş başına" },
          ]}
        />
        <ProfitBreakdown
          revenue={184200}
          per={view === "order" ? { count: 312, label: "sipariş başına" } : undefined}
          costs={[
            {
              id: "goods",
              label: "Ürün maliyeti",
              amount: complete ? 81300 : 73700,
              before: 41,
              missing: complete ? undefined : { text: "3 ürünün maliyeti girilmemiş.", actionLabel: "Maliyetleri gir", onAction: () => setComplete(true) },
            },
            { id: "shipping", label: "Kargo", amount: 23950, before: 12 },
            { id: "fees", label: "Komisyon", amount: 16580, before: 9 },
            { id: "ads", label: "Reklam", amount: 31300, before: 16 },
            { id: "returns", label: "İade", amount: 7400, before: 5 },
          ]}
        />
      </CardContent>
    </Card>
  )
}
