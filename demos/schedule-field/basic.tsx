"use client"

import * as React from "react"

import { type Schedule } from "@/lib/schedule-status"
import { ScheduleField } from "@/components/ikas/schedule-field"

/** A fixed "now" keeps the sample the same. In your app pass the time the page was opened. */
const now = new Date(2026, 11, 22, 10, 0)

export default function ScheduleFieldBasic() {
  const [value, setValue] = React.useState<Schedule>({ start: new Date(2026, 11, 26, 9, 0), end: new Date(2027, 0, 3, 23, 30) })

  return <ScheduleField value={value} onValueChange={setValue} now={now} className="max-w-lg" />
}
