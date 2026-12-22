"use client"

import * as React from "react"
import { format } from "date-fns"
import { tr } from "date-fns/locale"

import { cn } from "@/lib/utils"
import { Badge, type BadgeStatus } from "@/components/ui/badge"
import { Input } from "@/components/ui/input"
import { DatePicker } from "@/components/ikas/date-picker"
import { SegmentedControl } from "@/components/ikas/segmented-control"

type Schedule = {
  /** `null`: goes live as soon as it is published. */
  start: Date | null
  /** `null`: runs until it is turned off. */
  end: Date | null
}

type ScheduleState = "invalid" | "ended" | "scheduled" | "live"

const states: Record<ScheduleState, { label: string; status: BadgeStatus }> = {
  invalid: { label: "Geçersiz", status: "danger" },
  ended: { label: "Sona erdi", status: "neutral" },
  scheduled: { label: "Planlandı", status: "info" },
  live: { label: "Yayında", status: "success" },
}

/** Where a schedule stands at `now`: `label` and `status` go straight into a `Badge` in lists, `state` is for your own logic. */
function scheduleStatus({ start, end }: Schedule, now: Date): { state: ScheduleState; label: string; status: BadgeStatus } {
  const state: ScheduleState = start && end && end <= start ? "invalid" : end && end <= now ? "ended" : start && start > now ? "scheduled" : "live"
  return { state, ...states[state] }
}

const DAY = 86_400_000

function duration(ms: number) {
  const total = Math.round(ms / 60_000)
  const days = Math.floor(total / 1440)
  const hours = Math.floor((total % 1440) / 60)
  // Next to days, minutes are noise.
  const minutes = days ? 0 : total % 60
  return [days && `${days} gün`, hours && `${hours} saat`, minutes && `${minutes} dakika`].filter(Boolean).join(" ")
}

function summary({ start, end }: Schedule, now: Date) {
  // The year is written only when the day and month alone could mean another year.
  const stamp = (date: Date) => format(date, Math.abs(date.getTime() - now.getTime()) < 300 * DAY ? "d MMMM HH:mm" : "d MMMM yyyy HH:mm", { locale: tr })
  const from = start ?? now
  const begins = start ? `${stamp(start)} ${start > now ? "başlar" : "başladı"}` : "Yayınladığınız an başlar"
  return end ? `${begins}, ${stamp(end)} ${end > now ? "biter" : "bitti"}. Toplam ${duration(end.getTime() - from.getTime())}.` : `${begins}, siz kapatana kadar sürer.`
}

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
  summary,
  states: { invalid: states.invalid.label, ended: states.ended.label, scheduled: states.scheduled.label, live: states.live.label },
}

type ScheduleFieldProps = Omit<React.ComponentProps<"div">, "children" | "defaultValue"> & {
  /** Start and end; `null` for an edge without a date. */
  value: Schedule
  /** Called on every edit, also while the end is before the start. */
  onValueChange: (value: Schedule) => void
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

const noStore = () => () => {}
/** Clock times depend on the browser's time zone, which the server does not know: they show once the page is live. */
const useInBrowser = () => React.useSyncExternalStore(noStore, () => true, () => false)

const onTheHour = (time: number) => {
  const date = new Date(time)
  date.setMinutes(0, 0, 0)
  return date
}

/** When something goes live and when it stops, with the result spelled out in one sentence. Dates are in the browser's time zone. */
function ScheduleField({ value, onValueChange, now, labels: labelsProp, className, ...props }: ScheduleFieldProps) {
  const labels = { ...defaultLabels, ...labelsProp }
  const summaryId = React.useId()
  const live = useInBrowser()
  // A date the merchant already set comes back when they switch away and return.
  const last = React.useRef<Schedule>({ start: null, end: null })
  const from = value.start ?? now
  const { state, status } = scheduleStatus(value, now)
  const error = state === "invalid" ? labels.endBeforeStart : !value.start && state === "ended" ? labels.endInPast : null

  function setMode(edge: "start" | "end", mode: "open" | "date") {
    if ((value[edge] ? "date" : "open") === mode) return
    if (mode === "open") {
      last.current = { ...last.current, [edge]: value[edge] }
      return onValueChange({ ...value, [edge]: null })
    }
    const earlier = last.current[edge]
    onValueChange({ ...value, [edge]: earlier ?? (edge === "start" ? onTheHour(now.getTime() + DAY) : onTheHour(from.getTime() + 7 * DAY)) })
  }

  return (
    <div data-slot="schedule-field" data-state={state} role="group" className={cn("@container flex w-full flex-col gap-4", className)} {...props}>
      {(["start", "end"] as const).map((edge) => {
        const current = value[edge]
        const invalid = edge === "end" && error !== null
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
              {current && live && (
                <Moment
                  value={current}
                  onValueChange={(next) => onValueChange({ ...value, [edge]: next })}
                  timeLabel={labels.time(labels[edge])}
                  minDate={edge === "end" ? from : undefined}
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
        <Badge status={status} dot>
          {labels.states[state]}
        </Badge>
      </div>
    </div>
  )
}

export { ScheduleField, scheduleStatus, type Schedule, type ScheduleFieldLabels, type ScheduleFieldProps, type ScheduleState }
