"use client"

import * as React from "react"
import { toast } from "sonner"

import { Card, CardContent } from "@/components/ui/card"
import { FirstSync } from "@/components/ikas/first-sync"

export default function FirstSyncFailedSource() {
  const [recovered, setRecovered] = React.useState(false)
  const attempts = React.useRef(0)

  return (
    <Card className="w-full max-w-2xl">
      <CardContent>
        <FirstSync
          phase="done"
          sources={[
            { id: "products", label: "ürün", description: "Önerilerde göstermek için", done: 650, total: 650 },
            { id: "customers", label: "müşteri", description: "Kime gösterileceğini seçmek için", done: 2140, total: 2140 },
            {
              id: "orders",
              label: "sipariş",
              description: "Satışa etkisini ölçmek için",
              done: recovered ? 3480 : 0,
              total: 3480,
              problem: recovered ? undefined : { message: "Bağlantı koptu, siparişler okunamadı." },
            },
          ]}
          onStart={() => undefined}
          // Fails once, works the second time.
          onFixSource={async () => {
            await new Promise((resolve) => setTimeout(resolve, 900))
            attempts.current += 1
            if (attempts.current === 1) throw new Error("Yine okunamadı. Birkaç dakika sonra tekrar deneyin.")
            setRecovered(true)
          }}
          result={{
            title: recovered ? "Mağazanız hazır" : "Mağazanız kısmen hazır",
            description: recovered ? "650 ürün, 2.140 müşteri ve 3.480 sipariş geldi." : "Ürünler ve müşteriler geldi. Siparişler gelene kadar satış etkisi ölçülemez.",
            action: "İlk widget'ı kurun",
          }}
          onContinue={() => toast("Widget galerisi açılıyor")}
        />
      </CardContent>
    </Card>
  )
}
