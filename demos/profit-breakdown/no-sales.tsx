"use client"

import * as React from "react"

import { Card, CardContent } from "@/components/ui/card"
import { ProfitBreakdown } from "@/components/ikas/profit-breakdown"
import { SegmentedControl } from "@/components/ikas/segmented-control"

/** A period without sales: nothing to show at all, or costs that went on without them. */
export default function ProfitBreakdownNoSales() {
  const [month, setMonth] = React.useState<"october" | "november">("october")

  return (
    <Card className="w-full max-w-2xl">
      <CardContent className="flex flex-col gap-6">
        <SegmentedControl
          size="sm"
          mode="radio"
          aria-label="Ay"
          className="self-start"
          value={month}
          onValueChange={setMonth}
          options={[
            { value: "october", label: "Ekim" },
            { value: "november", label: "Kasım" },
          ]}
        />
        <ProfitBreakdown
          revenue={0}
          costs={
            month === "october"
              ? []
              : [
                  { id: "ads", label: "Reklam", amount: 4200 },
                  { id: "goods", label: "Ürün maliyeti", amount: 0, missing: { text: "Ürün maliyetleri girilmemiş." } },
                ]
          }
        />
      </CardContent>
    </Card>
  )
}
