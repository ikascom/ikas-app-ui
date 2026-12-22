"use client"

import * as React from "react"

import { Card, CardContent } from "@/components/ui/card"
import { PriorityResolver, type PriorityCart, type PriorityRule } from "@/components/ikas/priority-resolver"

const cart: PriorityCart = { id: "sample", label: "Örnek", description: "Toplamı 1.240 TL olan bir sepet", total: 1240 }

const rules: PriorityRule[] = [
  { id: "shipping", name: "1.500 TL üzerine 150 TL", mismatch: (cart) => (cart.total >= 1500 ? null : "Uymuyor: sepet 1.500 TL altında"), discount: () => 150 },
  { id: "season", name: "Sezon sonu %20", mismatch: () => null, discount: (_, left) => left * 0.2 },
  { id: "app", name: "1.000 TL üzerine 75 TL", mismatch: (cart) => (cart.total >= 1000 ? null : "Uymuyor: sepet 1.000 TL altında"), discount: () => 75 },
]

/** The app only supports "all together", so there is no switch. */
export default function PriorityResolverSinglePolicy() {
  const [order, setOrder] = React.useState(rules)

  return (
    <Card className="w-full max-w-xl">
      <CardContent>
        <PriorityResolver rules={order} onRulesChange={setOrder} carts={[cart]} policy="all" />
      </CardContent>
    </Card>
  )
}
