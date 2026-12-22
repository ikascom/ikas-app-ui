"use client"

import * as React from "react"
import { createPortal } from "react-dom"
import { CalendarXIcon, TriangleAlertIcon, TruckIcon } from "lucide-react"
import { RadioGroup as RadioGroupPrimitive } from "radix-ui"

import { formatCount } from "@/lib/store-format"
import { statusTint } from "@/lib/status"
import { cn } from "@/lib/utils"
import { Skeleton } from "@/components/ui/skeleton"
import { Switch } from "@/components/ui/switch"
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
  /** Highest capacity of one day. A day that is saved with more keeps its value. */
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
  const glance = useGlance()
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
        <RadioGroupPrimitive.Root aria-label={labels.days} value={day.date} onValueChange={setPicked} {...glance.group} className="grid auto-cols-[minmax(max-content,1fr)] grid-flow-col gap-1 @md:gap-2">
          {ordered.map((item) => {
            const full = item.open && item.booked >= item.capacity
            const height = Math.max(item.capacity, item.booked)
            return (
              <RadioGroupPrimitive.Item
                key={item.date}
                {...glance.item(item.date)}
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
            )
          })}
        </RadioGroupPrimitive.Root>
      </div>
      <DayGlance days={ordered} glance={glance.state} labels={labels} />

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
          control={<NumberStepper label={`${fullName}: ${labels.capacity}`} value={day.capacity} step={step} min={0} max={Math.max(maxCapacity, day.capacity)} onValueChange={(capacity) => change({ capacity })} />}
        />
      </div>
    </div>
  )
}

type Glance = {
  date: string
  open: boolean
  /** Middle of the column, and its upper and lower edge on the screen. */
  x: number
  top: number
  bottom: number
  /** The bubble was already open and the pointer moved on: it travels. Otherwise it appears in place. */
  travels: boolean
}

/** Intent before the first bubble, and the time a pointer may leave the row without losing it. */
const OPEN_DELAY = 200
const CLOSE_DELAY = 80

/** A new text is there at once and only gains its full color: passing over many days never piles up old ones. */
const Fresh = ({ children }: { children: string }) => (
  <span key={children} className="inline-block animate-in duration-160 ease-out fade-in-30">
    {children}
  </span>
)

/** One bubble for the whole row: follows the pointer from day to day, lands at once for the keyboard. */
function useGlance() {
  const [state, setState] = React.useState<Glance | null>(null)
  const timer = React.useRef<number>(undefined)
  const over = React.useRef<string | null>(null)
  const open = state?.open ?? false

  const close = React.useCallback(() => {
    window.clearTimeout(timer.current)
    over.current = null
    setState((last) => last && { ...last, open: false })
  }, [])

  React.useEffect(() => () => window.clearTimeout(timer.current), [])

  React.useEffect(() => {
    if (!open) return
    const events = new AbortController()
    const { signal } = events
    // The bubble is tied to where the column was; once that moves it is wrong.
    window.addEventListener("scroll", close, { capture: true, passive: true, signal })
    window.addEventListener("resize", close, { signal })
    window.addEventListener("keydown", (event) => event.key === "Escape" && close(), { signal })
    return () => events.abort()
  }, [open, close])

  function show(date: string, node: HTMLElement, by: "pointer" | "key") {
    const box = node.getBoundingClientRect()
    const x = box.left + box.width / 2
    setState((last) => ({ date, open: true, x, top: box.top, bottom: box.bottom, travels: by === "pointer" && (last?.open ?? false) }))
  }

  return {
    state,
    group: {
      onPointerLeave: () => {
        window.clearTimeout(timer.current)
        timer.current = window.setTimeout(close, CLOSE_DELAY)
      },
    },
    item: (date: string) => ({
      // A real move, not a page that scrolled under a resting pointer. Touch reads the panel below instead.
      onPointerMove: (event: React.PointerEvent<HTMLElement>) => {
        if (event.pointerType !== "mouse" || (event.movementX === 0 && event.movementY === 0)) return
        const node = event.currentTarget
        window.clearTimeout(open ? timer.current : undefined)
        if (over.current === date) return
        over.current = date
        window.clearTimeout(timer.current)
        if (open) show(date, node, "pointer")
        else timer.current = window.setTimeout(() => show(date, node, "pointer"), OPEN_DELAY)
      },
      onFocus: (event: React.FocusEvent<HTMLElement>) => {
        if (event.currentTarget.matches(":focus-visible")) show(date, event.currentTarget, "key")
      },
      // Picking another day moves the focus within the row; the bubble under the pointer stays.
      onBlur: (event: React.FocusEvent<HTMLElement>) => {
        if (!(event.relatedTarget instanceof HTMLElement) || event.relatedTarget.role !== "radio") close()
      },
    }),
  }
}

const GLANCE_WIDTH = 208

/**
 * The numbers behind one column: how full, and when in the day. The same bubble travels between days and its
 * numbers and bars change in place, so two days can be compared by moving the pointer. Hidden from screen
 * readers: every day already says this in its name, and the panel below has the hours.
 */
function DayGlance({ days, glance, labels }: { days: CapacityDay[]; glance: Glance | null; labels: DeliveryCapacityLabels }) {
  const content = React.useRef<HTMLDivElement>(null)
  const [height, setHeight] = React.useState<number>()
  const day = days.find((item) => item.date === glance?.date)

  React.useLayoutEffect(() => {
    const node = content.current
    if (!node) return
    const measure = () => setHeight(node.offsetHeight)
    measure()
    const observer = new ResizeObserver(measure)
    observer.observe(node)
    return () => observer.disconnect()
  }, [day])

  if (!glance || !day) return null
  const { open, travels } = glance
  const left = Math.min(window.innerWidth - GLANCE_WIDTH - 8, Math.max(8, glance.x - GLANCE_WIDTH / 2))
  const above = glance.top > (height ?? 200) + 16
  const free = day.capacity - day.booked
  const slots = day.booked > 0 ? (day.slots ?? []) : []
  const row = "flex justify-between gap-4"

  return createPortal(
    <div
      aria-hidden
      data-slot="delivery-capacity-glance"
      className={cn("pointer-events-none fixed left-0 z-50 motion-reduce:transition-none", travels && "transition-transform duration-240 ease-(--ease-out)")}
      style={{ width: GLANCE_WIDTH, transform: `translateX(${left}px)`, ...(above ? { bottom: window.innerHeight - glance.top + 8 } : { top: glance.bottom + 8 }) }}
    >
      <div
        className={cn(
          "overflow-hidden rounded-lg bg-foreground text-xs text-background shadow-[0_2px_6px_0_var(--shade-2)] motion-reduce:scale-100! motion-reduce:transition-opacity",
          travels ? "transition-[height,opacity,scale,visibility] duration-240 ease-(--ease-out)" : "transition-[opacity,scale,visibility] duration-125 ease-(--ease-reveal) starting:scale-96 starting:opacity-0",
          !open && "invisible scale-98 opacity-0 duration-100"
        )}
        style={{ height, transformOrigin: `${glance.x - left}px ${above ? "100%" : "0%"}` }}
      >
        <div ref={content} className="flex flex-col gap-2 px-3 py-2.5">
          <span className="font-medium">
            <Fresh>{fullDay.format(asDate(day.date))}</Fresh>
          </span>
          <div className="flex flex-col gap-0.5 tabular-nums">
            <span className={row}>
              <span className="text-background/75">{labels.bookedRow}</span>
              <Fresh>{formatCount(day.booked)}</Fresh>
            </span>
            <span className={row}>
              <span className="text-background/75">{labels.capacity}</span>
              <Fresh>{day.open ? formatCount(day.capacity) : labels.closed}</Fresh>
            </span>
            {day.open && (
              <span className={row}>
                <span className="text-background/75">{free >= 0 ? labels.freeRow : labels.overRow}</span>
                <Fresh>{formatCount(Math.abs(free))}</Fresh>
              </span>
            )}
          </div>
          {slots.length > 0 && (
            <div className="grid grid-cols-[auto_1fr_auto] items-center gap-x-2 gap-y-1.5 border-t border-background/20 pt-2 tabular-nums">
              {slots.map((slot) => (
                <React.Fragment key={slot.label}>
                  <span className="text-background/75">{slot.label}</span>
                  <span className="h-1 overflow-hidden rounded-full bg-background/20">
                    <span
                      className="block h-full rounded-full bg-background transition-[width] duration-240 ease-(--ease-out) motion-reduce:transition-none"
                      style={{ width: `${Math.min(100, (slot.booked / day.booked) * 100)}%` }}
                    />
                  </span>
                  <span className="min-w-5 text-right">
                    <Fresh>{formatCount(slot.booked)}</Fresh>
                  </span>
                </React.Fragment>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>,
    document.body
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
