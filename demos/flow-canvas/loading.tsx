"use client"

import * as React from "react"
import { TagIcon } from "lucide-react"

import { type FlowValue } from "@/lib/flow-logic"
import { FlowCanvas } from "@/components/ikas/flow-canvas"

/** The name is known, the steps are still on their way. */
export default function FlowCanvasLoading() {
  const [value, setValue] = React.useState<FlowValue>({ trigger: "", steps: [] })

  return (
    <FlowCanvas
      loading
      name="Sipariş sonrası"
      value={value}
      onValueChange={setValue}
      triggers={[{ value: "order", label: "Sipariş verince" }]}
      actions={[{ id: "tag", label: "Etiket ekle", name: "Etiket", icon: <TagIcon />, options: [{ value: "vip", label: "VIP" }] }]}
      fields={[]}
      onPublish={async () => {}}
      height={400}
    />
  )
}
