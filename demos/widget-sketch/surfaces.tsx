"use client"

import * as React from "react"

import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group"
import { WidgetSketch, type SketchPart, type SketchSurface } from "@/components/ikas/widget-sketch"

const places: { surface: SketchSurface; label: string; parts: SketchPart[] }[] = [
  { surface: "header", label: "Üst bant", parts: [{ kind: "text" }, { kind: "button" }] },
  { surface: "popup", label: "Popup", parts: [{ kind: "offer", label: "%15" }, { kind: "text" }, { kind: "button" }] },
  { surface: "product", label: "Ürün sayfası", parts: [{ kind: "text" }, { kind: "button" }] },
  { surface: "cart", label: "Sepet", parts: [{ kind: "items" }, { kind: "progress" }] },
  { surface: "corner", label: "Köşe", parts: [{ kind: "image" }, { kind: "text" }] },
  { surface: "bottom", label: "Alt çubuk", parts: [{ kind: "field" }, { kind: "button" }] },
]

export default function WidgetSketchSurfaces() {
  const [place, setPlace] = React.useState<string>("popup")

  return (
    <RadioGroup value={place} onValueChange={setPlace} aria-label="Widget nerede görünsün" className="grid w-full max-w-3xl gap-5 sm:grid-cols-2 lg:grid-cols-3">
      {places.map(({ surface, label, parts }) => (
        <label key={surface} className="flex cursor-pointer flex-col gap-2.5 text-sm font-medium">
          <span className="block h-52 rounded-xl bg-foreground/[0.035] transition-shadow duration-150 has-[+span_[data-state=checked]]:shadow-[0_0_0_2px_var(--foreground)]">
            <WidgetSketch surface={surface} parts={parts} active={place === surface} />
          </span>
          <span className="flex items-center gap-2 px-1">
            <RadioGroupItem value={surface} />
            {label}
          </span>
        </label>
      ))}
    </RadioGroup>
  )
}
