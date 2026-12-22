"use client"

import * as React from "react"

import { type TextVariable } from "@/lib/template-text"
import { Field, FieldLabel } from "@/components/ui/field"
import { VariableField } from "@/components/ikas/variable-field"

const variables: TextVariable[] = [
  { id: "ad", label: "Müşteri adı" },
  { id: "kupon", label: "Kupon kodu" },
  { id: "son_gun", label: "Son gün" },
]

export default function VariableFieldUnknown() {
  const [text, setText] = React.useState("Merhaba {ad}, {kupn} koduyla sepetinizde indirim var. Kod {son_gun} gününe kadar geçerli.")

  return (
    <Field className="max-w-md">
      <FieldLabel htmlFor="coupon-text">Kupon mesajı</FieldLabel>
      <VariableField id="coupon-text" value={text} onValueChange={setText} variables={variables} />
    </Field>
  )
}
