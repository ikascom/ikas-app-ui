"use client"

import * as React from "react"

import { Card, CardContent } from "@/components/ui/card"
import { ActivityTimeline, type ActivityEvent } from "@/components/ikas/activity-timeline"

const first: ActivityEvent[] = [
  { id: "a1", day: "Bugün", time: "11:20", status: "success", title: "Kampanya yayına alındı", actor: "Selin Arslan" },
  { id: "a2", day: "Bugün", time: "10:05", status: "neutral", title: "Kampanya taslağı kaydedildi", actor: "Selin Arslan" },
  { id: "a3", day: "Dün", time: "16:48", status: "success", title: "214 kupon oluşturuldu", actor: "Kampanya kurucusu" },
]
const older: ActivityEvent[] = [
  { id: "a4", day: "Dün", time: "09:30", status: "info", title: "Kupon süresi 7 güne çıkarıldı", actor: "Burak Şahin", detail: "Önce: 3 gün. Sonra: 7 gün." },
  { id: "a5", day: "20 Aralık", time: "17:12", status: "neutral", title: "Uygulama kuruldu", actor: "Burak Şahin" },
]

export default function ActivityTimelineLoadMore() {
  const [events, setEvents] = React.useState(first)
  const tries = React.useRef(0)

  // Stands in for your server: the first try fails, the second one brings the last page.
  async function loadOlder() {
    await new Promise((resolve) => setTimeout(resolve, 800))
    tries.current += 1
    if (tries.current === 1) throw new Error("Eski kayıtlar yüklenemedi. Bağlantınızı kontrol edip yeniden deneyin.")
    setEvents([...first, ...older])
  }

  return (
    <Card className="w-full max-w-lg">
      <CardContent>
        <ActivityTimeline events={events} onLoadMore={events.length === first.length ? loadOlder : undefined} />
      </CardContent>
    </Card>
  )
}
