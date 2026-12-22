"use client"

import * as React from "react"
import { FolderOpenIcon } from "lucide-react"

import { Button } from "@/components/ui/button"
import { DataViewer, type DataFile } from "@/components/ikas/data-viewer"
import { products } from "@/demos/_products"

const goods = Array.from({ length: 24 }, (_, index) => {
  const product = products[index % products.length]
  const price = product.price + (index % 4) * 10
  return [`TDR-${1001 + index}`, product.title, product.group, String(price), String(Math.round(price * 0.55)), "%20"]
})
goods[3][3] = "24S0"
goods[9][0] = ""
goods[14][4] = "yok"

/** Rows your server read from the .xlsx file, with the cells it could not use. */
const workbook: DataFile = {
  kind: "sheet",
  name: "tedarikci-fiyat-ocak.xlsx",
  sheets: [
    {
      name: "Fiyatlar",
      rows: [["Stok kodu", "Ürün adı", "Kategori", "Satış fiyatı", "Alış fiyatı", "KDV"], ...goods],
      issues: [
        { row: 4, column: 3, text: "Rakam yerine harf var: S" },
        { row: 10, column: 0, text: "Stok kodu boş, ürün bulunamaz" },
        { row: 15, column: 4, text: "Sayı bekleniyor" },
      ],
    },
    { name: "Stok", rows: [["Stok kodu", "Depo", "Adet"], ...goods.map((row, index) => [row[0], index % 3 ? "Merkez" : "Şube", String((index * 7) % 60)])] },
  ],
}

/** Excel saves Turkish CSV files as windows-1254 more often than UTF-8. */
async function readText(file: File) {
  const bytes = await file.arrayBuffer()
  try {
    return new TextDecoder("utf-8", { fatal: true }).decode(bytes)
  } catch {
    return new TextDecoder("windows-1254").decode(bytes)
  }
}

export default function DataViewerSpreadsheet() {
  const [file, setFile] = React.useState(workbook)
  const [error, setError] = React.useState<string>()
  const input = React.useRef<HTMLInputElement>(null)

  /** Read in the browser; nothing is uploaded. */
  async function open(picked: File) {
    try {
      const text = await readText(picked)
      setFile({ kind: picked.name.toLowerCase().endsWith(".xml") ? "xml" : "csv", name: picked.name, text })
      setError(undefined)
    } catch {
      setError("Dosya taşınmış ya da silinmiş olabilir. Yeniden seçin.")
    }
  }

  return (
    <DataViewer
      file={file}
      error={error}
      className="max-w-5xl"
      actions={
        <>
          <Button type="button" variant="outline" size="sm" onClick={() => input.current?.click()}>
            <FolderOpenIcon data-icon="inline-start" />
            CSV ya da XML aç
          </Button>
          <input
            ref={input}
            type="file"
            accept=".csv,.tsv,.txt,.xml"
            hidden
            aria-label="CSV ya da XML dosyası"
            onChange={(event) => {
              const picked = event.target.files?.[0]
              if (picked) void open(picked)
              event.target.value = ""
            }}
          />
        </>
      }
    />
  )
}
