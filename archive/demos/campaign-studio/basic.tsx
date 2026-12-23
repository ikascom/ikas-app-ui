"use client"

import { toast } from "sonner"

import { CampaignStudio } from "@/components/ikas/campaign-studio"
import { cart, fonts, links, now, palettes, sale } from "@/demos/campaign-popup/_campaigns"

export default function CampaignStudioBasic() {
  // In your app: send the campaign to your server, which checks it again before it goes live.
  async function save() {
    await new Promise((resolve) => setTimeout(resolve, 900))
    toast.success("Kampanya kaydedildi")
  }

  return <CampaignStudio defaultValue={sale} onSave={save} palettes={palettes} fonts={fonts} links={links} products={cart} now={now} className="max-w-6xl" />
}
