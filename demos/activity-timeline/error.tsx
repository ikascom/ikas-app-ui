"use client"

import * as React from "react"

import { Card, CardContent } from "@/components/ui/card"
import { ActivityTimeline, type ActivityEvent } from "@/components/ikas/activity-timeline"

const events: ActivityEvent[] = [
  { id: "b1", day: "Bugün", time: "10:42", status: "success", title: "Stoklar eşitlendi", actor: "Otomatik eşitleme" },
  { id: "b2", day: "Bugün", time: "09:15", status: "success", title: "38 ürünün fiyatı değişti", actor: "Selin Arslan" },
  { id: "b3", day: "Dün", time: "18:30", status: "warning", title: "3 ürün atlandı", actor: "Otomatik eşitleme" },
]

export default function ActivityTimelineError() {
  const [state, setState] = React.useState<"failed" | "loading" | "ready">("failed")

  function retry() {
    setState("loading")
    setTimeout(() => setState("ready"), 1200)
  }

  return (
    <Card className="w-full max-w-lg">
      <CardContent>
        <ActivityTimeline events={state === "ready" ? events : []} loading={state === "loading"} error={state === "failed"} onRetry={retry} />
      </CardContent>
    </Card>
  )
}
