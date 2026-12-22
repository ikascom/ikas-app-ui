"use client"

import * as React from "react"

import { testRule, type RuleField, type RuleGroup, type RuleRecord } from "@/lib/rule-logic"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent } from "@/components/ui/card"
import { RuleBuilder } from "@/components/ikas/rule-builder"
import { SegmentedControl } from "@/components/ikas/segmented-control"

const fields: RuleField[] = [
  { id: "total", label: "Sipariş tutarı", type: "number", prefix: "₺", start: 1000 },
  { id: "count", label: "Toplam siparişi", type: "number", unit: "adet", start: 2 },
  {
    id: "payment",
    label: "Ödeme",
    type: "choice",
    options: [
      { value: "card", label: "Kart" },
      { value: "door", label: "Kapıda ödeme" },
      { value: "transfer", label: "Havale" },
    ],
  },
]

const orders: Record<string, RuleRecord> = {
  "1048": { total: 2780, count: 4, payment: "card" },
  "1047": { total: 389, count: 1, payment: "door" },
  "1041": { total: 720, count: 5, payment: "transfer" },
}

/** "Why did this order not get the tag?": each condition says what the order has. */
export default function RuleBuilderExplain() {
  const [number, setNumber] = React.useState("1041")
  const [rule, setRule] = React.useState<RuleGroup>({
    id: "rule",
    kind: "group",
    join: "any",
    items: [
      { id: "a", kind: "condition", field: "total", operator: "min", value: "2000" },
      { id: "b", kind: "condition", field: "count", operator: "min", value: "4" },
    ],
  })
  const fits = testRule(rule, orders[number])

  return (
    <Card className="w-full max-w-2xl">
      <CardContent className="flex flex-col gap-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <SegmentedControl size="sm" mode="radio" aria-label="Örnek sipariş" value={number} onValueChange={setNumber} options={Object.keys(orders).map((value) => ({ value, label: value }))} />
          <Badge status={fits ? "success" : "neutral"}>{fits ? "VIP etiketi alır" : "Etiket almaz"}</Badge>
        </div>
        <RuleBuilder
          fields={fields}
          value={rule}
          onValueChange={setRule}
          record={orders[number]}
          maxDepth={0}
          labels={{ summary: (text) => <>{text} olan siparişler VIP etiketi alır.</>, noConditions: "Her sipariş VIP etiketi alır." }}
        />
      </CardContent>
    </Card>
  )
}
