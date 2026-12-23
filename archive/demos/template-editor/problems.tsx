"use client"

import * as React from "react"
import { toast } from "sonner"

import { smsLength } from "@/lib/sms-length"
import { fillText, type TextVariable } from "@/lib/template-text"
import { Button } from "@/components/ui/button"
import { TemplateEditor } from "@/components/ikas/template-editor"

const variables: TextVariable[] = [
  { id: "ad", label: "Müşteri adı" },
  { id: "kupon", label: "Kupon kodu" },
]

// This order has no coupon, so its place would stay empty.
const order = { ad: "Elif", kupon: undefined }

/** A mistyped variable, a value the sample order lacks, and a server that refuses a message over two SMS. */
export default function TemplateEditorProblems() {
  const [text, setText] = React.useState("Merhaba {isim}, bir sonraki alışverişinizde {kupon} koduyla indirim kazanırsınız. Kod bu ayın sonuna kadar bütün ürünlerde geçerlidir, sepette girmeniz yeterli olur.")
  const [error, setError] = React.useState<string>()
  const [saving, setSaving] = React.useState(false)

  async function save() {
    setSaving(true)
    await new Promise((resolve) => setTimeout(resolve, 600))
    setSaving(false)
    // Your server fills and counts with the same functions.
    const { parts } = smsLength(fillText(text, variables, order))
    if (parts > 2) setError(`Mesaj kaydedilmedi: ${parts} SMS uzunluğunda, planınız en çok 2 SMS gönderir. Metni kısaltıp tekrar kaydedin.`)
    else toast.success("Mesaj kaydedildi")
  }

  return (
    <div className="flex w-full max-w-4xl flex-col gap-4">
      <TemplateEditor
        label="Teşekkür mesajı"
        value={text}
        onValueChange={(next) => {
          setText(next)
          setError(undefined)
        }}
        variables={variables}
        values={order}
        sender="Örnek Mağaza"
        error={error}
      />
      <Button type="button" className="self-end" disabled={!text.trim()} loading={saving} onClick={save}>
        Mesajı kaydet
      </Button>
    </div>
  )
}
