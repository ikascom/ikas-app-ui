"use client"

import * as React from "react"

import { Card, CardContent } from "@/components/ui/card"
import { JobMonitor, type JobError } from "@/components/ikas/job-monitor"

const errors: JobError[] = [
  { reason: "Satış fiyatı boş", fix: "Fiyat girip yeniden deneyin.", items: ["Seramik kupa", "Keten gömlek"], total: 12 },
  { reason: "Ürün silinmiş", fix: "Listeden çıkarabilirsiniz.", items: ["Eski sezon şapka"], total: 3 },
]

export default function JobMonitorPartialFailure() {
  const [left, setLeft] = React.useState(errors)
  const attempts = React.useRef(0)
  const failed = left.reduce((sum, error) => sum + (error.total ?? error.items.length), 0)

  return (
    <Card className="w-full max-w-xl">
      <CardContent>
        <JobMonitor
          title="Fiyatlara %10 ekleme"
          phase="done"
          total={1000}
          processed={1000}
          failed={failed}
          errors={left}
          onStart={() => Promise.resolve()}
          // The request fails once; the second time the missing prices are in.
          onRetry={async () => {
            await new Promise((resolve) => setTimeout(resolve, 900))
            attempts.current += 1
            if (attempts.current === 1) throw new Error("Sunucu yanıt vermedi, hiçbir ürün değişmedi. Biraz sonra tekrar deneyin.")
            setLeft((current) => current.filter((error) => error.reason !== "Satış fiyatı boş"))
          }}
        />
      </CardContent>
    </Card>
  )
}
