"use client"

import * as React from "react"

import { type Tier } from "@/lib/cart-tiers"
import { Card, CardContent } from "@/components/ui/card"
import { TierEditor } from "@/components/ikas/tier-editor"

export default function TierEditorBasic() {
  const [total, setTotal] = React.useState(820)
  const [tiers, setTiers] = React.useState<Tier[]>([
    { id: "a", threshold: 500, reward: "shipping" },
    { id: "b", threshold: 1000, reward: "percent", percent: 10 },
    { id: "c", threshold: 1500, reward: "gift" },
  ])

  return (
    <Card className="w-full max-w-xl">
      <CardContent>
        <TierEditor value={tiers} onValueChange={setTiers} sampleTotal={total} onSampleTotalChange={setTotal} />
      </CardContent>
    </Card>
  )
}
