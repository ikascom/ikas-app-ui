"use client"

import * as React from "react"

import { Card, CardContent } from "@/components/ui/card"
import { MeasureGrid, type MeasureTable } from "@/components/ikas/measure-grid"

export default function MeasureGridEmpty() {
  const [table, setTable] = React.useState<MeasureTable>({ sizes: [], measures: ["Bel", "Basen", "İç boy"], values: [] })

  return (
    <Card className="w-full max-w-xl">
      <CardContent>
        <MeasureGrid value={table} onValueChange={setTable} />
      </CardContent>
    </Card>
  )
}
