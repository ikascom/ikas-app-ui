import { Card, CardContent } from "@/components/ui/card"
import { ProfitBreakdown } from "@/components/ikas/profit-breakdown"

/** The costs are longer than the revenue: a mark shows where the money ran out, and the cost that grew stands out. */
export default function ProfitBreakdownLoss() {
  return (
    <Card className="w-full max-w-2xl">
      <CardContent>
        <ProfitBreakdown
          revenue={184200}
          costs={[
            { id: "goods", label: "Ürün maliyeti", amount: 81300, before: 44 },
            { id: "shipping", label: "Kargo", amount: 23950, before: 12 },
            { id: "fees", label: "Komisyon", amount: 16580, before: 9 },
            { id: "ads", label: "Reklam", amount: 82400, before: 17 },
            { id: "returns", label: "İade", amount: 7400, before: 5 },
          ]}
        />
      </CardContent>
    </Card>
  )
}
