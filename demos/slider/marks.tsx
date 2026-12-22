"use client"

import * as React from "react"

import { formatMoney } from "@/lib/store-format"
import { SliderField } from "@/components/ui/slider"

export default function SliderMarks() {
  const [cart, setCart] = React.useState(640)

  return (
    <div className="flex w-full max-w-sm flex-col gap-6">
      <SliderField label="Örnek sepet" value={cart} onValueChange={setCart} max={2000} step={20} marks={[500, 1000, 1500]} format={(value) => formatMoney(value)} />
      <SliderField label="Gösterim oranı" value={25} onValueChange={() => {}} format={(value) => `%${value}`} disabled />
    </div>
  )
}
