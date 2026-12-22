"use client"

import * as React from "react"

import { Card, CardContent } from "@/components/ui/card"
import { HealthCheck, type HealthResult } from "@/components/ikas/health-check"

export default function HealthCheckFirstScan() {
  const [result, setResult] = React.useState<HealthResult | null>(null)

  return (
    <Card className="w-full max-w-3xl">
      <CardContent>
        <HealthCheck
          result={result}
          onScan={async () => {
            await new Promise((resolve) => setTimeout(resolve, 2500))
            setResult({ scanned: "58 ürün, az önce", issues: [], passed: ["başlık uzunluğu", "görsel açıklaması", "stok kodu", "kategori"] })
          }}
        />
      </CardContent>
    </Card>
  )
}
