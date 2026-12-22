"use client"

import * as React from "react"
import { toast } from "sonner"

import { Card, CardContent } from "@/components/ui/card"
import { JobMonitor, type JobError, type JobPhase } from "@/components/ikas/job-monitor"

const errors: JobError[] = [
  { reason: "Satış fiyatı boş", fix: "Fiyat girip yeniden deneyin.", items: ["Seramik kupa", "Keten gömlek"], total: 12 },
  { reason: "Ürün silinmiş", fix: "Listeden çıkarabilirsiniz.", items: ["Eski sezon şapka"], total: 3 },
]

type Job = { phase: JobPhase; total: number; processed: number; failed: number }

export default function JobMonitorBasic() {
  const [job, setJob] = React.useState<Job>({ phase: "ready", total: 1240, processed: 0, failed: 0 })
  const running = job.phase === "running"

  // Stands in for asking your server how far the job is.
  React.useEffect(() => {
    if (!running) return
    const timer = setInterval(
      () =>
        setJob((current) => {
          if (current.phase !== "running") return current
          const processed = Math.min(current.total, current.processed + 20)
          return { ...current, phase: processed === current.total ? "done" : "running", processed, failed: Math.round((processed / current.total) * 15) }
        }),
      120
    )
    return () => clearInterval(timer)
  }, [running])

  return (
    <Card className="w-full max-w-xl">
      <CardContent>
        <JobMonitor
          title="Fiyatlara %10 ekleme"
          {...job}
          allowance={1000}
          secondsLeft={job.processed < 80 ? undefined : Math.round((job.total - job.processed) / 4)}
          errors={errors}
          onStart={async (count) => {
            await new Promise((resolve) => setTimeout(resolve, 500))
            // The first start sets the size of the job; after a stop it goes on with what is left.
            setJob((current) => ({ ...current, phase: "running", total: current.phase === "ready" ? count : current.total }))
          }}
          onStop={async () => {
            await new Promise((resolve) => setTimeout(resolve, 500))
            setJob((current) => ({ ...current, phase: "stopped" }))
          }}
          onRetry={async () => {
            await new Promise((resolve) => setTimeout(resolve, 900))
            setJob((current) => ({ ...current, failed: 0 }))
            toast.success("15 ürün daha tamamlandı")
          }}
          onUpgrade={() => toast("Planlar açılıyor")}
        />
      </CardContent>
    </Card>
  )
}
