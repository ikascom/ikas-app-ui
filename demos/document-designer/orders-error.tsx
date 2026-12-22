"use client"

import * as React from "react"

import { DocumentDesigner, type DocumentOrder } from "@/components/ikas/document-designer"

import { design as saved, store, variables } from "./_orders"

/** The sample orders do not load at first; the settings work meanwhile. The retry finds that the store has no orders yet. */
export default function DocumentDesignerOrdersError() {
  const [design, setDesign] = React.useState(saved)
  const [state, setState] = React.useState<"loading" | "error" | "ready">("loading")
  const [orders] = React.useState<DocumentOrder[]>([])

  React.useEffect(() => {
    const timer = setTimeout(() => setState("error"), 1500)
    return () => clearTimeout(timer)
  }, [])

  return (
    <DocumentDesigner
      className="max-w-6xl"
      value={design}
      onValueChange={setDesign}
      orders={orders}
      store={store}
      variables={variables}
      loading={state === "loading"}
      error={state === "error"}
      onRetry={() => {
        setState("loading")
        setTimeout(() => setState("ready"), 1000)
      }}
    />
  )
}
