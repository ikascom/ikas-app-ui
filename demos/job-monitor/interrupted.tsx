"use client"

import * as React from "react"

import { Card, CardContent } from "@/components/ui/card"
import { JobMonitor, type JobPhase } from "@/components/ikas/job-monitor"

export default function JobMonitorInterrupted() {
  const [job, setJob] = React.useState<{ phase: JobPhase; processed: number }>({ phase: "stopped", processed: 420 })
  const running = job.phase === "running"

  React.useEffect(() => {
    if (!running) return
    const timer = setInterval(
      () => setJob((current) => ({ phase: current.processed + 15 >= 650 ? "done" : "running", processed: Math.min(650, current.processed + 15) })),
      150
    )
    return () => clearInterval(timer)
  }, [running])

  return (
    <Card className="w-full max-w-xl">
      <CardContent>
        <JobMonitor
          title="Stokları güncelleme"
          {...job}
          total={650}
          error="Mağaza bağlantısı koptu. Güncellenen ürünler yeni haliyle duruyor."
          onStart={async () => {
            await new Promise((resolve) => setTimeout(resolve, 700))
            setJob((current) => ({ ...current, phase: "running" }))
          }}
        />
      </CardContent>
    </Card>
  )
}
