"use client"

import * as React from "react"

import { type Schedule } from "@/lib/schedule-status"
import { ScheduleField } from "@/components/ikas/schedule-field"

const now = new Date(2026, 11, 22, 10, 0)

export default function ScheduleFieldOpenEnded() {
  const [value, setValue] = React.useState<Schedule>({ start: null, end: null })

  return <ScheduleField value={value} onValueChange={setValue} now={now} className="max-w-lg" />
}
