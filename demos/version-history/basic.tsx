"use client"

import * as React from "react"
import { toast } from "sonner"

import type { Campaign, CampaignBlock } from "@/lib/campaign-content"
import { CampaignPopup } from "@/components/ikas/campaign-popup"
import { FitBox } from "@/components/ikas/studio-kit"
import { VersionHistory, type HistoryVersion, type VersionChange } from "@/components/ikas/version-history"
import { palettes, sale } from "@/demos/campaign-popup/_campaigns"

type Design = Campaign & { palette: string }

/** The same campaign with other words and colors; every version is a full copy of the design. */
function design(palette: string, texts: { title: string; text: string; button?: string }, align: Campaign["align"] = "left"): Design {
  const blocks = sale.blocks.flatMap((block): CampaignBlock[] => {
    if (block.kind === "button" && !texts.button) return []
    const text = block.kind === "title" ? texts.title : block.kind === "text" ? texts.text : block.kind === "button" ? texts.button : undefined
    return [{ ...block, text: text ?? block.text }]
  })
  return { ...sale, palette, theme: palettes.find((item) => item.name === palette)?.theme ?? sale.theme, align, blocks }
}

const saved: HistoryVersion<Design>[] = [
  { id: "v4", time: "Bugün 14.20", by: "Derya K.", value: design("Orman", { title: "Sezon sonu: %40'a varan indirim", text: "Kapüşonlu, bere ve çantalar indirimli fiyatlarla satışta.", button: "İndirimdekileri görün" }) },
  { id: "v3", time: "Bugün 11.05", by: "Derya K.", published: true, value: design("Kobalt", { title: "%40'a varan sezon sonu indirimi", text: "Yazlıklar ve çantalar indirimde.", button: "İndirimdekileri görün" }) },
  { id: "v2", time: "Dün 17.48", by: "Kaan A.", value: design("Pembe", { title: "%40'a varan sezon sonu indirimi", text: "Yazlıklar ve çantalar indirimde.", button: "İnceleyin" }, "center") },
  { id: "v1", name: "İlk taslak", time: "Dün 16.10", by: "Kaan A.", value: design("Beyaz", { title: "Sezon sonu indirimi", text: "Yazlıklar indirimde." }) },
]

const textOf = (value: Design, kind: CampaignBlock["kind"]) => value.blocks.find((block) => block.kind === kind)?.text

/** Only what differs, in the merchant's words. */
function diff(current: Design, older: Design): VersionChange[] {
  const changes: VersionChange[] = [
    { id: "title", label: "Başlık", before: textOf(current, "title"), after: textOf(older, "title") },
    { id: "text", label: "Metin", before: textOf(current, "text"), after: textOf(older, "text") },
    { id: "button", label: textOf(older, "button") ? "Buton" : "Buton kalkar", before: textOf(current, "button"), after: textOf(older, "button") },
    { id: "color", label: "Renk", before: current.palette, after: older.palette },
    { id: "align", label: "Hizalama", before: current.align === "center" ? "Ortaya" : "Sola", after: older.align === "center" ? "Ortaya" : "Sola" },
  ]
  return changes.filter((change) => change.before !== change.after)
}

/** Earlier states of a popup campaign. Going back adds a version, so today's one is never lost. */
export default function VersionHistoryBasic() {
  const [versions, setVersions] = React.useState(saved)

  async function restore(version: HistoryVersion<Design>) {
    await new Promise((resolve) => setTimeout(resolve, 700))
    setVersions((all) => [{ id: `v${all.length + 1}`, time: "Şimdi", by: "Siz", value: version.value }, ...all])
    toast.success("Eski sürüm geri geldi")
  }

  return (
    <VersionHistory
      className="max-w-6xl"
      versions={versions}
      diff={diff}
      renderPreview={(campaign) => (
        <FitBox padding={14} className="size-full">
          <CampaignPopup campaign={campaign} />
        </FitBox>
      )}
      onRestore={restore}
    />
  )
}
