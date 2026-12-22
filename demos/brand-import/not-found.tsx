"use client"

import * as React from "react"

import type { BrandFont, BrandKit } from "@/lib/brand-kit"
import { BrandImport } from "@/components/ikas/brand-import"

const fonts: BrandFont[] = [
  { value: "sans", label: "Sade", family: "ui-sans-serif, system-ui, sans-serif" },
  { value: "rounded", label: "Yumuşak", family: "ui-rounded, 'Trebuchet MS', sans-serif" },
  { value: "serif", label: "Klasik", family: "Georgia, 'Times New Roman', serif" },
  { value: "mono", label: "Daktilo", family: "ui-monospace, 'Courier New', monospace" },
]

/** The theme's font is not one of ours, and no corner radius was found. */
const store: Partial<BrandKit> = { accent: "#b4532a", background: "#fbf6ef", text: "#2b211b", font: "temanin-fontu" }

/** Your app's own look for what the store does not give. */
const defaults: Partial<BrandKit> = { font: "serif", radius: 14 }

/** Two values are missing, and the merchant's text color is hard to read on the store's background. */
export default function BrandImportNotFound() {
  const [changes, setChanges] = React.useState<Partial<BrandKit>>({ text: "#c4a484" })
  return (
    <BrandImport
      className="w-full max-w-4xl"
      store={store}
      defaults={defaults}
      value={changes}
      onValueChange={setChanges}
      fonts={fonts}
      sources={{ accent: "Sepete ekle butonundan", background: "Ürün sayfasından", text: "Ürün açıklamasından" }}
    />
  )
}
