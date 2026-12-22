"use client"

import * as React from "react"

import { Card, CardContent } from "@/components/ui/card"
import { DeliveryCapacity, type CapacityDay } from "@/components/ikas/delivery-capacity"

/** Every day is full or closed: customers cannot order with delivery until the merchant opens one. */
export default function DeliveryCapacityNoFreeDay() {
  const [days, setDays] = React.useState<CapacityDay[]>([
    { date: "2027-02-12", capacity: 30, booked: 30, open: true },
    { date: "2027-02-13", capacity: 45, booked: 52, open: true },
    { date: "2027-02-14", capacity: 60, booked: 60, open: true },
    { date: "2027-02-15", capacity: 30, booked: 12, open: false },
  ])

  return (
    <Card className="w-full max-w-lg">
      <CardContent>
        <DeliveryCapacity days={days} onDaysChange={setDays} />
      </CardContent>
    </Card>
  )
}
