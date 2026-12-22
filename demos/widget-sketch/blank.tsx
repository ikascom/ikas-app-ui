"use client"

import * as React from "react"
import { toast } from "sonner"

import { BlankSketch } from "@/components/ikas/widget-sketch"

export default function WidgetSketchBlank() {
  const [active, setActive] = React.useState(false)

  return (
    <button
      type="button"
      className="group flex w-full max-w-80 flex-col gap-2.5 text-left text-sm font-medium outline-none"
      onPointerEnter={() => setActive(true)}
      onPointerLeave={() => setActive(false)}
      onFocus={() => setActive(true)}
      onBlur={() => setActive(false)}
      onClick={() => toast("Boş popup açılıyor")}
    >
      <span className="block h-52 w-full rounded-xl bg-foreground/[0.035] group-focus-visible:ring-3 group-focus-visible:ring-ring/40">
        <BlankSketch active={active} />
      </span>
      <span className="px-1">Boş popup</span>
    </button>
  )
}
