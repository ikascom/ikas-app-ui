"use client"

import { DataViewer } from "@/components/ikas/data-viewer"

export default function DataViewerEmpty() {
  return <DataViewer file={{ kind: "csv", name: "bos-liste.csv", text: "" }} height={320} className="max-w-3xl" />
}
