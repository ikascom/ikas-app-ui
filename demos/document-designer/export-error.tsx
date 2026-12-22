"use client"

import * as React from "react"
import { toast } from "sonner"

import { DocumentExport } from "@/components/ikas/document-designer"

/** The export button on its own. The first file fails, the dialog keeps the choices and a retry works. */
export default function DocumentDesignerExportError() {
  const tries = React.useRef(0)

  return (
    <DocumentExport
      scopes={[
        { id: "today", label: "Bugün", count: 12 },
        { id: "week", label: "Bu hafta", count: 84 },
        { id: "waiting", label: "Yazdırılmayan", count: 0 },
      ]}
      variables={[
        { id: "no", label: "Sipariş no" },
        { id: "belge", label: "Belge türü" },
      ]}
      values={{ no: "IK-1048", belge: "sevk-fisi" }}
      onExport={async ({ fileName }) => {
        await new Promise((resolve) => setTimeout(resolve, 900))
        if (++tries.current === 1) throw new Error("12 siparişten 3 tanesinin adresi eksik. Adresleri tamamlayıp tekrar deneyin.")
        toast.success(`${fileName} hazır`)
      }}
    />
  )
}
