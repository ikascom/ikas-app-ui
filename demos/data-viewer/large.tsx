"use client"

import * as React from "react"

import { DataViewer, type DataFile } from "@/components/ikas/data-viewer"

/** The server sends the first 20.000 rows of a longer file and says how many there are. */
const file: DataFile = {
  kind: "sheet",
  name: "siparis-gecmisi.xlsx",
  sheets: [
    {
      name: "Siparişler",
      totalRows: 48_200,
      rows: [
        ["Sipariş no", "Tarih", "Şehir", "Tutar", "Durum"],
        ...Array.from({ length: 20_000 }, (_, index) => [
          String(100_001 + index),
          `${String((index % 28) + 1).padStart(2, "0")}.${String((index % 12) + 1).padStart(2, "0")}.${2025 + (index % 2)}`,
          ["İstanbul", "Ankara", "İzmir", "Bursa", "Antalya"][index % 5],
          `${(index * 37) % 4000},${String((index * 13) % 100).padStart(2, "0")}`,
          index % 9 ? "Teslim edildi" : "İade edildi",
        ]),
      ],
    },
  ],
}

export default function DataViewerLarge() {
  return <DataViewer file={file} className="max-w-4xl" />
}
