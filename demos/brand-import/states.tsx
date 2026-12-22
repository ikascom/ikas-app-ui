"use client"

import * as React from "react"

import type { BrandFont, BrandKit } from "@/lib/brand-kit"
import { BrandImport } from "@/components/ikas/brand-import"
import { SegmentedControl } from "@/components/ikas/segmented-control"

const fonts: BrandFont[] = [
  { value: "sans", label: "Sade", family: "ui-sans-serif, system-ui, sans-serif" },
  { value: "serif", label: "Klasik", family: "Georgia, 'Times New Roman', serif" },
]
const found: BrandKit = { accent: "#27408b", background: "#ffffff", text: "#1b2030", font: "sans", radius: 10 }

type View = "error" | "loading" | "ready"

/** Reading the store fails; the merchant's own accent stays. A retry works. */
export default function BrandImportStates() {
  const [view, setView] = React.useState<View>("error")
  const [retrying, setRetrying] = React.useState(false)
  const [changes, setChanges] = React.useState<Partial<BrandKit>>({ accent: "#7a2e4d" })
  const timer = React.useRef<ReturnType<typeof setTimeout>>(undefined)
  React.useEffect(() => () => clearTimeout(timer.current), [])

  function show(next: View) {
    clearTimeout(timer.current)
    setRetrying(false)
    setView(next)
  }

  function retry() {
    setRetrying(true)
    timer.current = setTimeout(() => show("ready"), 1200)
  }

  return (
    <div className="flex w-full max-w-4xl flex-col gap-4">
      <SegmentedControl
        size="sm"
        mode="radio"
        aria-label="Durum"
        value={view}
        onValueChange={show}
        options={[
          { value: "error", label: "Hata" },
          { value: "loading", label: "Yükleniyor" },
          { value: "ready", label: "Hazır" },
        ]}
      />
      <BrandImport
        store={view === "ready" ? found : {}}
        value={changes}
        onValueChange={setChanges}
        fonts={fonts}
        loading={view === "loading" || retrying}
        error={view === "error"}
        onRetry={retry}
      />
    </div>
  )
}
