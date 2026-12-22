"use client"

import * as React from "react"
import { PlayIcon, ShieldCheckIcon, TruckIcon, Undo2Icon } from "lucide-react"

import { Button } from "@/components/ui/button"
import { SegmentedControl } from "@/components/ikas/segmented-control"
import { WidgetSketch, type SketchPart, type SketchSurface } from "@/components/ikas/widget-sketch"

const widgets: Record<string, { label: string; surface: SketchSurface; parts: SketchPart[] }> = {
  options: { label: "Adet indirimi", surface: "product", parts: [{ kind: "options", options: [{ label: "1 adet" }, { label: "2 adet", note: "−%10" }, { label: "3 adet", note: "−%20" }] }] },
  pairs: { label: "Birlikte al", surface: "product", parts: [{ kind: "pairs" }, { kind: "button" }] },
  checks: { label: "Güven satırları", surface: "product", parts: [{ kind: "checks", icons: [<TruckIcon key="cargo" />, <Undo2Icon key="return" />, <ShieldCheckIcon key="warranty" />] }] },
  goal: { label: "Kargo hedefi", surface: "cart", parts: [{ kind: "items" }, { kind: "progress", icon: <TruckIcon /> }] },
}

export default function WidgetSketchParts() {
  const [id, setId] = React.useState("options")
  const [playing, setPlaying] = React.useState(false)
  const { surface, parts } = widgets[id]

  // Two seconds is enough for every part here; then the widget rests again.
  React.useEffect(() => {
    if (!playing) return
    const timer = setTimeout(() => setPlaying(false), 2400)
    return () => clearTimeout(timer)
  }, [playing])

  return (
    <div className="flex w-full max-w-lg flex-col gap-4">
      <SegmentedControl
        size="sm"
        mode="radio"
        aria-label="Widget"
        value={id}
        onValueChange={(next) => {
          setId(next)
          setPlaying(false)
        }}
        options={Object.entries(widgets).map(([value, { label }]) => ({ value, label }))}
      />
      <div className="h-64 rounded-xl bg-foreground/[0.035]">
        <WidgetSketch surface={surface} parts={parts} active={playing} />
      </div>
      <Button type="button" size="sm" variant="outline" className="self-start" disabled={playing} onClick={() => setPlaying(true)}>
        <PlayIcon data-icon="inline-start" />
        Hareketi oynat
      </Button>
    </div>
  )
}
