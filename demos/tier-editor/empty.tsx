"use client"

import * as React from "react"

import { type Tier } from "@/lib/cart-tiers"
import { Card, CardContent } from "@/components/ui/card"
import { TierEditor } from "@/components/ikas/tier-editor"

/** Nothing set up yet. The editor keeps the sample cart itself, and this app gives no gifts. */
export default function TierEditorEmpty() {
  const [tiers, setTiers] = React.useState<Tier[]>([])

  return (
    <Card className="w-full max-w-xl">
      <CardContent>
        <TierEditor value={tiers} onValueChange={setTiers} rewards={["shipping", "percent"]} max={3} />
      </CardContent>
    </Card>
  )
}
