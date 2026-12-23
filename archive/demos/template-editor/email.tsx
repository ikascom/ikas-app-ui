"use client"

import * as React from "react"

import type { TextVariable } from "@/lib/template-text"
import { TemplateEditor } from "@/components/ikas/template-editor"

const variables: TextVariable[] = [
  { id: "ad", label: "Müşteri adı", fallback: "değerli müşterimiz" },
  { id: "siparis_no", label: "Sipariş no" },
  { id: "teslim", label: "Tahmini teslim" },
]

const order = { ad: "Elif", siparis_no: "IK-1048", teslim: "24 Aralık Perşembe" }

/** An e-mail has a subject, and `renderPreview` draws the message in the app's own layout with its button. */
export default function TemplateEditorEmail() {
  const [subject, setSubject] = React.useState("{siparis_no} yola çıktı")
  const [text, setText] = React.useState("Merhaba {ad},\n\nSiparişiniz yola çıktı. {teslim} günü elinizde olmasını bekliyoruz.")

  return (
    <TemplateEditor
      className="max-w-4xl"
      channel="email"
      label="Kargoya verildi e-postası"
      subject={subject}
      onSubjectChange={setSubject}
      value={text}
      onValueChange={setText}
      variables={variables}
      values={order}
      sender="Örnek Mağaza"
      renderPreview={(message) => (
        <>
          <span className="text-center text-xs break-words text-muted-foreground">{message.subject || "Konu yazılmadı"}</span>
          <div className="flex flex-col gap-3 rounded-lg bg-card p-4 shadow-card">
            <span className="font-semibold">Örnek Mağaza</span>
            <p className="break-words whitespace-pre-wrap">{message.text}</p>
            <span className="flex h-8 items-center justify-center rounded-md bg-primary font-medium text-primary-foreground">Kargoyu takip et</span>
          </div>
        </>
      )}
    />
  )
}
