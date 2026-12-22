import { describeRules, type DisplayRulesValue } from "@/lib/visitor-rules"
import { Badge } from "@/components/ui/badge"
import { Card } from "@/components/ui/card"

const bars: { id: string; name: string; live: boolean; rules: DisplayRulesValue }[] = [
  { id: "a", name: "Ücretsiz kargo çubuğu", live: true, rules: { trigger: "instant", seconds: 5, depth: 50, audience: "all", frequency: "always", device: "all" } },
  { id: "b", name: "Hoş geldin kuponu", live: true, rules: { trigger: "delay", seconds: 8, depth: 50, audience: "new", frequency: "once", device: "all" } },
  { id: "c", name: "Yarım kalan sepet", live: false, rules: { trigger: "exit", seconds: 5, depth: 50, audience: "returning", frequency: "daily", device: "mobile" } },
]

/** The same sentence on a list. `describeRules` has no React in it, so a page rendered on the server can use it. */
export default function DisplayRulesList() {
  return (
    <Card className="w-full max-w-xl gap-0 py-0">
      <ul className="divide-y">
        {bars.map((bar) => (
          <li key={bar.id} className="flex items-start justify-between gap-4 px-4 py-3.5">
            <div className="flex min-w-0 flex-col gap-0.5">
              <span className="text-sm font-medium">{bar.name}</span>
              <span className="text-[13px] text-pretty text-muted-foreground">{describeRules(bar.rules)}</span>
            </div>
            <Badge status={bar.live ? "success" : "neutral"} dot={bar.live}>
              {bar.live ? "Yayında" : "Taslak"}
            </Badge>
          </li>
        ))}
      </ul>
    </Card>
  )
}
