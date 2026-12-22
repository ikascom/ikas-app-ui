"use client"

import * as React from "react"

import { DataViewer, type DataFile } from "@/components/ikas/data-viewer"

const file: DataFile = { kind: "csv", name: "stok-listesi.csv", text: "Stok kodu;Adet\nTDR-1001;24\nTDR-1002;130\nTDR-1003;12\n" }

/** The download fails the first time; "Tekrar dene" loads it. */
export default function DataViewerRequestError() {
  const [state, setState] = React.useState<"loading" | "failed" | "ready">("failed")

  async function load() {
    setState("loading")
    await new Promise((resolve) => setTimeout(resolve, 1200))
    setState("ready")
  }

  return (
    <DataViewer
      file={state === "ready" ? file : null}
      loading={state === "loading"}
      error={state === "failed" && "Tedarikçinin adresine ulaşılamadı. Mağazanızda hiçbir şey değişmedi."}
      onRetry={load}
      height={360}
      className="max-w-3xl"
    />
  )
}
