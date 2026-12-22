"use client"

import * as React from "react"

import { SegmentedControl } from "@/components/ikas/segmented-control"
import { DataViewer, type DataFile } from "@/components/ikas/data-viewer"

const files: Record<"csv" | "xml", DataFile> = {
  // Row 3 has a separator inside an unquoted name, row 4 a quote that never closes.
  csv: { kind: "csv", name: "stok-listesi.csv", text: 'Stok kodu;Ürün adı;Adet\nTDR-1001;Keten gömlek;24\nTDR-1002;Kupa; büyük;130\nTDR-1003;"Günlük sırt çantası;12\nTDR-1004;Deri kayışlı saat;8\n' },
  xml: { kind: "xml", name: "stok-listesi.xml", text: "<urunler>\n  <urun>\n    <ad>Kupa & bardak</ad>\n    <stok>130</stok>\n  </urun>\n</urunler>\n" },
}

export default function DataViewerBroken() {
  const [kind, setKind] = React.useState<"csv" | "xml">("csv")

  return (
    <DataViewer
      file={files[kind]}
      height={380}
      className="max-w-3xl"
      actions={
        <SegmentedControl
          size="sm"
          mode="radio"
          aria-label="Örnek dosya"
          value={kind}
          onValueChange={setKind}
          options={[
            { value: "csv", label: "Bozuk CSV" },
            { value: "xml", label: "Bozuk XML" },
          ]}
        />
      }
    />
  )
}
