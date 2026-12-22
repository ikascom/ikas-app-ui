"use client"

import * as React from "react"

import { WeeklyHours, type WeeklySchedule } from "@/components/ikas/weekly-hours"

export default function WeeklyHoursClosed() {
  const [hours, setHours] = React.useState<WeeklySchedule>({ monday: [], tuesday: [], wednesday: [], thursday: [], friday: [], saturday: [], sunday: [] })

  return <WeeklyHours value={hours} onValueChange={setHours} defaultRange={{ from: "10:00", to: "19:00" }} className="max-w-lg" />
}
