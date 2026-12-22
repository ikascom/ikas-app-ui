"use client"

import * as React from "react"

import { cn } from "@/lib/utils"
import { fillParts, type TextVariable, type VariableValues } from "@/lib/template-text"
import { Field, FieldLabel } from "@/components/ui/field"
import { SegmentedControl } from "@/components/ikas/segmented-control"
import { VariableField } from "@/components/ikas/variable-field"

const variables: TextVariable[] = [
  { id: "ad", label: "Müşteri adı", fallback: "değerli müşterimiz" },
  { id: "gun", label: "Tahmini teslim" },
  { id: "takip_no", label: "Kargo takip no" },
]

const orders: Record<string, VariableValues> = {
  "IK-1048": { ad: "Elif", gun: "24 Aralık Perşembe", takip_no: "ORN 4410 2287 11" },
  "IK-1051": { gun: "26 Aralık Cumartesi" },
}

export default function VariableFieldPreview() {
  const [note, setNote] = React.useState("Merhaba {ad}, siparişiniz {gun} günü elinizde olur.\nTakip no: {takip_no}")
  const [order, setOrder] = React.useState("IK-1051")

  return (
    <div className="grid w-full max-w-3xl gap-6 md:grid-cols-2">
      <Field>
        <FieldLabel htmlFor="slip-note">Sevk fişi alt notu</FieldLabel>
        <VariableField id="slip-note" rows={4} value={note} onValueChange={setNote} variables={variables} values={orders[order]} />
      </Field>
      <div className="flex flex-col gap-3">
        <SegmentedControl size="sm" mode="radio" aria-label="Örnek sipariş" value={order} onValueChange={setOrder} options={Object.keys(orders).map((id) => ({ value: id, label: id }))} />
        <p className="rounded-lg bg-muted px-4 py-3 text-sm leading-6 break-words whitespace-pre-wrap">
          {fillParts(note, variables, orders[order]).map((part, index) => (
            <span key={index} className={cn(part.variable && "font-medium", (part.missing || part.unknown) && "rounded-sm bg-warning-subtle px-1 text-warning-subtle-foreground")}>
              {part.missing ? `${part.text} yok` : part.text}
            </span>
          ))}
        </p>
      </div>
    </div>
  )
}
