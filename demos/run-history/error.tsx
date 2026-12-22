"use client"

import * as React from "react"

import { Card } from "@/components/ui/card"
import { RunHistory } from "@/components/ikas/run-history"

/** Loading fails once; the retry finds an automation that nobody has gone through yet. */
export default function RunHistoryError() {
  const [state, setState] = React.useState<"error" | "loading" | "empty">("error")

  function retry() {
    setState("loading")
    setTimeout(() => setState("empty"), 1200)
  }

  return (
    <Card className="h-72 w-full max-w-md gap-0 overflow-hidden py-0">
      <RunHistory className="flex-1" runs={[]} stepsOf={() => []} loading={state === "loading"} error={state === "error"} onRetry={retry} />
    </Card>
  )
}
