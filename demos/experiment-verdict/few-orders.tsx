"use client"

import { ExperimentVerdict } from "@/components/ikas/experiment-verdict"

/** A small store: 7 orders against 2 looks like a clear lead, but a few orders could turn it around. */
export default function ExperimentVerdictFewOrders() {
  return (
    <ExperimentVerdict
      className="max-w-2xl"
      day={12}
      arms={[
        { id: "a", name: "Kargo bandı yok", visitors: 164, orders: 2 },
        { id: "b", name: "Kargo bandı var", visitors: 158, orders: 7 },
      ]}
      onFinish={() => undefined}
    />
  )
}
