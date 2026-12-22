"use client"

import * as React from "react"
import { toast } from "sonner"

import { Card, CardContent } from "@/components/ui/card"
import { PlanUsage } from "@/components/ikas/plan-usage"

import { atLimit, getDueToday, plans } from "./_plans"

export default function PlanUsageFull() {
  const [currentId, setCurrentId] = React.useState("start")
  const attempts = React.useRef(0)

  return (
    <Card className="w-full max-w-4xl">
      <CardContent>
        <PlanUsage
          unit="e-posta"
          used={1000}
          resets="1 Ocak'ta"
          atLimit={atLimit}
          plans={plans.map((plan) => ({ ...plan, yearlyPrice: undefined }))}
          currentPlanId={currentId}
          getDueToday={getDueToday}
          // Fails once, works the second time.
          onPlanChange={async (plan) => {
            await new Promise((resolve) => setTimeout(resolve, 900))
            attempts.current += 1
            if (attempts.current === 1) throw new Error("Ödeme alınamadı, planınız değişmedi. Kartınızı kontrol edip tekrar deneyin.")
            setCurrentId(plan.id)
            toast.success(`${plan.name} planına geçtiniz`)
          }}
        />
      </CardContent>
    </Card>
  )
}
