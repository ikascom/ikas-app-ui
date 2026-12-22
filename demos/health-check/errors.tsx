"use client"

import * as React from "react"

import { Card, CardContent } from "@/components/ui/card"
import { HealthCheck } from "@/components/ikas/health-check"

import { result as lastResult } from "./_result"

export default function HealthCheckErrors() {
  const [result, setResult] = React.useState(lastResult)
  const [error, setError] = React.useState<string | undefined>("Mağaza bağlantısı koptu. Aşağıda dünkü sonuçlar duruyor.")
  const fixes = React.useRef(0)

  return (
    <Card className="w-full max-w-3xl">
      <CardContent>
        <HealthCheck
          result={result}
          error={error}
          onScan={async () => {
            await new Promise((resolve) => setTimeout(resolve, 1500))
            setError(undefined)
            setResult((current) => ({ ...current, scanned: "650 ürün, az önce" }))
          }}
          // Fails once, works the second time.
          onFix={async (issue) => {
            await new Promise((resolve) => setTimeout(resolve, 900))
            fixes.current += 1
            if (fixes.current === 1) throw new Error("Ürünler kaydedilemedi, hiçbiri değişmedi. Tekrar deneyin.")
            setResult((current) => ({ ...current, issues: current.issues.filter((item) => item.id !== issue.id) }))
          }}
        />
      </CardContent>
    </Card>
  )
}
