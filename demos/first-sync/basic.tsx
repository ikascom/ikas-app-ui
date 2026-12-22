"use client"

import * as React from "react"
import { toast } from "sonner"

import { Card, CardContent } from "@/components/ui/card"
import { FirstSync, type FirstSyncProps, type SyncTask } from "@/components/ikas/first-sync"

const totals = { products: 650, customers: 2140, orders: 3480 }

const initialTasks: SyncTask[] = [
  { id: "look", title: "Görünümü onaylayın", description: "Rengi ve yazı tipini temanızdan aldık.", action: "Görünüme bak" },
  { id: "sender", title: "Gönderen adını yazın", description: "E-postalarınız bu adla gider.", action: "Adı yaz" },
]

export default function FirstSyncBasic() {
  const [phase, setPhase] = React.useState<FirstSyncProps["phase"]>("ready")
  const [tick, setTick] = React.useState(0)
  /** Set once the merchant gives the missing permission; orders are read from then on. */
  const [allowedAt, setAllowedAt] = React.useState<number | null>(null)
  const [tasks, setTasks] = React.useState(initialTasks)
  const [notify, setNotify] = React.useState(true)

  // Stands in for asking your server how far the sync is.
  React.useEffect(() => {
    if (phase !== "running") return
    const timer = setInterval(() => setTick((value) => value + 1), 300)
    return () => clearInterval(timer)
  }, [phase])

  const read = (total: number, from: number, length: number) => Math.round(total * Math.min(1, Math.max(0, (tick - from) / length)))
  const orders = allowedAt === null ? 0 : read(totals.orders, allowedAt, 12)
  // A source that can't be read does not hold up the rest.
  const finished = tick >= 24 && (allowedAt === null || orders === totals.orders)
  if (phase === "running" && finished) setPhase("done")

  return (
    <Card className="w-full max-w-2xl">
      <CardContent>
        <FirstSync
          phase={phase}
          sources={[
            { id: "products", label: "ürün", description: "Widget'larda göstermek için", done: read(totals.products, 0, 9), total: totals.products },
            { id: "customers", label: "müşteri", description: "Kampanyayı kimin göreceğini seçmek için", done: read(totals.customers, 6, 18), total: totals.customers },
            {
              id: "orders",
              label: "sipariş",
              description: "Kampanyanın satışa etkisini ölçmek için",
              done: orders,
              total: totals.orders,
              problem: allowedAt === null ? { message: "Okuma izni verilmemiş", action: "İzin ver" } : undefined,
            },
          ]}
          minutesLeft={tick < 5 ? undefined : Math.max(1, 4 - Math.floor(tick / 8))}
          onStart={async () => {
            await new Promise((resolve) => setTimeout(resolve, 500))
            setPhase("running")
          }}
          onFixSource={async () => {
            await new Promise((resolve) => setTimeout(resolve, 500))
            setAllowedAt(tick)
            setPhase("running")
          }}
          tasks={tasks}
          onTask={(task) => setTasks((list) => list.map((item) => (item.id === task.id ? { ...item, done: true } : item)))}
          notify={notify}
          onNotifyChange={setNotify}
          result={{
            title: "Mağazanız hazır",
            description:
              allowedAt === null
                ? "650 ürün geldi. Siparişler okunmadığı için satış etkisi ölçülemez, izni sonra da verebilirsiniz."
                : "650 ürün geldi. 41 tanesinin görseli yok, widget'larda görünmezler.",
            action: "İlk widget'ı kurun",
          }}
          onContinue={() => toast("Widget galerisi açılıyor")}
        />
      </CardContent>
    </Card>
  )
}
