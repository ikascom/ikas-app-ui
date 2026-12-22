"use client"

import * as React from "react"

import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { PlanUsage } from "@/components/ikas/plan-usage"

import { atLimit, plans } from "./_plans"

export default function PlanUsageLoading() {
  const [loading, setLoading] = React.useState(true)

  return (
    <div className="flex w-full max-w-4xl flex-col items-center gap-4">
      <Card className="w-full">
        <CardContent>
          <PlanUsage
            loading={loading}
            unit="e-posta"
            used={412}
            resets="1 Ocak'ta"
            atLimit={atLimit}
            plans={plans}
            currentPlanId="start"
            onPlanChange={() => new Promise((resolve) => setTimeout(resolve, 900))}
          />
        </CardContent>
      </Card>
      <Button type="button" variant="outline" size="sm" onClick={() => setLoading(!loading)}>
        {loading ? "Yüklenmiş hali" : "Yüklenirken"}
      </Button>
    </div>
  )
}
