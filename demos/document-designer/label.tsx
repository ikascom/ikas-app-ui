"use client"

import * as React from "react"

import { DocumentDesigner } from "@/components/ikas/document-designer"

import { design as saved, orders, store, variables } from "./_orders"

/** Only shipping labels. Your app passes the carrier's own barcode image; this box shows where it goes. */
export default function DocumentDesignerLabel() {
  const [design, setDesign] = React.useState({ ...saved, kind: "label" as const, note: "Kırılabilir ürün, dikkatli taşıyın." })

  return (
    <DocumentDesigner
      className="max-w-6xl"
      kinds={["label"]}
      value={design}
      onValueChange={(next) => setDesign({ ...next, kind: "label" })}
      orders={orders}
      store={store}
      variables={variables}
      renderBarcode={(order) => <span className="flex h-[10em] w-full items-center justify-center rounded-[0.6em] border border-dashed border-foreground/40 text-[1.2em]">{order.carrier} barkod görseli</span>}
    />
  )
}
