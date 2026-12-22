"use client"

import * as React from "react"

import { type Prize } from "@/lib/prize-draw"
import { Card, CardContent } from "@/components/ui/card"
import { OddsEditor } from "@/components/ikas/odds-editor"

/** Nobody can win yet. Give one prize a weight and it comes out every time. */
export default function OddsEditorNoWeight() {
  const [prizes, setPrizes] = React.useState<Prize[]>([
    { id: "gift", label: "Seramik kupa", weight: 0, cost: 110 },
    { id: "ten", label: "%10 indirim", weight: 0, cost: 70 },
    { id: "none", label: "Bu sefer olmadı", weight: 0, cost: 0 },
  ])

  return (
    <Card className="w-full max-w-2xl">
      <CardContent>
        <OddsEditor value={prizes} onValueChange={setPrizes} />
      </CardContent>
    </Card>
  )
}
