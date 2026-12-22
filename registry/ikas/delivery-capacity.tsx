"use client"

import * as React from "react"
import { CalendarXIcon, TriangleAlertIcon, TruckIcon } from "lucide-react"
import { RadioGroup as RadioGroupPrimitive } from "radix-ui"

import { formatCount } from "@/lib/store-format"
import { statusTint } from "@/lib/status"
import { cn } from "@/lib/utils"
import { Skeleton } from "@/components/ui/skeleton"
import { Switch } from "@/components/ui/switch"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"
import { EmptyState } from "@/components/ikas/empty-state"
import { NumberStepper } from "@/components/ikas/number-stepper"
import { SettingRow } from "@/components/ikas/setting-row"
import { SwapText } from "@/components/ikas/swap-text"

type CapacityDay = {
  /** Calendar day as "YYYY-MM-DD". Unique in the list. */
  date: string
  /** Orders you can deliver that day. */
  capacity: number
  /** Orders already taken for that day. Can be above `capacity`. */
  booked: number
  /** False when customers cannot pick the day. */
  open: boolean
  /** The booked orders by time of day, e.g. `{ label: "09–12", booked: 18 }`. */
  slots?: { label: string; booked: number }[]
}

// A calendar day has no time zone. Read and written as UTC, it is the same day on the server and in every browser.
const asDate = (date: string) => new Date(`${date}T00:00:00Z`)
const shortDay = new Intl.DateTimeFormat("tr-TR", { weekday: "short", timeZone: "UTC" })
const fullDay = new Intl.DateTimeFormat("tr-TR", { day: "numeric", month: "long", weekday: "long", timeZone: "UTC" })
const inOrder = (days: CapacityDay[]) => [...days].sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0))

/** Orders that still fit; 0 on a closed day. */
const freePlaces = (day: CapacityDay) => (day.open ? Math.max(0, day.capacity - day.booked) : 0)

/** The first day a customer can still pick, or null when there is none in the list. */
const firstFreeDay = (days: CapacityDay[]) => inOrder(days).find((day) => freePlaces(day) > 0) ?? null

type DeliveryCapacityLabels = {
  /** Before the first free day. */
  firstFree: string
  /** No day in the list can be picked. */
  noneFree: string
  noneFreeHint: string
  days: string
  /** Under a column. */
  free: (places: number) => string
  full: string
  over: (orders: number) => string
  closed: string
  /** Accessible name of a column. `state` is one of the four above. */
  day: (date: string, booked: number, capacity: number, state: string) => string
  openDay: (date: string) => string
  openHint: string
  /** The hint of a closed day that already has orders. */
  closedWithOrders: (booked: number) => string
  capacity: string
  booked: (orders: number) => string
  bookedOver: (orders: number, over: number) => string
  /** Rows of the tooltip. */
  bookedRow: string
  freeRow: string
  overRow: string
  emptyTitle: string
  emptyDescription: string
}

const defaultLabels: DeliveryCapacityLabels = {
  firstFree: "Şimdi sipariş veren müşterinin seçebileceği ilk gün:",
  noneFree: "Müşteri şu an teslimat günü seçemiyor.",
  noneFreeHint: "Listedeki günlerin hepsi dolu ya da kapalı. Bir günün kapasitesini artırın veya kapalı bir günü açın.",
  days: "Teslimat günü",
  free: (places) => `${formatCount(places)} yer`,
  full: "Dolu",
  over: (orders) => `${formatCount(orders)} fazla`,
  closed: "Kapalı",
  day: (date, booked, capacity, state) => `${date}: ${formatCount(booked)} sipariş, kapasite ${formatCount(capacity)}, ${state}`,
  openDay: (date) => `${date} teslimat var`,
  openHint: "Kapatırsanız müşteri bu günü seçemez",
  closedWithOrders: (booked) => `Alınmış ${formatCount(booked)} sipariş yine teslim edilmeli, yalnız yenisi alınmaz`,
  capacity: "Günlük kapasite",
  booked: (orders) => `${formatCount(orders)} sipariş alınmış`,
  bookedOver: (orders, over) => `${formatCount(orders)} sipariş alınmış, ${formatCount(over)} tanesi kapasitenin üstünde`,
  bookedRow: "Alınan sipariş",
  freeRow: "Boş yer",
  overRow: "Kapasite üstü",
  emptyTitle: "Teslimat günü yok",
  emptyDescription: "Teslimat günleri belirlendiğinde doluluk burada görünür.",
}

type DeliveryCapacityProps = Omit<React.ComponentProps<"div">, "children"> & {
  /** The days to plan, starting with the first one a customer could still get. Leave out days that are already past the cut-off. */
  days: CapacityDay[]
  /** Called with all days after a day is opened, closed or gets another capacity. */
  onDaysChange: (days: CapacityDay[]) => void
  /** Orders added or removed per click. A typed capacity is rounded to it. */
  step?: number
  /** Highest capacity of one day. */
  maxCapacity?: number
  /** Shows a skeleton instead of the days. */
  loading?: boolean
  /** Replaces the built-in Turkish texts. */
  labels?: Partial<DeliveryCapacityLabels>
}

/** How full each delivery day is, and the answer that matters: the first day a customer can still pick. */
function DeliveryCapacity({ days, onDaysChange, step = 1, maxCapacity = 500, loading = false, labels: labelsProp, className, ...props }: DeliveryCapacityProps) {
  const labels = { ...defaultLabels, ...labelsProp }
  const id = React.useId()
  const [picked, setPicked] = React.useState<string | null>(null)
  const ordered = inOrder(days)
  const day = ordered.find((item) => item.date === picked) ?? ordered[0]

  if (loading || !day)
    return (
      <div data-slot="delivery-capacity" aria-busy={loading || undefined} className={cn("w-full min-w-0", className)} {...props}>
        {loading ? <LoadingDays /> : <EmptyState media={<CalendarXIcon />} title={labels.emptyTitle} description={labels.emptyDescription} />}
      </div>
    )

  const first = firstFreeDay(ordered)
  // One scale for all days, so a tall outline means a day that takes more.
  const top = Math.max(1, ...ordered.map((item) => Math.max(item.capacity, item.booked)))
  const change = (patch: Partial<CapacityDay>) => onDaysChange(days.map((item) => (item.date === day.date ? { ...item, ...patch } : item)))
  const over = (item: CapacityDay) => Math.max(0, item.booked - item.capacity)
  const state = (item: CapacityDay) => (!item.open ? labels.closed : over(item) > 0 ? labels.over(over(item)) : freePlaces(item) === 0 ? labels.full : labels.free(freePlaces(item)))
  const fullName = fullDay.format(asDate(day.date))
  const slots = day.booked > 0 && day.slots?.length ? ` (${day.slots.map((slot) => `${slot.label}: ${formatCount(slot.booked)}`).join(", ")})` : ""

  return (
    <div data-slot="delivery-capacity" className={cn("@container flex w-full min-w-0 flex-col gap-5", className)} {...props}>
      <div role="status" className={cn(statusTint[first ? "neutral" : "warning"], "flex items-start gap-2.5 rounded-lg bg-(--s-subtle) px-4 py-3 text-sm")}>
        {first ? <TruckIcon aria-hidden className="mt-0.5 size-4 shrink-0 text-(--s-icon)" /> : <TriangleAlertIcon aria-hidden className="mt-0.5 size-4 shrink-0 text-(--s-icon)" />}
        {first ? (
          <p className="flex min-w-0 flex-wrap gap-x-2.5">
            {labels.firstFree}
            <SwapText className="font-medium">{fullDay.format(asDate(first.date))}</SwapText>
          </p>
        ) : (
          <div className="flex min-w-0 flex-col gap-0.5">
            <p className="font-medium text-(--s-title)">{labels.noneFree}</p>
            <p className="text-(--s-body)">{labels.noneFreeHint}</p>
          </div>
        )}
      </div>

      {/* More days than fit scroll here, not on the page. The padding keeps the focus ring inside. */}
      <div className="-mx-1 overflow-x-auto p-1">
        <RadioGroupPrimitive.Root aria-label={labels.days} value={day.date} onValueChange={setPicked} className="grid auto-cols-[minmax(max-content,1fr)] grid-flow-col gap-1 @md:gap-2">
          {ordered.map((item) => {
            const full = item.open && item.booked >= item.capacity
            const height = Math.max(item.capacity, item.booked)
            return (
              <Tooltip key={item.date}>
                <TooltipTrigger asChild>
                  <RadioGroupPrimitive.Item
                    value={item.date}
                    aria-label={labels.day(fullDay.format(asDate(item.date)), item.booked, item.capacity, state(item))}
                    className="group/day flex min-w-11 flex-col items-center gap-2 rounded-lg px-1 pt-3 pb-2.5 transition-[background-color] duration-150 outline-none hover:bg-muted/60 focus-visible:ring-3 focus-visible:ring-ring/40 aria-checked:bg-muted motion-reduce:transition-none"
                  >
                    <span className="flex h-32 w-full max-w-10 items-end px-1 @md:px-0">
                      {/* The outline is what fits that day, the fill is what is booked. */}
                      <span
                        className={cn("relative w-full overflow-hidden rounded-md bg-foreground/8 transition-[height] duration-200 ease-(--ease-out) motion-reduce:transition-none", !item.open && "opacity-50")}
                        style={{ height: `${(height / top) * 100}%` }}
                      >
                        <span
                          className={cn("absolute inset-x-0 bottom-0 transition-[height,background-color] duration-200 ease-(--ease-out) motion-reduce:transition-none", full ? "bg-warning" : "bg-foreground/70")}
                          style={{ height: `${(item.booked / Math.max(1, height)) * 100}%` }}
                        />
                      </span>
                    </span>
                    <span className="flex max-w-full flex-col items-center gap-0.5">
                      <span className="-mx-1 rounded-md px-1 text-sm leading-5.5 font-medium whitespace-nowrap transition-colors duration-150 group-aria-checked/day:bg-foreground group-aria-checked/day:text-background motion-reduce:transition-none">
                        {asDate(item.date).getUTCDate()} {shortDay.format(asDate(item.date))}
                      </span>
                      <span className={cn("text-xs whitespace-nowrap", full ? "text-warning-subtle-foreground" : "text-muted-foreground")}>{state(item)}</span>
                    </span>
                  </RadioGroupPrimitive.Item>
                </TooltipTrigger>
                <TooltipContent side="top" sideOffset={8} className="w-52 flex-col items-stretch gap-2 px-3 py-2.5 font-normal">
                  <DayDetail day={item} labels={labels} />
                </TooltipContent>
              </Tooltip>
            )
          })}
        </RadioGroupPrimitive.Root>
      </div>

      <div className="divide-y rounded-lg border px-4">
        <SettingRow
          className="first:pt-3.5"
          title={labels.openDay(fullName)}
          htmlFor={`${id}-open`}
          description={!day.open && day.booked > 0 ? labels.closedWithOrders(day.booked) : labels.openHint}
          control={<Switch id={`${id}-open`} checked={day.open} onCheckedChange={(open) => change({ open })} />}
        />
        <SettingRow
          className="gap-4 last:pb-3.5"
          title={labels.capacity}
          description={(over(day) > 0 ? labels.bookedOver(day.booked, over(day)) : labels.booked(day.booked)) + slots}
          control={<NumberStepper label={`${fullName}: ${labels.capacity}`} value={day.capacity} step={step} min={0} max={maxCapacity} onValueChange={(capacity) => change({ capacity })} />}
        />
      </div>
    </div>
  )
}

/** The numbers behind one column: how full, and when in the day. */
function DayDetail({ day, labels }: { day: CapacityDay; labels: DeliveryCapacityLabels }) {
  const left = day.capacity - day.booked
  const rows: [string, string][] = [
    [labels.bookedRow, formatCount(day.booked)],
    [labels.capacity, day.open ? formatCount(day.capacity) : labels.closed],
  ]
  if (day.open) rows.push(left >= 0 ? [labels.freeRow, formatCount(left)] : [labels.overRow, formatCount(-left)])
  return (
    <>
      <span className="font-medium">{fullDay.format(asDate(day.date))}</span>
      <span className="flex flex-col gap-0.5">
        {rows.map(([label, value]) => (
          <span key={label} className="flex justify-between gap-4">
            <span className="text-background/75">{label}</span>
            <span className="tabular-nums">{value}</span>
          </span>
        ))}
      </span>
      {day.slots && day.slots.length > 0 && day.booked > 0 && (
        <span className="grid grid-cols-[auto_1fr_auto] items-center gap-x-2 gap-y-1.5 border-t border-background/20 pt-2">
          {day.slots.map((slot) => (
            <React.Fragment key={slot.label}>
              <span className="text-background/75">{slot.label}</span>
              <span className="h-1 overflow-hidden rounded-full bg-background/20">
                <span className="block h-full rounded-full bg-background" style={{ width: `${Math.min(100, (slot.booked / day.booked) * 100)}%` }} />
              </span>
              <span className="text-right tabular-nums">{formatCount(slot.booked)}</span>
            </React.Fragment>
          ))}
        </span>
      )}
    </>
  )
}

/** Six columns: the days are not known yet. */
function LoadingDays() {
  return (
    <div className="flex flex-col gap-5">
      <Skeleton className="h-11 rounded-lg" />
      <div className="grid grid-cols-6 gap-2 px-1">
        {["h-20", "h-24", "h-20", "h-32", "h-32", "h-10"].map((height, index) => (
          <div key={index} className="flex flex-col items-center gap-2 pt-3 pb-2.5">
            <span className="flex h-32 w-full max-w-10 items-end">
              <Skeleton className={cn("w-full", height)} />
            </span>
            <Skeleton className="h-4 w-10 max-w-full" />
            <Skeleton className="h-3 w-8 max-w-full" />
          </div>
        ))}
      </div>
      <Skeleton className="h-34 rounded-lg" />
    </div>
  )
}

export { DeliveryCapacity, firstFreeDay, type CapacityDay, type DeliveryCapacityLabels, type DeliveryCapacityProps }
