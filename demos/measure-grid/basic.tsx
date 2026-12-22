"use client"

import * as React from "react"
import { toast } from "sonner"

import { Button } from "@/components/ui/button"
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from "@/components/ui/card"
import { MeasureGrid, type MeasureTable } from "@/components/ikas/measure-grid"

const saved: MeasureTable = {
  sizes: ["S", "M", "L", "XL"],
  measures: ["Göğüs", "Omuz", "Kol", "Boy"],
  values: [
    [104, 46, 61, 70],
    [110, 48, 62, 72],
    [116, 47, 63, 74],
    [122, 52, 64, null],
  ],
}

export default function MeasureGridBasic() {
  const [table, setTable] = React.useState(saved)
  const [saving, setSaving] = React.useState(false)

  async function save() {
    setSaving(true)
    await new Promise((resolve) => setTimeout(resolve, 800))
    setSaving(false)
    toast.success("Beden tablosu kaydedildi")
  }

  return (
    <Card className="w-full max-w-2xl">
      <CardHeader>
        <CardTitle>Keten gömlek beden tablosu</CardTitle>
      </CardHeader>
      <CardContent>
        <MeasureGrid value={table} onValueChange={setTable} />
      </CardContent>
      <CardFooter className="justify-end">
        <Button type="button" loading={saving} onClick={save}>
          Tabloyu kaydet
        </Button>
      </CardFooter>
    </Card>
  )
}
