"use client"

import * as React from "react"

import { Card, CardContent } from "@/components/ui/card"
import { DeliveryCapacity, type CapacityDay } from "@/components/ikas/delivery-capacity"

const booked = [40, 38, 33, 29, 24, 0, 18, 15, 11, 9, 6, 4, 0, 2]

/** Days that do not fit scroll sideways inside the component. */
export default function DeliveryCapacityTwoWeeks() {
  const [days, setDays] = React.useState<CapacityDay[]>(() =>
    booked.map((count, index) => ({ date: `2027-01-${String(18 + index)}`, capacity: 40, booked: count, open: index % 7 !== 6 }))
  )

  return (
    <Card className="w-full max-w-lg">
      <CardContent>
        <DeliveryCapacity days={days} onDaysChange={setDays} />
      </CardContent>
    </Card>
  )
}
