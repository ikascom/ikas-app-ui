"use client"

import * as React from "react"
import { toast } from "sonner"

import { Card, CardContent } from "@/components/ui/card"
import { HealthCheck } from "@/components/ikas/health-check"

import { result as firstResult } from "./_result"

/** What a solved issue is called among the checks without a problem. */
const checkNames: Record<string, string> = { alt: "görsel açıklaması", price: "indirimli fiyat" }

export default function HealthCheckBasic() {
  const [result, setResult] = React.useState(firstResult)

  return (
    <Card className="w-full max-w-3xl">
      <CardContent>
        <HealthCheck
          result={result}
          onScan={async () => {
            await new Promise((resolve) => setTimeout(resolve, 1800))
            setResult((current) => ({ ...current, scanned: "650 ürün, az önce" }))
          }}
          onFix={async (issue) => {
            await new Promise((resolve) => setTimeout(resolve, 1000))
            setResult((current) => ({
              ...current,
              issues: current.issues.filter((item) => item.id !== issue.id),
              passed: [checkNames[issue.id] ?? issue.title, ...(current.passed ?? [])],
            }))
            toast.success(`${issue.total ?? issue.affected?.length ?? 0} ürün düzeltildi`)
          }}
        />
      </CardContent>
    </Card>
  )
}
