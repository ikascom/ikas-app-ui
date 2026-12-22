"use client"

import * as React from "react"
import { toast } from "sonner"

import { formatCount } from "@/lib/store-format"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { DescriptionList } from "@/components/ikas/description-list"
import { RadialMeter, type RadialMeterBand } from "@/components/ikas/meter"
import { SegmentedControl } from "@/components/ikas/segmented-control"

const LIMIT = 1000
const bands: RadialMeterBand[] = [
  { from: 0, status: "success", label: "Rahat" },
  { from: 750, status: "warning", label: "Dolmak üzere" },
  { from: 1000, status: "danger", label: "Doldu" },
]
const cases = {
  calm: { used: 412, ends: "Bu ay dolmaz", pace: "Günde 19 e-posta" },
  close: { used: 904, ends: "26 Aralık", pace: "Günde 41 e-posta" },
  full: { used: 1000, ends: "Bugün doldu", pace: "Günde 45 e-posta" },
}

/** One glance for the app's home page: the number, what it means, and the day it runs out. */
export default function PlanUsageGauge() {
  const [state, setState] = React.useState<keyof typeof cases>("close")
  const { used, ends, pace } = cases[state]

  return (
    <div className="flex w-full max-w-2xl flex-col gap-4">
      <SegmentedControl
        size="sm"
        aria-label="Örnek kullanım"
        value={state}
        onValueChange={setState}
        options={[
          { value: "calm", label: "Rahat" },
          { value: "close", label: "Dolmak üzere" },
          { value: "full", label: "Doldu" },
        ]}
      />
      <Card>
        <CardContent className="grid items-center gap-x-10 gap-y-6 sm:grid-cols-[auto_1fr]">
          <RadialMeter variant="gauge" size={200} value={used} max={LIMIT} bands={bands} valueFormat={formatCount} label={`${formatCount(LIMIT)} e-postadan`} className="mx-auto" />
          <div className="flex min-w-0 flex-col gap-4">
            <DescriptionList
              items={[
                { label: "Kalan", value: `${formatCount(LIMIT - used)} e-posta` },
                { label: "Hız", value: pace },
                { label: "Limitin dolması", value: ends },
                { label: "Sıfırlanma", value: "1 Ocak" },
              ]}
            />
            {state !== "calm" && (
              <Button className="self-start" onClick={() => toast("Planlar açılıyor")}>
                Planları gör
              </Button>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
