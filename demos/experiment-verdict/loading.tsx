"use client"

import { ExperimentVerdict } from "@/components/ikas/experiment-verdict"

export default function ExperimentVerdictLoading() {
  return (
    <ExperimentVerdict
      loading
      className="max-w-2xl"
      day={0}
      arms={[
        { id: "a", name: "Eski başlık", visitors: 0, orders: 0 },
        { id: "b", name: "Yeni başlık", visitors: 0, orders: 0 },
      ]}
      onFinish={() => undefined}
    />
  )
}
