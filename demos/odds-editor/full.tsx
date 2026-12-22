"use client"

import * as React from "react"

import { type Prize } from "@/lib/prize-draw"
import { Card, CardContent } from "@/components/ui/card"
import { OddsEditor } from "@/components/ikas/odds-editor"

/** Six prizes is the most. One was just added: its name is empty and its cost is not known yet. */
export default function OddsEditorFull() {
  const [prizes, setPrizes] = React.useState<Prize[]>([
    { id: "five", label: "%5 indirim", weight: 40, cost: 35 },
    { id: "ten", label: "%10 indirim", weight: 20, cost: 70 },
    { id: "twenty", label: "%20 indirim", weight: 5, cost: 140 },
    { id: "shipping", label: "Ücretsiz kargo", weight: 15, cost: 60 },
    { id: "none", label: "Bu sefer olmadı", weight: 30, cost: 0 },
    { id: "gift", label: "", weight: 1 },
  ])

  return (
    <Card className="w-full max-w-2xl">
      <CardContent>
        <OddsEditor value={prizes} onValueChange={setPrizes} />
      </CardContent>
    </Card>
  )
}
