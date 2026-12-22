"use client"

import * as React from "react"
import { format } from "date-fns"

import { describeSchedule, scheduleStates, scheduleStatus, type Schedule, type ScheduleState } from "@/lib/schedule-status"
import { cn } from "@/lib/utils"
import { Badge } from "@/components/ui/badge"
import { Input } from "@/components/ui/input"
import { DatePicker } from "@/components/ikas/date-picker"
import { SegmentedControl } from "@/components/ikas/segmented-control"

type ScheduleFieldLabels = {
  start: string
  end: string
  /** Choice for a start without a date. */
  startNow: string
  /** Choice for an end without a date. */
  endNever: string
  pickDate: string
  /** Accessible name of the time input. Gets the edge's own label. */
  time: (edge: string) => string
  /** The end is at or before the start. */
  endBeforeStart: string
  /** Starts on publish, but the end is already over. */
  endInPast: string
  /** The sentence under the fields. */
  summary: (value: Schedule, now: Date) => string
  /** Badge while `published` is false and nothing holds the start back. */
  draft: string
  /** Badge texts. */
  states: Record<ScheduleState, string>
}

const defaultLabels: ScheduleFieldLabels = {
  start: "Başlangıç",
  end: "Bitiş",
  startNow: "Yayınlayınca",
  endNever: "Süresiz",
  pickDate: "Tarih seç",
  time: (edge) => `${edge} saati`,
  endBeforeStart: "Bitiş, başlangıçtan sonra olmalı.",
  endInPast: "Bitiş geçmişte kaldı. İleri bir tarih seçin.",
  summary: describeSchedule,
  draft: "Hemen",
  states: { invalid: scheduleStates.invalid.label, ended: scheduleStates.ended.label, scheduled: scheduleStates.scheduled.label, live: scheduleStates.live.label },
}

type ScheduleFieldProps = Omit<React.ComponentProps<"div">, "children" | "defaultValue"> & {
  /** Start and end; `null` for an edge without a date. */
  value: Schedule
  /** Called on every edit, also while the end is before the start. */
  onValueChange: (value: Schedule) => void
  /** Set to false while the thing is still a draft: an open start then reads "Hemen", not "Yayında". */
  published?: boolean
  /** Current time. Pass one value per page view, so the summary does not change while the merchant reads it. */
  now: Date
  /** Replaces the built-in Turkish texts. */
  labels?: Partial<ScheduleFieldLabels>
}

type MomentProps = {
  value: Date
  onValueChange: (value: Date) => void
  timeLabel: string
  minDate?: Date
  invalid: boolean
  errorId?: string
}

/** Day and time of one edge, kept as a single Date. */
function Moment({ value, onValueChange, timeLabel, minDate, invalid, errorId }: MomentProps) {
  function set(day: Date, hours: number, minutes: number) {
    const next = new Date(day)
    next.setHours(hours, minutes, 0, 0)
    onValueChange(next)
  }

  return (
    <div className="flex w-full gap-2 @md:w-auto">
      <div className="min-w-0 flex-1 @md:w-48 @md:flex-none">
        <DatePicker value={value} minDate={minDate} aria-invalid={invalid || undefined} onValueChange={(day) => day && set(day, value.getHours(), value.getMinutes())} className="sm:w-full" />
      </div>
      <Input
        type="time"
        className="w-28 shrink-0 tabular-nums"
        aria-label={timeLabel}
        aria-invalid={invalid || undefined}
        aria-describedby={errorId}
        value={format(value, "HH:mm")}
        onChange={(event) => {
          // Empty while a part is being typed or cleared: the last full time stays.
          const [hours, minutes] = event.target.value.split(":").map(Number)
          if (Number.isFinite(hours) && Number.isFinite(minutes)) set(value, hours, minutes)
        }}
      />
    </div>
  )
}

const DAY = 86_400_000

const noStore = () => () => {}
/** Clock times depend on the browser's time zone, which the server does not know: they show once the page is live. */
const useInBrowser = () => React.useSyncExternalStore(noStore, () => true, () => false)

const onTheHour = (time: number) => {
  const date = new Date(time)
  date.setMinutes(0, 0, 0)
  return date
}

/** When something goes live and when it stops, with the result spelled out in one sentence. Dates are in the browser's time zone. */
function ScheduleField({ value, onValueChange, published = true, now, labels: labelsProp, className, ...props }: ScheduleFieldProps) {
  const labels = { ...defaultLabels, ...labelsProp }
  const summaryId = React.useId()
  const live = useInBrowser()
  // A date the merchant already set comes back when they switch away and return.
  const last = React.useRef<Schedule>({ start: null, end: null })
  const broken = (date: Date | null) => date !== null && !Number.isFinite(date.getTime())
  const unreadable = broken(value.start) || broken(value.end) || broken(now)
  const from = value.start && !broken(value.start) ? value.start : now
  const { state, status } = scheduleStatus(value, now)
  const waiting = !published && state === "live"
  const error = unreadable ? labels.states.invalid : state === "invalid" ? labels.endBeforeStart : !value.start && state === "ended" ? labels.endInPast : null

  function setMode(edge: "start" | "end", mode: "open" | "date") {
    if ((value[edge] ? "date" : "open") === mode) return
    if (mode === "open") {
      last.current = { ...last.current, [edge]: broken(value[edge]) ? null : value[edge] }
      return onValueChange({ ...value, [edge]: null })
    }
    const earlier = last.current[edge]
    onValueChange({ ...value, [edge]: earlier ?? (edge === "start" ? onTheHour(now.getTime() + DAY) : onTheHour(from.getTime() + 7 * DAY)) })
  }

  return (
    <div data-slot="schedule-field" data-state={state} role="group" className={cn("@container flex w-full flex-col gap-4", className)} {...props}>
      {(["start", "end"] as const).map((edge) => {
        const current = value[edge]
        const invalid = unreadable ? broken(current) : edge === "end" && error !== null
        return (
          <div key={edge} role="group" aria-label={labels[edge]} aria-describedby={invalid ? summaryId : undefined} className="flex flex-col gap-2 @md:grid @md:grid-cols-[5rem_1fr] @md:gap-3">
            <span aria-hidden className="flex items-center text-sm font-medium @md:h-9">
              {labels[edge]}
            </span>
            <div className="flex flex-col items-start gap-2">
              <SegmentedControl
                mode="radio"
                aria-label={labels[edge]}
                value={current ? "date" : "open"}
                onValueChange={(mode) => setMode(edge, mode)}
                options={[
                  { value: "open", label: edge === "start" ? labels.startNow : labels.endNever },
                  { value: "date", label: labels.pickDate },
                ]}
              />
              {current && !live && <div className="h-9" />}
              {current && live && !broken(current) && (
                <Moment
                  value={current}
                  onValueChange={(next) => onValueChange({ ...value, [edge]: next })}
                  timeLabel={labels.time(labels[edge])}
                  minDate={edge === "end" && !broken(from) ? from : undefined}
                  invalid={invalid}
                  errorId={invalid ? summaryId : undefined}
                />
              )}
            </div>
          </div>
        )
      })}
      <div className="flex flex-col-reverse items-start gap-2 rounded-lg bg-muted px-3 py-2.5 text-[13px] @md:flex-row @md:items-center @md:justify-between @md:gap-3">
        <p id={summaryId} role="status" className={cn("min-w-0 text-pretty", error && "text-danger-subtle-foreground")}>
          {error ?? (live ? labels.summary(value, now) : "\u00a0")}
        </p>
        <Badge status={waiting ? "neutral" : status} dot>
          {waiting ? labels.draft : labels.states[state]}
        </Badge>
      </div>
    </div>
  )
}

export { ScheduleField, type ScheduleFieldLabels, type ScheduleFieldProps }
