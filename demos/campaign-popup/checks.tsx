"use client"

import { CheckIcon, OctagonAlertIcon, TriangleAlertIcon } from "lucide-react"
import { toast } from "sonner"

import { checkCampaign, type Campaign } from "@/lib/campaign-content"
import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from "@/components/ui/card"
import { CampaignPopup } from "@/components/ikas/campaign-popup"
import { FitBox } from "@/components/ikas/studio-kit"
import { now, weekend } from "@/demos/campaign-popup/_campaigns"

// A discount without its terms, a button that goes nowhere and a yellow that is hard to read.
const campaign: Campaign = {
  ...weekend,
  theme: { background: "#ffffff", text: "#c9a227", accent: "#18181b" },
  blocks: weekend.blocks.filter((block) => block.kind !== "note").map((block) => (block.kind === "button" ? { ...block, link: undefined } : block)),
}

export default function CampaignPopupChecks() {
  const checks = checkCampaign(campaign, now)
  const blocked = checks.some((check) => check.blocking && !check.ok)

  return (
    <div className="grid w-full max-w-4xl items-start gap-5 md:grid-cols-2">
      <FitBox role="img" aria-label={`${campaign.name} önizlemesi`} className="h-96 rounded-xl border bg-muted">
        <CampaignPopup campaign={campaign} now={now} />
      </FitBox>
      <Card>
        <CardHeader>
          <CardTitle>Yayınlamadan önce</CardTitle>
        </CardHeader>
        <CardContent>
          <ul className="flex flex-col gap-2.5 text-sm">
            {checks.map((check) => (
              <li key={check.id} className={cn("flex items-start gap-2.5", check.ok ? "text-muted-foreground" : check.blocking ? "text-danger-subtle-foreground" : "text-warning-subtle-foreground")}>
                {check.ok ? <CheckIcon aria-hidden className="mt-0.5 size-4 shrink-0 text-success" /> : check.blocking ? <OctagonAlertIcon aria-label="Yayını durdurur" className="mt-0.5 size-4 shrink-0" /> : <TriangleAlertIcon aria-label="Uyarı" className="mt-0.5 size-4 shrink-0" />}
                {check.text}
              </li>
            ))}
          </ul>
        </CardContent>
        <CardFooter className="flex-col items-start gap-2">
          <Button type="button" disabled={blocked} onClick={() => toast.success("Kampanya yayında")}>
            Yayınla
          </Button>
          {blocked && <p className="text-[13px] text-muted-foreground">Kırmızı satırlar düzelince yayınlayabilirsiniz.</p>}
        </CardFooter>
      </Card>
    </div>
  )
}
