"use client"

import * as React from "react"

import { Card, CardContent } from "@/components/ui/card"
import { PriorityResolver, type PriorityCart, type PriorityPolicy, type PriorityRule } from "@/components/ikas/priority-resolver"

type Cart = PriorityCart & { items: number; firstOrder: boolean; coupon: boolean }

const carts: Cart[] = [
  { id: "new", label: "İlk sipariş", description: "2 ürün, ilk kez alışveriş yapıyor", total: 900, items: 2, firstOrder: true, coupon: false },
  { id: "big", label: "Büyük sepet", description: "4 ürün, HAFTA15 kodunu girmiş", total: 2400, items: 4, firstOrder: false, coupon: true },
  { id: "single", label: "Tek ürün", description: "1 ürün, daha önce sipariş vermiş", total: 450, items: 1, firstOrder: false, coupon: false },
]

const campaigns: PriorityRule<Cart>[] = [
  { id: "welcome", name: "İlk siparişe %10", mismatch: (cart) => (cart.firstOrder ? null : "Uymuyor: ilk siparişi değil"), discount: (_, left) => left * 0.1 },
  { id: "three", name: "3 al 2 öde", mismatch: (cart) => (cart.items >= 3 ? null : `Uymuyor: sepette ${cart.items} ürün var, 3 gerekiyor`), discount: (cart) => cart.total / cart.items },
  {
    id: "coupon",
    name: "HAFTA15 kodu",
    mismatch: (cart) => (!cart.coupon ? "Uymuyor: kod girilmemiş" : cart.total < 1000 ? "Uymuyor: sepet 1.000 TL altında" : null),
    discount: (_, left) => left * 0.15,
  },
  { id: "basket", name: "750 TL üzerine 100 TL", mismatch: (cart) => (cart.total >= 750 ? null : "Uymuyor: sepet 750 TL altında"), discount: () => 100 },
]

export default function PriorityResolverBasic() {
  const [rules, setRules] = React.useState(campaigns)
  const [policy, setPolicy] = React.useState<PriorityPolicy>("first")

  return (
    <Card className="w-full max-w-xl">
      <CardContent>
        <PriorityResolver rules={rules} onRulesChange={setRules} carts={carts} policy={policy} onPolicyChange={setPolicy} />
      </CardContent>
    </Card>
  )
}
