"use client"

import * as React from "react"

import { ExperimentVerdict } from "@/components/ikas/experiment-verdict"

/** The planned end came without a clear difference. Ending the test fails once and can be tried again. */
export default function ExperimentVerdictNoWinner() {
  const tries = React.useRef(0)

  async function finish() {
    await new Promise((resolve) => setTimeout(resolve, 900))
    if (++tries.current === 1) throw new Error("Test bitirilemedi. Mağazaya ulaşılamadı, birazdan tekrar deneyin.")
  }

  return (
    <ExperimentVerdict
      className="max-w-2xl"
      day={28}
      arms={[
        { id: "a", name: "Beyaz zemin", visitors: 25210, orders: 742 },
        { id: "b", name: "Mankenli çekim", visitors: 25188, orders: 761 },
      ]}
      onFinish={finish}
    />
  )
}
