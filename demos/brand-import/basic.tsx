"use client"

import * as React from "react"

import type { BrandFont, BrandKit } from "@/lib/brand-kit"
import { BrandImport } from "@/components/ikas/brand-import"

const fonts: BrandFont[] = [
  { value: "sans", label: "Sade", family: "ui-sans-serif, system-ui, sans-serif" },
  { value: "serif", label: "Klasik", family: "Georgia, 'Times New Roman', serif" },
]

/** What your server read from the store's theme. The colors are the store's data. */
const store: BrandKit = { accent: "#1c5239", background: "#ffffff", text: "#1d2420", font: "sans", radius: 6 }

const sources = {
  accent: "Sepete ekle butonundan",
  background: "Ürün sayfasından",
  text: "Ürün açıklamasından",
  font: "Başlıklardan",
  radius: "Butonlardan",
}

/** Everything follows the store until the merchant changes it. Only the changes are kept. */
export default function BrandImportBasic() {
  const [changes, setChanges] = React.useState<Partial<BrandKit>>({})
  return <BrandImport className="w-full max-w-4xl" store={store} value={changes} onValueChange={setChanges} fonts={fonts} sources={sources} />
}
