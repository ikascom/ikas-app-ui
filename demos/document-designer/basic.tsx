"use client"

import * as React from "react"
import { toast } from "sonner"

import { DocumentDesigner, DocumentExport, type DocumentExportRequest, type DocumentKind, type DocumentOrder } from "@/components/ikas/document-designer"

import { design as saved, orders, store, variables } from "./_orders"

const documentNames: Record<DocumentKind, string> = { receipt: "siparis-fisi", packing: "sevk-fisi", label: "kargo-etiketi" }

/** A spreadsheet runs a cell that starts with one of these signs as a formula; an apostrophe keeps it text. */
const cell = (value: string | number = "") => `"${String(value).replace(/^[=+\-@]/, "'$&").replace(/"/g, '""')}"`

/** Semicolons and the leading mark make a Turkish Excel open the columns and the letters right. */
const asCsv = (chosen: DocumentOrder[]) =>
  "\ufeff" +
  [["Sipariş no", "Müşteri", "Stok kodu", "Ürün", "Adet", "Fiyat"], ...chosen.flatMap((order) => order.lines.map((line) => [order.number, order.name, line.sku, line.title, line.quantity, String(line.price).replace(".", ",")]))]
    .map((row) => row.map(cell).join(";"))
    .join("\r\n")

function download(name: string, content: string, type: string) {
  const link = document.createElement("a")
  link.href = URL.createObjectURL(new Blob([content], { type }))
  link.download = name
  link.click()
  URL.revokeObjectURL(link.href)
}

/** Three documents from one design, tried on a short and a long order. */
export default function DocumentDesignerBasic() {
  const [design, setDesign] = React.useState(saved)

  async function save({ format, scope, split, fileName }: DocumentExportRequest) {
    await new Promise((resolve) => setTimeout(resolve, 600))
    // A PDF and a zip are made on your server; this sample only says so.
    if (format === "pdf" || split) return void toast(`Örnekte dosya üretilmez, uygulamada ${fileName} iner`)
    download(fileName, asCsv(scope === "one" ? orders.slice(0, 1) : orders), "text/csv")
    toast.success(`${fileName} indirildi`)
  }

  return (
    <DocumentDesigner
      className="max-w-6xl"
      value={design}
      onValueChange={setDesign}
      orders={orders}
      store={store}
      variables={variables}
      actions={
        <DocumentExport
          formats={["pdf", "csv"]}
          scopes={[
            { id: "one", label: "Yalnız IK-1048", count: 1 },
            { id: "all", label: "Örnek siparişler", count: orders.length },
          ]}
          variables={[
            { id: "no", label: "Sipariş no" },
            { id: "belge", label: "Belge türü" },
            { id: "tarih", label: "Tarih" },
          ]}
          values={{ no: "IK-1048", belge: documentNames[design.kind], tarih: "2026-12-22" }}
          onExport={save}
        />
      }
    />
  )
}
