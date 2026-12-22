"use client"

import * as React from "react"
import { toast } from "sonner"

import { Card, CardContent } from "@/components/ui/card"
import { PlanUsage, type PlanCycle } from "@/components/ikas/plan-usage"

import { atLimit, getDueToday, plans } from "./_plans"

export default function PlanUsageBasic() {
  const [current, setCurrent] = React.useState<{ id: string; cycle: PlanCycle }>({ id: "start", cycle: "monthly" })
  const [scheduled, setScheduled] = React.useState<string>()

  return (
    <Card className="w-full max-w-4xl">
      <CardContent>
        <PlanUsage
          unit="e-posta"
          used={904}
          // On a larger plan this pace no longer reaches the limit.
          runsOut={current.id === "start" ? "26 Aralık'ta" : undefined}
          resets="1 Ocak'ta"
          atLimit={atLimit}
          plans={plans.map((plan) =>
            plan.id === "start" && current.id === "growth" ? { ...plan, blocked: "Bu planda 2 akış olabiliyor, sizde 4 var. Önce ikisini kapatın." } : plan
          )}
          currentPlanId={current.id}
          currentCycle={current.cycle}
          scheduledPlanId={scheduled}
          getDueToday={getDueToday}
          onPlanChange={async (plan, cycle) => {
            await new Promise((resolve) => setTimeout(resolve, 900))
            const index = (id: string) => plans.findIndex((item) => item.id === id)
            if (index(plan.id) < index(current.id)) {
              // A smaller plan starts at the renewal: what is paid for stays.
              setScheduled(plan.id)
              toast.success(`${plan.name} planı 1 Ocak'ta başlar`)
              return
            }
            setScheduled(undefined)
            setCurrent({ id: plan.id, cycle })
            toast.success(plan.id === current.id ? `${plan.name} planınız sürüyor` : `${plan.name} planına geçtiniz`)
          }}
          labels={{ yearly: "Yıllık, 2 ay bizden" }}
        />
      </CardContent>
    </Card>
  )
}
