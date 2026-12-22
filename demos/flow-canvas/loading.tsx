"use client"

import * as React from "react"
import { TagIcon } from "lucide-react"

import { type FlowValue } from "@/lib/flow-logic"
import { FlowCanvas } from "@/components/ikas/flow-canvas"

/** The name is known at once, the steps arrive after two seconds. */
export default function FlowCanvasLoading() {
  const [loading, setLoading] = React.useState(true)
  const [value, setValue] = React.useState<FlowValue>({ trigger: "", steps: [] })

  React.useEffect(() => {
    const timer = setTimeout(() => {
      setValue({ trigger: "order", steps: [{ id: "wait", type: "wait", amount: 3, unit: "day" }, { id: "vip", type: "action", action: "tag", option: "vip" }] })
      setLoading(false)
    }, 2000)
    return () => clearTimeout(timer)
  }, [])

  return (
    <FlowCanvas
      loading={loading}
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
