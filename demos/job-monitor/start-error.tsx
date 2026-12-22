"use client"

import * as React from "react"

import { Card, CardContent } from "@/components/ui/card"
import { JobMonitor, type JobPhase } from "@/components/ikas/job-monitor"

export default function JobMonitorStartError() {
  const [phase, setPhase] = React.useState<JobPhase>("ready")
  const [processed, setProcessed] = React.useState(0)
  const attempts = React.useRef(0)

  React.useEffect(() => {
    if (phase !== "running") return
    const timer = setInterval(() => setProcessed((value) => Math.min(312, value + 4)), 150)
    return () => clearInterval(timer)
  }, [phase])
  if (phase === "running" && processed === 312) setPhase("done")

  return (
    <Card className="w-full max-w-xl">
      <CardContent>
        <JobMonitor
          title="Açıklamaları çevirme"
          phase={phase}
          total={312}
          processed={processed}
          // Fails once, works the second time.
          onStart={async () => {
            await new Promise((resolve) => setTimeout(resolve, 900))
            attempts.current += 1
            if (attempts.current === 1) throw new Error("Şu an başka bir toplu iş sürüyor. O bitince tekrar deneyin.")
            setPhase("running")
          }}
          onStop={async () => {
            await new Promise((resolve) => setTimeout(resolve, 500))
            setPhase("stopped")
          }}
        />
      </CardContent>
    </Card>
  )
}
