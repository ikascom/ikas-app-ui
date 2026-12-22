"use client"

import * as React from "react"
import { ArrowLeftIcon } from "lucide-react"
import { toast } from "sonner"

import { blankCampaign, checkCampaign, type Campaign } from "@/lib/campaign-content"
import { Button } from "@/components/ui/button"
import { CampaignPopup } from "@/components/ikas/campaign-popup"
import { CampaignStudio } from "@/components/ikas/campaign-studio"
import { FitBox } from "@/components/ikas/studio-kit"
import { campaigns, cart, fonts, links, now, palettes } from "@/demos/campaign-popup/_campaigns"

/** Pick a design, make it yours. The app keeps the campaign here, so it can decide when it may go live. */
export default function CampaignStudioTemplates() {
  const [campaign, setCampaign] = React.useState<Campaign | null>(null)

  if (campaign) {
    const problem = checkCampaign(campaign, now).find((check) => check.blocking && !check.ok)
    return (
      <div className="flex w-full max-w-6xl flex-col gap-3">
        <Button type="button" variant="ghost" size="sm" className="self-start" onClick={() => setCampaign(null)}>
          <ArrowLeftIcon data-icon="inline-start" />
          Tasarımlar
        </Button>
        <CampaignStudio
          value={campaign}
          onValueChange={setCampaign}
          palettes={palettes}
          fonts={fonts}
          links={links}
          products={cart}
          now={now}
          newBlocks={{ coupon: { text: "OCAK10" } }}
          actions={
            <Button type="button" size="sm" onClick={() => (problem ? toast.warning(problem.text) : toast.success("Kampanya yayında"))}>
              Yayınla
            </Button>
          }
        />
      </div>
    )
  }

  return (
    <div className="grid w-full max-w-4xl gap-5 sm:grid-cols-2">
      {campaigns.map((item) => (
        <button key={item.id} type="button" onClick={() => setCampaign(item)} className="group flex flex-col gap-2.5 rounded-xl text-left text-sm font-medium outline-none focus-visible:ring-3 focus-visible:ring-ring/30">
          <FitBox aria-hidden padding={24} className="h-72 w-full rounded-xl border bg-muted transition-colors group-hover:border-border-strong">
            <CampaignPopup campaign={item} products={cart} now={now} />
          </FitBox>
          {item.name}
        </button>
      ))}
      <Button type="button" variant="outline" className="justify-self-start" onClick={() => setCampaign({ ...blankCampaign, id: "bos" })}>
        Boş başla
      </Button>
    </div>
  )
}
