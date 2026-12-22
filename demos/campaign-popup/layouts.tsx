"use client"

import * as React from "react"

import { type Campaign, type CampaignBlock, type CampaignLayout } from "@/lib/campaign-content"
import { CampaignPopup } from "@/components/ikas/campaign-popup"
import { SegmentedControl } from "@/components/ikas/segmented-control"
import { FitBox } from "@/components/ikas/studio-kit"
import { palettes } from "@/demos/campaign-popup/_campaigns"
import { photos } from "@/demos/_photos"

const campaign: Pick<Campaign, "blocks" | "theme" | "radius" | "width"> = {
  theme: palettes[0].theme,
  radius: 14,
  width: 380,
  blocks: [
    // `image` holds the address of the picture. Without it a plain area keeps its place.
    { id: "a", kind: "image", text: "Yeşil tepelerde üç siyah valiz", size: 240, image: photos.travel },
    { id: "b", kind: "title", text: "Yeni sezon valizleri geldi", size: 32 },
    { id: "c", kind: "text", text: "Üç boy, sessiz tekerlek, iki yıl garanti.", size: 15 },
    { id: "d", kind: "button", text: "Valizleri görün", size: 15, link: "/yeni-gelenler" },
  ],
}

/** Text stands on this one, so the top of the picture is calm and bright. */
const tall: CampaignBlock = { ...campaign.blocks[0], size: 520, image: photos.travelTall }

/** The four places a picture can take. On a phone “yan yana” becomes “kapak”. */
export default function CampaignPopupLayouts() {
  const [layout, setLayout] = React.useState<CampaignLayout>("side")
  const [device, setDevice] = React.useState<"desktop" | "mobile">("desktop")

  return (
    <div className="flex w-full max-w-4xl flex-col gap-4">
      <div className="flex flex-wrap justify-between gap-2">
        <SegmentedControl
          size="sm"
          mode="radio"
          aria-label="Düzen"
          value={layout}
          onValueChange={setLayout}
          options={[
            { value: "stack", label: "Üst üste" },
            { value: "cover", label: "Kapak" },
            { value: "full", label: "Tam görsel" },
            { value: "side", label: "Yan yana" },
          ]}
        />
        <SegmentedControl
          size="sm"
          mode="radio"
          aria-label="Cihaz"
          value={device}
          onValueChange={setDevice}
          options={[
            { value: "desktop", label: "Bilgisayar" },
            { value: "mobile", label: "Telefon" },
          ]}
        />
      </div>
      <FitBox className="h-[30rem] rounded-xl border bg-muted">
        <CampaignPopup campaign={{ ...campaign, layout, ...(layout === "full" && { blocks: [tall, ...campaign.blocks.slice(1)] }) }} compact={device === "mobile"} />
      </FitBox>
    </div>
  )
}
