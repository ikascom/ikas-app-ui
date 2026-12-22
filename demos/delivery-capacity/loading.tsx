"use client"

import * as React from "react"

import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { DeliveryCapacity, type CapacityDay } from "@/components/ikas/delivery-capacity"

/** While the days load, and the empty state of a store that has not set any. */
export default function DeliveryCapacityLoading() {
  const [loading, setLoading] = React.useState(true)
  const [days, setDays] = React.useState<CapacityDay[]>([])

  return (
    <div className="flex w-full max-w-2xl flex-col gap-3">
      <Button type="button" variant="outline" size="sm" className="self-start" onClick={() => setLoading(!loading)}>
        {loading ? "Yüklemeyi bitir" : "Yeniden yükle"}
      </Button>
      <Card>
        <CardContent>
          <DeliveryCapacity days={days} onDaysChange={setDays} loading={loading} />
        </CardContent>
      </Card>
    </div>
  )
}
