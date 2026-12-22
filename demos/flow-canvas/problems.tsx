"use client"

import * as React from "react"
import { MailIcon, TicketPercentIcon } from "lucide-react"
import { toast } from "sonner"

import { type FlowValue } from "@/lib/flow-logic"
import { FlowCanvas } from "@/components/ikas/flow-canvas"

const saved: FlowValue = {
  trigger: "order",
  steps: [
    // This coupon was deleted since the flow was saved.
    { id: "coupon", type: "action", action: "coupon", option: "summer" },
    {
      id: "split",
      type: "split",
      branches: [
        { id: "big", name: "Büyük sipariş", rule: { id: "big-rule", kind: "group", join: "all", items: [] }, steps: [{ id: "mail", type: "action", action: "email", option: "thanks" }] },
        { id: "others", name: "Diğerleri", rule: null, steps: [] },
      ],
    },
  ],
}

/** "2 eksik" goes through what is missing. Once both are filled in, the first try to publish fails. */
export default function FlowCanvasProblems() {
  const [value, setValue] = React.useState(saved)
  const tries = React.useRef(0)

  async function publish() {
    await new Promise((resolve) => setTimeout(resolve, 900))
    if (tries.current++ === 0) throw new Error("Bağlantı koptu. Değişiklikleriniz duruyor, yeniden deneyin.")
    toast.success("Akış yayında")
  }

  return (
    <FlowCanvas
      name="Sipariş sonrası"
      value={value}
      onValueChange={setValue}
      triggers={[{ value: "order", label: "Sipariş verince" }]}
      actions={[
        { id: "email", label: "E-posta gönder", name: "E-posta", icon: <MailIcon />, options: [{ value: "thanks", label: "Teşekkürler" }] },
        { id: "coupon", label: "Kupon ver", name: "Kupon", icon: <TicketPercentIcon />, options: [{ value: "p10", label: "%10 indirim" }] },
      ]}
      fields={[{ id: "total", label: "Sipariş tutarı", type: "number", prefix: "₺", start: 1000 }]}
      onPublish={publish}
      height={600}
    />
  )
}
