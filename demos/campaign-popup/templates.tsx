import { describeRules } from "@/lib/visitor-rules"
import { CampaignPopup } from "@/components/ikas/campaign-popup"
import { FitBox } from "@/components/ikas/studio-kit"
import { campaigns, cart, now } from "@/demos/campaign-popup/_campaigns"

/** Real designs in small: `FitBox` scales each one to its tile. */
export default function CampaignPopupTemplates() {
  return (
    <ul className="grid w-full max-w-4xl gap-x-5 gap-y-6 sm:grid-cols-2">
      {campaigns.map((campaign) => (
        <li key={campaign.id} className="flex flex-col gap-3">
          <FitBox role="img" aria-label={`${campaign.name} önizlemesi`} padding={24} className="h-80 rounded-xl border bg-muted">
            <CampaignPopup campaign={campaign} products={cart} now={now} />
          </FitBox>
          <div className="flex flex-col gap-0.5">
            <span className="text-sm font-medium">{campaign.name}</span>
            <span className="text-[13px] text-pretty text-muted-foreground">{describeRules(campaign.rules)}</span>
          </div>
        </li>
      ))}
    </ul>
  )
}
