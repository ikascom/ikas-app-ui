"use client"

import * as React from "react"

import { type TextVariable } from "@/lib/template-text"
import { Field, FieldLabel } from "@/components/ui/field"
import { VariableField } from "@/components/ikas/variable-field"

const variables: TextVariable[] = [
  { id: "ad", label: "Müşteri adı" },
  { id: "siparis_no", label: "Sipariş no" },
  { id: "kargo", label: "Kargo firması" },
  { id: "takip_no", label: "Kargo takip no" },
]

export default function VariableFieldBasic() {
  const [note, setNote] = React.useState("Merhaba {ad}, {siparis_no} numaralı siparişiniz yola çıktı.")

  return (
    <Field className="max-w-md">
      <FieldLabel htmlFor="shipping-note">Kargoya verildi mesajı</FieldLabel>
      <VariableField id="shipping-note" value={note} onValueChange={setNote} variables={variables} />
    </Field>
  )
}
