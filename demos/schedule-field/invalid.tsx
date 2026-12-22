"use client"

import * as React from "react"
import { toast } from "sonner"

import { scheduleStatus, type Schedule } from "@/lib/schedule-status"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from "@/components/ui/card"
import { ScheduleField } from "@/components/ikas/schedule-field"

const now = new Date(2026, 11, 22, 10, 0)

export default function ScheduleFieldInvalid() {
  const [value, setValue] = React.useState<Schedule>({ start: new Date(2026, 11, 26, 9, 0), end: new Date(2026, 11, 26, 8, 0) })
  const { state } = scheduleStatus(value, now)

  return (
    <Card className="w-full max-w-xl">
      <CardHeader>
        <CardTitle>Yayın zamanı</CardTitle>
      </CardHeader>
      <CardContent>
        <ScheduleField value={value} onValueChange={setValue} now={now} />
      </CardContent>
      <CardFooter className="justify-end">
        <Button disabled={state === "invalid" || state === "ended"} onClick={() => toast.success("Kampanya planlandı")}>
          Kampanyayı planla
        </Button>
      </CardFooter>
    </Card>
  )
}
