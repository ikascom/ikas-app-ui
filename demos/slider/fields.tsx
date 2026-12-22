"use client"

import * as React from "react"

import { Button } from "@/components/ui/button"
import { SliderField } from "@/components/ui/slider"

export default function SliderFields() {
  const [radius, setRadius] = React.useState(8)
  const [height, setHeight] = React.useState(40)

  return (
    <div className="flex w-full max-w-sm flex-col gap-6">
      <div className="flex h-28 items-center justify-center rounded-xl bg-muted">
        <Button style={{ borderRadius: radius, height }} className="px-6">
          Sepete ekle
        </Button>
      </div>
      <SliderField label="Köşe yuvarlaklığı" value={radius} onValueChange={setRadius} max={24} unit="px" />
      <SliderField label="Buton yüksekliği" value={height} onValueChange={setHeight} min={32} max={56} unit="px" />
    </div>
  )
}
