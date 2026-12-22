"use client"

import * as React from "react"
import { toast } from "sonner"

import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card"
import { WeeklyHours, isValidWeeklySchedule, type HourRange, type WeeklySchedule } from "@/components/ikas/weekly-hours"

const weekday: HourRange[] = [{ from: "09:00", to: "18:00" }]

export default function WeeklyHoursConflict() {
  const [hours, setHours] = React.useState<WeeklySchedule>({
    monday: [
      { from: "09:00", to: "13:30" },
      { from: "13:00", to: "18:00" },
    ],
    tuesday: [{ from: "18:00", to: "09:00" }],
    wednesday: weekday,
    thursday: weekday,
    friday: weekday,
    saturday: [],
    sunday: [],
  })

  return (
    <Card className="w-full max-w-xl">
      <CardHeader>
        <CardTitle>Gönderim saatleri</CardTitle>
        <CardDescription>Bu saatlerin dışında biriken mesajlar ilk açık saatte gider.</CardDescription>
      </CardHeader>
      <CardContent>
        <WeeklyHours value={hours} onValueChange={setHours} />
      </CardContent>
      <CardFooter className="justify-end">
        <Button disabled={!isValidWeeklySchedule(hours)} onClick={() => toast.success("Gönderim saatleri kaydedildi")}>
          Saatleri kaydet
        </Button>
      </CardFooter>
    </Card>
  )
}
