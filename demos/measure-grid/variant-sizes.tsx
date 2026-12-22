"use client"

import * as React from "react"

import { Card, CardContent } from "@/components/ui/card"
import { MeasureGrid, type MeasureTable } from "@/components/ikas/measure-grid"

/** Sizes come from the product's variants, so they are fixed. The table starts empty. */
const variants = ["38", "39", "40", "41", "42"]
const measures = ["Ayak uzunluğu", "Taban genişliği"]

export default function MeasureGridVariantSizes() {
  const [table, setTable] = React.useState<MeasureTable>({
    sizes: variants,
    measures,
    values: variants.map(() => measures.map(() => null)),
  })

  return (
    <Card className="w-full max-w-xl">
      <CardContent>
        <MeasureGrid value={table} onValueChange={setTable} editableSizes={false} />
      </CardContent>
    </Card>
  )
}
