"use client"

import * as React from "react"
import { TagIcon, UsersIcon } from "lucide-react"

import { type FlowValue } from "@/lib/flow-logic"
import { FlowCanvas } from "@/components/ikas/flow-canvas"

/** A new flow: only its start. It cannot go live before it does something. */
export default function FlowCanvasEmpty() {
  const [value, setValue] = React.useState<FlowValue>({ trigger: "order", steps: [] })

  return (
    <FlowCanvas
      name="Yeni akış"
      value={value}
      onValueChange={setValue}
      triggers={[
        { value: "order", label: "Sipariş verince" },
        { value: "return", label: "İade isteyince" },
      ]}
      actions={[
        { id: "tag", label: "Etiket ekle", name: "Etiket", icon: <TagIcon />, options: [{ value: "vip", label: "VIP" }] },
        // No options: there is nothing to choose, the step is complete as it is.
        { id: "notify", label: "Ekibe haber ver", name: "Bildirim", icon: <UsersIcon />, options: [] },
      ]}
      fields={[{ id: "total", label: "Sipariş tutarı", type: "number", prefix: "₺", start: 1000 }]}
      onPublish={() => new Promise((resolve) => setTimeout(resolve, 900))}
      height={440}
    />
  )
}
