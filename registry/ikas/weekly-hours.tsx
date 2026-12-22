"use client"

import * as React from "react"
import { CopyIcon, PlusIcon, XIcon } from "lucide-react"

import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Switch } from "@/components/ui/switch"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"

const weekDays = ["monday", "tuesday", "wednesday", "thursday", "friday", "saturday", "sunday"] as const
type WeekDay = (typeof weekDays)[number]

/** Times as "HH:mm". An end of "00:00" is midnight, the end of the day. */
type HourRange = { from: string; to: string }

/** Open hours per day. An empty list is a closed day, two ranges are a day with a break. */
type WeeklySchedule = Record<WeekDay, HourRange[]>

type RangeProblem = "incomplete" | "reversed" | "overlap"

const DAY_END = 24 * 60
const minutes = (time: string) => {
  const [hour, minute] = time.split(":").map(Number)
  return hour * 60 + minute
}
const endMinutes = (time: string) => minutes(time) || DAY_END
const clock = (total: number) => `${String(Math.floor(total / 60) % 24).padStart(2, "0")}:${String(total % 60).padStart(2, "0")}`
const length = (range: HourRange) => endMinutes(range.to) - minutes(range.from)

function rangeProblem(ranges: HourRange[], index: number): RangeProblem | null {
  const range = ranges[index]
  if (!range.from || !range.to) return "incomplete"
  if (length(range) <= 0) return "reversed"
  const overlaps = ranges.slice(0, index).some((other) => other.from && other.to && length(other) > 0 && minutes(range.from) < endMinutes(other.to) && minutes(other.from) < endMinutes(range.to))
  return overlaps ? "overlap" : null
}

/** False while a range is half filled, reversed or overlapping. Check it before saving. */
const isValidWeeklySchedule = (value: WeeklySchedule) => weekDays.every((day) => value[day].every((_, index) => !rangeProblem(value[day], index)))

type WeeklyHoursLabels = {
  days: Record<WeekDay, string>
  closed: string
  /** Accessible names of the two time inputs. `range` counts from 1. */
  from: (day: string, range: number) => string
  to: (day: string, range: number) => string
  addRange: string
  removeRange: (day: string, range: number) => string
  copy: string
  /** Shown after copying, next to `undo`. */
  copied: string
  undo: string
  incomplete: string
  reversed: string
  overlap: string
  /** Weekly total. */
  total: (openDays: number, hours: number) => string
  allClosed: string
  /** Added to the total while some ranges have an error. */
  skipped: string
}

const defaultLabels: WeeklyHoursLabels = {
  days: { monday: "Pazartesi", tuesday: "Salı", wednesday: "Çarşamba", thursday: "Perşembe", friday: "Cuma", saturday: "Cumartesi", sunday: "Pazar" },
  closed: "Kapalı",
  from: (day, range) => `${day} ${range}. aralık başlangıcı`,
  to: (day, range) => `${day} ${range}. aralık bitişi`,
  addRange: "Aralık ekle",
  removeRange: (day, range) => `${day} ${range}. aralığı sil`,
  copy: "Açık günlere kopyala",
  copied: "Diğer açık günlere kopyalandı.",
  undo: "Geri al",
  incomplete: "Başlangıç ve bitiş saatini girin.",
  reversed: "Bitiş, başlangıçtan sonra olmalı.",
  overlap: "Önceki aralıkla çakışıyor.",
  total: (openDays, hours) => `Haftada ${openDays} gün, ${new Intl.NumberFormat("tr-TR", { maximumFractionDigits: 1 }).format(hours)} saat açık.`,
  allClosed: "Tüm günler kapalı.",
  skipped: "Hatalı aralıklar sayılmadı.",
}

type WeeklyHoursProps = Omit<React.ComponentProps<"div">, "children" | "defaultValue"> & {
  /** Ranges of all seven days. */
  value: WeeklySchedule
  /** Called on every edit, also while a range is still half filled or wrong. */
  onValueChange: (value: WeeklySchedule) => void
  /** Hours a day gets when it is switched on for the first time. */
  defaultRange?: HourRange
  /** Most ranges in one day. 1 turns breaks off. */
  maxRanges?: number
  /** Replaces the built-in Turkish texts. */
  labels?: Partial<WeeklyHoursLabels>
}

/** Opening hours by weekday, with breaks. Fill one day in and copy it to the others that are open. */
function WeeklyHours({ value, onValueChange, defaultRange = { from: "09:00", to: "18:00" }, maxRanges = 3, labels: labelsProp, className, ref, ...props }: WeeklyHoursProps) {
  const labels = { ...defaultLabels, ...labelsProp }
  const id = React.useId()
  const root = React.useRef<HTMLDivElement>(null)
  React.useImperativeHandle(ref, () => root.current as HTMLDivElement)
  /** Hours of days that were switched off, so switching back on does not lose them. */
  const closedHours = React.useRef<Partial<WeeklySchedule>>({})
  const focusNext = React.useRef<string | null>(null)
  const [copy, setCopy] = React.useState<{ day: WeekDay; before: WeeklySchedule; after: WeeklySchedule } | null>(null)
  // Any later edit replaces the value, and with it the chance to undo.
  const copied = copy && copy.after === value ? copy : null

  // A new range is typed into right away; a removed one hands the focus to its day's add button.
  React.useEffect(() => {
    if (!focusNext.current) return
    root.current?.querySelector<HTMLElement>(`[data-focus="${focusNext.current}"]`)?.focus()
    focusNext.current = null
  }, [value])

  const set = (day: WeekDay, ranges: HourRange[]) => onValueChange({ ...value, [day]: ranges })
  const openDays = weekDays.filter((day) => value[day].length > 0)
  const all = openDays.flatMap((day) => value[day].map((range, index) => (rangeProblem(value[day], index) ? null : length(range))))
  const total = all.reduce<number>((sum, part) => sum + (part ?? 0), 0)

  function toggle(day: WeekDay, open: boolean) {
    if (!open) closedHours.current[day] = value[day]
    set(day, open ? (closedHours.current[day] ?? [{ ...defaultRange }]) : [])
  }

  function copyToOpenDays(from: WeekDay) {
    const after = { ...value }
    for (const day of openDays) after[day] = value[from].map((range) => ({ ...range }))
    setCopy({ day: from, before: value, after })
    onValueChange(after)
  }

  function addRange(day: WeekDay) {
    const ranges = value[day]
    const start = Math.max(...ranges.map((range) => (range.to ? endMinutes(range.to) : 12 * 60))) + 60
    // No room left after the last one: leave the hours to the merchant instead of proposing a wrong range.
    const next = start < DAY_END ? { from: clock(start), to: clock(Math.min(start + 180, DAY_END)) } : { from: "", to: "" }
    focusNext.current = `${day}-${ranges.length}`
    set(day, [...ranges, next])
  }

  function removeRange(day: WeekDay, index: number) {
    focusNext.current = `${day}-add`
    set(day, value[day].filter((_, at) => at !== index))
  }

  return (
    <div ref={root} data-slot="weekly-hours" className={cn("@container flex w-full flex-col", className)} {...props}>
      <ul className="divide-y">
        {weekDays.map((day) => {
          const ranges = value[day]
          const open = ranges.length > 0
          const name = labels.days[day]
          return (
            // Narrow: the hours get their own full-width line under the day. Wide: one line per day.
            <li key={day} className="grid grid-cols-[1fr_auto] items-start gap-x-3 gap-y-1 py-2 @min-[32rem]:grid-cols-[8.5rem_1fr_auto]">
              <div className="flex h-9 items-center gap-2.5">
                <Switch id={`${id}-${day}`} checked={open} onCheckedChange={(next) => toggle(day, next)} />
                <label htmlFor={`${id}-${day}`} className={cn("text-sm font-medium", !open && "text-muted-foreground")}>
                  {name}
                </label>
              </div>
              {!open && <span className="flex h-9 items-center text-[13px] text-muted-foreground @min-[32rem]:col-span-2">{labels.closed}</span>}
              {open && (
                <div className="col-span-2 row-start-2 flex min-w-0 flex-col gap-1.5 pb-1 @min-[32rem]:col-span-1 @min-[32rem]:row-start-auto @min-[32rem]:pb-0">
                  {ranges.map((range, index) => {
                    const problem = rangeProblem(ranges, index)
                    const errorId = `${id}-${day}-${index}-error`
                    const update = (patch: Partial<HourRange>) => set(day, ranges.map((item, at) => (at === index ? { ...item, ...patch } : item)))
                    const field = { type: "time", "aria-invalid": !!problem || undefined, "aria-describedby": problem ? errorId : undefined, className: "min-w-0 flex-1 px-2.5 tabular-nums @min-[32rem]:w-28 @min-[32rem]:flex-none md:@min-[32rem]:w-26" } as const
                    return (
                      <div key={index} className="flex flex-col gap-1">
                        <div className="flex items-center gap-1.5">
                          <Input {...field} data-focus={`${day}-${index}`} aria-label={labels.from(name, index + 1)} value={range.from} onChange={(event) => update({ from: event.target.value })} />
                          <span aria-hidden className="text-muted-foreground">
                            –
                          </span>
                          <Input {...field} aria-label={labels.to(name, index + 1)} value={range.to} onChange={(event) => update({ to: event.target.value })} />
                          {ranges.length > 1 && (
                            <Button type="button" variant="ghost" size="icon-sm" aria-label={labels.removeRange(name, index + 1)} onClick={() => removeRange(day, index)}>
                              <XIcon />
                            </Button>
                          )}
                        </div>
                        {problem && (
                          <p id={errorId} className="text-[13px] text-danger-subtle-foreground">
                            {labels[problem]}
                          </p>
                        )}
                      </div>
                    )
                  })}
                </div>
              )}
              {open && (
                <div className="col-start-2 row-start-1 flex h-9 items-center @min-[32rem]:col-start-3">
                  {maxRanges > 1 && (
                    <Tooltip>
                      <TooltipTrigger asChild>
                        <Button type="button" variant="ghost" size="icon-sm" data-focus={`${day}-add`} disabled={ranges.length >= maxRanges} aria-label={`${name}: ${labels.addRange}`} onClick={() => addRange(day)}>
                          <PlusIcon />
                        </Button>
                      </TooltipTrigger>
                      <TooltipContent>{labels.addRange}</TooltipContent>
                    </Tooltip>
                  )}
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <Button type="button" variant="ghost" size="icon-sm" data-focus={`${day}-copy`} disabled={openDays.length < 2} aria-label={`${name}: ${labels.copy}`} onClick={() => copyToOpenDays(day)}>
                        <CopyIcon />
                      </Button>
                    </TooltipTrigger>
                    <TooltipContent>{labels.copy}</TooltipContent>
                  </Tooltip>
                </div>
              )}
              {/* Next to the button that was pressed: the end of the list may be off the screen. The status line below announces it. */}
              {copied?.day === day && (
                <div className="col-span-2 flex flex-wrap items-center gap-x-3 pb-1 text-[13px] text-muted-foreground @min-[32rem]:col-start-2">
                  <span aria-hidden>{labels.copied}</span>
                  <Button
                    type="button"
                    variant="link"
                    size="sm"
                    className="min-h-6"
                    onClick={() => {
                      focusNext.current = `${day}-copy`
                      onValueChange(copied.before)
                    }}
                  >
                    {labels.undo}
                  </Button>
                </div>
              )}
            </li>
          )
        })}
      </ul>
      <p role="status" className="border-t pt-3 text-[13px] text-muted-foreground">
        {copied && <span className="sr-only">{labels.copied} </span>}
        {openDays.length === 0 ? labels.allClosed : labels.total(openDays.length, total / 60)}
        {all.includes(null) && <> {labels.skipped}</>}
      </p>
    </div>
  )
}

export { WeeklyHours, isValidWeeklySchedule, weekDays, type HourRange, type WeekDay, type WeeklyHoursLabels, type WeeklyHoursProps, type WeeklySchedule }
