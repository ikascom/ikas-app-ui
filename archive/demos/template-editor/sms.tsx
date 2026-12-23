"use client"

import * as React from "react"

import type { TextVariable } from "@/lib/template-text"
import { TemplateEditor } from "@/components/ikas/template-editor"

const variables: TextVariable[] = [
  { id: "ad", label: "Müşteri adı", fallback: "değerli müşterimiz" },
  { id: "siparis_no", label: "Sipariş no" },
  { id: "takip_linki", label: "Takip bağlantısı" },
  { id: "kargo", label: "Kargo firması" },
]

const order = { ad: "Elif", siparis_no: "IK-1048", takip_linki: "magaza.example/t/1048", kargo: "Örnek Kargo" }

/** Turkish letters like ş and ı lower the limit of one SMS, so this short text is billed as two. */
export default function TemplateEditorSms() {
  const [text, setText] = React.useState("Merhaba {ad}, {siparis_no} numaralı siparişiniz yola çıktı. Takip için: {takip_linki}")

  return <TemplateEditor className="max-w-4xl" label="Kargoya verildi mesajı" value={text} onValueChange={setText} variables={variables} values={order} sender="Örnek Mağaza" />
}
