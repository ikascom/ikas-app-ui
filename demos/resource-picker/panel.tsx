"use client"

import * as React from "react"

import { ResourcePicker, type ResourceSelection } from "@/components/ikas/resource-picker"
import { products } from "@/demos/_products"

/** Straight on the page, with a plan limit. */
export default function ResourcePickerPanel() {
  const [value, setValue] = React.useState<ResourceSelection>({ gomlek: ["gomlek-Beyaz / M"], canta: [], gozluk: [] })

  return (
    <div className="w-full max-w-lg rounded-xl bg-card p-5 shadow-card">
      <ResourcePicker items={products} value={value} onValueChange={setValue} max={5} />
    </div>
  )
}
