"use client"

import * as React from "react"

import { WeeklyHours, type HourRange, type WeeklySchedule } from "@/components/ikas/weekly-hours"

const weekday: HourRange[] = [{ from: "09:00", to: "18:00" }]

export default function WeeklyHoursBasic() {
  const [hours, setHours] = React.useState<WeeklySchedule>({
    monday: [
      { from: "09:00", to: "12:30" },
      { from: "13:30", to: "18:00" },
    ],
    tuesday: weekday,
    wednesday: weekday,
    thursday: weekday,
    friday: weekday,
    saturday: [{ from: "10:00", to: "14:00" }],
    sunday: [],
  })

  return <WeeklyHours value={hours} onValueChange={setHours} className="max-w-lg" />
}
