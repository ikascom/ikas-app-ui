"use client"

import * as React from "react"

import { type RuleField, type RuleGroup, type RuleRecord } from "@/lib/rule-logic"
import { Card, CardContent } from "@/components/ui/card"
import { RuleBuilder } from "@/components/ikas/rule-builder"

const fields: RuleField[] = [
  { id: "cart", label: "Sepet tutarı", type: "number", prefix: "₺", start: 500 },
  { id: "visits", label: "Ziyaret sayısı", type: "number", unit: "kez", start: 2 },
  {
    id: "page",
    label: "Sayfa",
    type: "choice",
    options: [
      { value: "product", label: "Ürün" },
      { value: "cart", label: "Sepet" },
      { value: "home", label: "Ana sayfa" },
    ],
  },
  {
    id: "source",
    label: "Geldiği yer",
    type: "choice",
    options: [
      { value: "ad", label: "Reklam" },
      { value: "search", label: "Arama" },
      { value: "direct", label: "Doğrudan" },
    ],
  },
]

const lastVisits: RuleRecord[] = [
  { cart: 0, visits: 1, page: "home", source: "ad" },
  { cart: 640, visits: 3, page: "cart", source: "direct" },
  { cart: 1200, visits: 1, page: "cart", source: "ad" },
  { cart: 899, visits: 2, page: "product", source: "search" },
  { cart: 219, visits: 5, page: "cart", source: "direct" },
  { cart: 0, visits: 2, page: "product", source: "ad" },
  { cart: 2450, visits: 4, page: "product", source: "direct" },
  { cart: 749, visits: 1, page: "cart", source: "search" },
]

export default function RuleBuilderBasic() {
  const [rule, setRule] = React.useState<RuleGroup>({
    id: "rule",
    kind: "group",
    join: "all",
    items: [
      { id: "a", kind: "condition", field: "cart", operator: "min", value: "500" },
      {
        id: "b",
        kind: "group",
        join: "any",
        items: [
          { id: "b1", kind: "condition", field: "page", operator: "is", value: "cart" },
          { id: "b2", kind: "condition", field: "visits", operator: "min", value: "3" },
        ],
      },
    ],
  })

  return (
    <Card className="w-full max-w-2xl">
      <CardContent>
        <RuleBuilder
          fields={fields}
          value={rule}
          onValueChange={setRule}
          samples={lastVisits}
          labels={{
            summary: (text) => <>{text} olunca gösterilir.</>,
            noConditions: "Herkese gösterilir.",
            matches: (matching, total) => (
              <>
                Son {total} ziyaretin {matching} tanesi uyuyor
              </>
            ),
          }}
        />
      </CardContent>
    </Card>
  )
}
