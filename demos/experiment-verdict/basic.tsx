"use client"

import * as React from "react"
import { toast } from "sonner"

import { SliderField } from "@/components/ui/slider"
import { ExperimentVerdict } from "@/components/ikas/experiment-verdict"

/** Move the day: no verdict in the first week, then uncertain, then a winner. */
export default function ExperimentVerdictBasic() {
  const [day, setDay] = React.useState(4)
  const visitors = day * 900

  async function finish() {
    await new Promise((resolve) => setTimeout(resolve, 900))
    toast.success("Yeni başlık herkese gösteriliyor")
  }

  return (
    <div className="flex w-full max-w-2xl flex-col gap-5">
      <SliderField label="Testin kaçıncı günü" value={day} min={1} max={28} unit="gün" onValueChange={setDay} />
      <ExperimentVerdict
        day={day}
        arms={[
          { id: "a", name: "Eski başlık", visitors, orders: Math.round(visitors * 0.029) },
          { id: "b", name: "Yeni başlık", visitors, orders: Math.round(visitors * 0.034) },
        ]}
        onFinish={finish}
      />
    </div>
  )
}
