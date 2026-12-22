"use client"

import * as React from "react"

import { Card, CardContent } from "@/components/ui/card"
import { DeliveryCapacity, type CapacityDay } from "@/components/ikas/delivery-capacity"

const slots = (morning: number, noon: number, evening: number) => [
  { label: "09–12", booked: morning },
  { label: "12–17", booked: noon },
  { label: "17–21", booked: evening },
]

const week: CapacityDay[] = [
  { date: "2027-01-05", capacity: 40, booked: 40, open: true, slots: slots(18, 8, 14) },
  { date: "2027-01-06", capacity: 40, booked: 46, open: true, slots: slots(21, 9, 16) },
  { date: "2027-01-07", capacity: 40, booked: 31, open: true, slots: slots(14, 6, 11) },
  { date: "2027-01-08", capacity: 60, booked: 22, open: true, slots: slots(10, 4, 8) },
  { date: "2027-01-09", capacity: 60, booked: 9, open: true, slots: slots(4, 2, 3) },
  { date: "2027-01-10", capacity: 20, booked: 0, open: false },
]

/** The first two days are full, so customers start at the third. Close that day and the answer moves on. */
export default function DeliveryCapacityBasic() {
  const [days, setDays] = React.useState(week)

  return (
    <Card className="w-full max-w-2xl">
      <CardContent>
        <DeliveryCapacity days={days} onDaysChange={setDays} step={5} />
      </CardContent>
    </Card>
  )
}
