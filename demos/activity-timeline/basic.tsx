"use client"

import * as React from "react"
import { toast } from "sonner"

import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { ActivityTimeline, type ActivityEvent } from "@/components/ikas/activity-timeline"
import { SegmentedControl } from "@/components/ikas/segmented-control"

const events: ActivityEvent[] = [
  {
    id: "e1",
    day: "Bugün",
    time: "10:42",
    status: "danger",
    title: "Stok güncellenemedi",
    actor: "Otomatik eşitleme",
    count: 12,
    detail: (
      <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2">
        <span>Hizmet yanıt vermedi. Son deneme 10:42, sıradaki 10:57.</span>
        <Button variant="outline" size="xs" onClick={() => toast("Yeniden deneniyor")}>
          Şimdi dene
        </Button>
      </div>
    ),
  },
  { id: "e2", day: "Bugün", time: "09:15", status: "success", title: "38 ürünün fiyatı değişti", actor: "Selin Arslan", detail: "Toplu güncelleme: tüm fiyatlara %10 eklendi." },
  { id: "e3", day: "Bugün", time: "09:02", status: "neutral", title: "Fiyat listesi yüklendi", actor: "Selin Arslan" },
  { id: "e4", day: "Dün", time: "18:30", status: "warning", title: "3 ürün barkodsuz olduğu için atlandı", actor: "Otomatik eşitleme", detail: "Basic oversize tişört, Seramik kupa, Deri kayışlı saat." },
  { id: "e5", day: "Dün", time: "14:08", status: "info", title: "Bağlantı ayarı değişti", actor: "Burak Şahin" },
]
const problems = events.filter((event) => event.status === "danger" || event.status === "warning")

export default function ActivityTimelineBasic() {
  const [filter, setFilter] = React.useState<"all" | "problems">("all")

  return (
    <Card className="w-full max-w-lg">
      <CardContent className="flex flex-col gap-4">
        <SegmentedControl
          size="sm"
          mode="radio"
          aria-label="Kayıtları süz"
          value={filter}
          onValueChange={setFilter}
          options={[
            { value: "all", label: "Tümü" },
            { value: "problems", label: "Sorunlar", badge: problems.length },
          ]}
        />
        <ActivityTimeline events={filter === "all" ? events : problems} />
      </CardContent>
    </Card>
  )
}
