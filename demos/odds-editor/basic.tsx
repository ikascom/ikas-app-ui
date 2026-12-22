"use client"

import * as React from "react"

import { type Prize } from "@/lib/prize-draw"
import { Card, CardContent } from "@/components/ui/card"
import { OddsEditor } from "@/components/ikas/odds-editor"

export default function OddsEditorBasic() {
  const [prizes, setPrizes] = React.useState<Prize[]>([
    { id: "five", label: "%5 indirim", weight: 40, cost: 35 },
    { id: "ten", label: "%10 indirim", weight: 15, cost: 70 },
    { id: "shipping", label: "Ücretsiz kargo", weight: 10, cost: 60 },
    { id: "none", label: "Bu sefer olmadı", weight: 35, cost: 0 },
  ])

  return (
    <Card className="w-full max-w-2xl">
      <CardContent>
        <OddsEditor value={prizes} onValueChange={setPrizes} />
      </CardContent>
    </Card>
  )
}
