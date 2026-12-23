"use client"

import * as React from "react"

import { VersionHistory, type HistoryVersion } from "@/components/ikas/version-history"

/** The versions cannot be loaded at first; the retry shows the placeholder and ends with an empty history. */
export default function VersionHistoryLoading() {
  const [state, setState] = React.useState<"loading" | "error" | "ready">("loading")
  const [versions] = React.useState<HistoryVersion<string>[]>([])

  React.useEffect(() => {
    const timer = setTimeout(() => setState("error"), 1800)
    return () => clearTimeout(timer)
  }, [])

  return (
    <VersionHistory
      className="max-w-6xl"
      versions={versions}
      loading={state === "loading"}
      error={state === "error"}
      onRetry={() => {
        setState("loading")
        setTimeout(() => setState("ready"), 1200)
      }}
      diff={() => []}
      onRestore={() => {}}
      renderPreview={(text) => text}
    />
  )
}
