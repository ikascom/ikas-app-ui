"use client"

import * as React from "react"

import { formatMoney } from "@/lib/store-format"
import { Slider } from "@/components/ui/slider"

export default function SliderRange() {
  const [range, setRange] = React.useState([400, 1500])

  return (
    <div className="flex w-full max-w-sm flex-col gap-2.5">
      <div className="flex items-baseline justify-between gap-3 text-sm">
        <span className="font-medium">Fiyat aralığı</span>
        <span className="text-muted-foreground tabular-nums">
          {formatMoney(range[0])} – {formatMoney(range[1])}
        </span>
      </div>
      <Slider value={range} onValueChange={setRange} max={3000} step={50} minStepsBetweenThumbs={1} labels={["En düşük fiyat", "En yüksek fiyat"]} valueText={(value) => formatMoney(value)} />
    </div>
  )
}
