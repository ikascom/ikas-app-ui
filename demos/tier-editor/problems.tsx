"use client"

import * as React from "react"
import { toast } from "sonner"

import { isValidTiers, type Tier } from "@/lib/cart-tiers"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardFooter } from "@/components/ui/card"
import { TierEditor } from "@/components/ikas/tier-editor"

/** Two tiers at the same amount, one without a rate. Saving waits until every tier is complete. */
export default function TierEditorProblems() {
  const [tiers, setTiers] = React.useState<Tier[]>([
    { id: "a", threshold: 750, reward: "shipping" },
    { id: "b", threshold: 750, reward: "gift" },
    { id: "c", threshold: 1500, reward: "percent" },
  ])

  return (
    <Card className="w-full max-w-xl">
      <CardContent>
        <TierEditor value={tiers} onValueChange={setTiers} />
      </CardContent>
      <CardFooter className="justify-end">
        <Button type="button" disabled={!isValidTiers(tiers)} onClick={() => toast.success("Kademeler kaydedildi")}>
          Kademeleri kaydet
        </Button>
      </CardFooter>
    </Card>
  )
}
