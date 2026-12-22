"use client"

import * as React from "react"
import { CheckIcon, CircleAlertIcon } from "lucide-react"

import { formatCount, formatMoney as defaultFormatMoney } from "@/lib/store-format"
import { cn } from "@/lib/utils"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { Meter } from "@/components/ikas/meter"
import { SegmentedControl } from "@/components/ikas/segmented-control"

type PlanCycle = "monthly" | "yearly"

type Plan = {
  id: string
  name: string
  /** Price of a month when paid monthly. */
  price: number
  /** Price of a month when paid for a year. With it on any plan the monthly and yearly switch shows. */
  yearlyPrice?: number
  /** Included units per month; `null` when unlimited. */
  limit: number | null
  /** What else is included. The limit is written by the component. */
  features?: string[]
  /** Why the merchant can't move to this plan right now, and what to do about it. */
  blocked?: string
}

type PlanUsageLabels = {
  usage: string
  /** Name of the bar. */
  used: (unit: string) => string
  /** After the count when the plan has no limit. */
  unlimited: string
  resets: (when: string) => string
  left: (count: number, unit: string) => string
  runsOut: (when: string) => string
  /** Before `atLimit`, while the limit is still ahead. */
  whenFull: string
  full: string
  plans: string
  cycle: string
  monthly: string
  /** Say what is saved here: "Yıllık, 2 ay bizden". */
  yearly: string
  perMonth: string
  perMonthYearly: string
  current: string
  /** Marks the smallest plan that is large enough, once the limit is near. */
  fits: string
  limit: (limit: number | null, unit: string) => string
  change: (plan: Plan) => string
  /** On the current plan while yearly prices show and it is paid monthly. */
  changeToYearly: string
  currentAction: string
  /** On the current plan while the move to another one is scheduled. */
  stay: string
  nextPayment: (when: string) => string
  /** `amount` is undefined without `getDueToday`. */
  startsNow: (amount?: string) => string
  /** Under `changeToYearly`. */
  yearlyStartsNow: (amount?: string) => string
  startsLater: (when: string) => string
  /** On the plan that is already scheduled. */
  scheduled: string
  /** Shown when `onPlanChange` rejects without a message. */
  error: string
}

const defaultLabels: PlanUsageLabels = {
  usage: "Kullanım",
  used: (unit) => `Bu ayki ${unit}`,
  unlimited: "limitsiz",
  resets: (when) => `${when} sıfırlanır`,
  left: (count, unit) => `Bu ay için ${formatCount(count)} ${unit} kaldı.`,
  runsOut: (when) => `Bu hızla ${when} dolar.`,
  whenFull: "Dolunca:",
  full: "Limit doldu.",
  plans: "Planlar",
  cycle: "Ödeme dönemi",
  monthly: "Aylık",
  yearly: "Yıllık",
  perMonth: "/ ay",
  perMonthYearly: "/ ay, yıllık ödenir",
  current: "Planınız",
  fits: "Bu ayki kullanımınıza yeter",
  limit: (limit, unit) => (limit === null ? `Sınırsız ${unit}` : `Ayda ${formatCount(limit)} ${unit}`),
  change: (plan) => `${plan.name} planına geç`,
  changeToYearly: "Yıllık ödemeye geç",
  currentAction: "Kullandığınız plan",
  stay: "Bu planda kal",
  nextPayment: (when) => `Sonraki ödeme ${when}.`,
  startsNow: (amount) => (amount === undefined ? "Hemen geçerli olur." : `Bugün ${amount} ödersiniz, yeni hakkınız hemen açılır.`),
  yearlyStartsNow: (amount) => (amount === undefined ? "Yıllık ödeme hemen başlar." : `Bugün ${amount} ödersiniz, bir yıl boyunca ek ödeme olmaz.`),
  startsLater: (when) => `${when} geçerli olur, o güne kadar planınız sürer.`,
  scheduled: "Geçiş planlandı",
  error: "Plan değiştirilemedi. Tekrar deneyin.",
}

type PlanUsageProps = Omit<React.ComponentProps<"div">, "children"> & {
  /** What is counted, lower case: "e-posta". */
  unit: string
  /** Units used since the last reset. */
  used: number
  /** Smallest first. */
  plans: Plan[]
  currentPlanId: string
  /** How the current plan is paid. */
  currentCycle?: PlanCycle
  /** The plan that replaces the current one at the next renewal, after the merchant asked for a smaller one. */
  scheduledPlanId?: string
  /** When the count starts again, as read in a sentence: "1 Ocak'ta". */
  resets: string
  /** When the plan is paid again. Defaults to `resets`. */
  renews?: string
  /** Day the limit is reached at the current pace: "26 Aralık'ta". Leave out when it is not reached. */
  runsOut?: string
  /** What stops at the limit and, just as important, what does not. */
  atLimit: string
  /** What the merchant pays today for a larger plan, as your server calculated it. */
  getDueToday?: (plan: Plan, cycle: PlanCycle) => number | undefined
  /** Asks the server for the change, then update `currentPlanId` or `scheduledPlanId`. Reject with an Error to say why not. */
  onPlanChange: (plan: Plan, cycle: PlanCycle) => Promise<unknown>
  /** Usage and plan are still being read. */
  loading?: boolean
  /** Formats prices. Defaults to Turkish lira. */
  formatMoney?: (value: number) => string
  /** Replaces the built-in texts. */
  labels?: Partial<PlanUsageLabels>
}

/** Cells per row, by number of plans. */
const columns: Record<number, string> = { 1: "", 2: "@2xl:grid-cols-2", 3: "@2xl:grid-cols-3", 4: "@xl:grid-cols-2 @5xl:grid-cols-4" }

/**
 * How much is left, when it runs out and what happens then, before any talk of paying. A plan then says
 * what it costs today, not only per month, and a plan that can't be picked says why.
 */
function PlanUsage({
  unit,
  used,
  plans,
  currentPlanId,
  currentCycle = "monthly",
  scheduledPlanId,
  resets,
  renews = resets,
  runsOut,
  atLimit,
  getDueToday,
  onPlanChange,
  loading = false,
  formatMoney = defaultFormatMoney,
  labels,
  className,
  onFocus,
  onBlur,
  ...props
}: PlanUsageProps) {
  const text = { ...defaultLabels, ...labels }
  const id = React.useId()
  const [picked, setPicked] = React.useState<PlanCycle | null>(null)
  const [busy, setBusy] = React.useState<string | null>(null)
  const [failure, setFailure] = React.useState<{ planId: string; message: string } | null>(null)
  const running = React.useRef(false)
  const alive = React.useRef(true)
  const root = React.useRef<HTMLDivElement>(null)
  const hasFocus = React.useRef(false)
  const pressed = React.useRef("")

  React.useEffect(() => {
    alive.current = true
    return () => {
      alive.current = false
    }
  }, [])

  // The pressed button is replaced once the plan is the merchant's; the keyboard goes on from that plan's name.
  React.useEffect(() => {
    if (!hasFocus.current || !pressed.current || document.activeElement !== document.body) return
    root.current?.querySelector<HTMLElement>(`[data-plan="${CSS.escape(pressed.current)}"]`)?.focus({ preventScroll: true })
  })

  const yearly = plans.some((plan) => plan.yearlyPrice !== undefined)
  const cycle = yearly ? (picked ?? currentCycle) : "monthly"
  const at = plans.findIndex((plan) => plan.id === currentPlanId)
  const current = at < 0 ? undefined : plans[at]
  const limit = current?.limit ?? null
  const full = limit !== null && used >= limit
  const near = !full && limit !== null && (runsOut !== undefined || used >= limit * 0.9)
  /** A plan without a yearly price is paid monthly, whichever prices are on screen. */
  const cycleOf = (plan: Plan): PlanCycle => (cycle === "yearly" && plan.yearlyPrice !== undefined ? "yearly" : "monthly")
  /** The smallest larger plan this month's use fits in: the one worth pointing at. */
  const fits = plans.find((plan, index) => index > at && !plan.blocked && (plan.limit === null || plan.limit > used))

  async function change(plan: Plan) {
    if (running.current) return
    running.current = true
    pressed.current = plan.id
    setBusy(plan.id)
    setFailure(null)
    try {
      // Staying on the current plan keeps how it is paid, whichever prices are on screen.
      await onPlanChange(plan, plan.id === currentPlanId && scheduledPlanId ? currentCycle : cycleOf(plan))
    } catch (reason) {
      if (alive.current) setFailure({ planId: plan.id, message: (reason instanceof Error && reason.message) || text.error })
    } finally {
      running.current = false
      if (alive.current) setBusy(null)
    }
  }

  return (
    <div
      ref={root}
      data-slot="plan-usage"
      aria-busy={loading || undefined}
      className={cn("@container flex flex-col gap-8", className)}
      onFocus={(event) => {
        hasFocus.current = true
        onFocus?.(event)
      }}
      onBlur={(event) => {
        hasFocus.current = event.currentTarget.contains(event.relatedTarget)
        onBlur?.(event)
      }}
      {...props}
    >
      <section aria-labelledby={`${id}-usage`} className="flex flex-col gap-3">
        <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
          <h2 id={`${id}-usage`} className="text-[15px] font-semibold">
            {text.usage}
          </h2>
          {!loading && <span className="text-[13px] text-muted-foreground">{text.resets(resets)}</span>}
        </div>
        {loading ? (
          <div className="flex flex-col gap-2">
            <div className="flex justify-between gap-3">
              <Skeleton className="h-5 w-24" />
              <Skeleton className="h-5 w-20" />
            </div>
            <Skeleton className="h-2 rounded-full" />
            <Skeleton className="h-5 w-3/5" />
          </div>
        ) : limit === null ? (
          <p className="text-sm">
            <span className="font-medium tabular-nums">
              {formatCount(used)} {unit}
            </span>
            {/* A plan that is not in the list, such as a retired one, has a limit we do not know. */}
            {current && <span className="text-muted-foreground">, {text.unlimited}</span>}
          </p>
        ) : (
          <Meter
            label={text.used(unit)}
            value={used}
            max={limit}
            status={full ? "danger" : near ? "warning" : "neutral"}
            note={
              <p role="status">
                {(full || (near && runsOut)) && <span className="font-medium text-foreground">{full ? text.full : text.runsOut(runsOut ?? "")} </span>}
                {!full && !runsOut && `${text.left(limit - used, unit)} `}
                {full ? atLimit : near && `${text.whenFull} ${atLimit}`}
              </p>
            }
          />
        )}
      </section>

      {(loading || plans.length > 0) && (
        <section aria-labelledby={`${id}-plans`} className="flex flex-col gap-4">
          <div className="flex min-h-8 flex-wrap items-center justify-between gap-x-4 gap-y-2">
            <h2 id={`${id}-plans`} className="text-[15px] font-semibold">
              {text.plans}
            </h2>
            {yearly && !loading && (
              <SegmentedControl
                size="sm"
                mode="radio"
                aria-label={text.cycle}
                value={cycle}
                onValueChange={(next) => {
                  setPicked(next)
                  setFailure(null)
                }}
                options={[
                  { value: "monthly", label: text.monthly },
                  { value: "yearly", label: text.yearly },
                ]}
              />
            )}
          </div>
          {/* The border color shows through the 1px gaps, so the lines are right however the cells wrap. */}
          <ul className={cn("grid gap-px overflow-hidden rounded-xl border bg-border", columns[loading ? plans.length || 3 : plans.length] ?? "@2xl:grid-cols-3")}>
            {loading
              ? Array.from({ length: plans.length || 3 }, (_, index) => (
                  <li key={index} className="flex flex-col gap-5 bg-card p-5">
                    <div className="flex flex-col gap-2">
                      <Skeleton className="h-5 w-24" />
                      <Skeleton className="h-7 w-32" />
                    </div>
                    <div className="flex flex-1 flex-col gap-2">
                      <Skeleton className="h-4 w-4/5" />
                      <Skeleton className="h-4 w-3/5" />
                      <Skeleton className="h-4 w-2/3" />
                    </div>
                    <Skeleton className="h-9 rounded-lg" />
                  </li>
                ))
              : plans.map((plan, index) => {
                  const mine = plan.id === currentPlanId
                  const scheduled = plan.id === scheduledPlanId && !mine
                  /** On the merchant's own plan the yearly price is still something to move to. */
                  const toYearly = mine && !scheduledPlanId && cycle === "yearly" && currentCycle === "monthly" && plan.yearlyPrice !== undefined
                  const staying = mine && Boolean(scheduledPlanId) && scheduledPlanId !== plan.id
                  const open = (!mine || toYearly || staying) && !scheduled
                  const now = index > at || toYearly
                  const due = open && now ? getDueToday?.(plan, cycleOf(plan)) : undefined
                  const error = failure?.planId === plan.id ? failure.message : undefined
                  const amount = due === undefined ? undefined : formatMoney(due)
                  const note = `${id}-${plan.id}-note`
                  const isYearly = cycle === "yearly" && plan.yearlyPrice !== undefined
                  return (
                    <li key={plan.id} aria-current={mine || undefined} className={cn("flex flex-col gap-5 p-5", mine ? "bg-muted" : "bg-card")}>
                      <div className="flex flex-col gap-1">
                        <h3 data-plan={plan.id} tabIndex={-1} className="flex min-h-6 flex-wrap items-center gap-x-2 gap-y-1 rounded-sm text-sm font-medium outline-none focus-visible:ring-3 focus-visible:ring-ring/30">
                          {plan.name}
                          {mine && <Badge size="sm">{text.current}</Badge>}
                          {scheduled && (
                            <Badge size="sm" status="info">
                              {text.scheduled}
                            </Badge>
                          )}
                          {plan === fits && !scheduled && (full || near) && (
                            <Badge size="sm" status="info">
                              {text.fits}
                            </Badge>
                          )}
                        </h3>
                        <p className="flex flex-wrap items-baseline gap-x-1">
                          <span className="text-2xl font-semibold tracking-[-0.02em] tabular-nums">{formatMoney(isYearly ? (plan.yearlyPrice ?? plan.price) : plan.price)}</span>
                          <span className="text-[13px] text-muted-foreground">{isYearly ? text.perMonthYearly : text.perMonth}</span>
                        </p>
                      </div>
                      <ul className="flex flex-1 flex-col gap-2 text-[13px]">
                        {[text.limit(plan.limit, unit), ...(plan.features ?? [])].map((feature) => (
                          <li key={feature} className="flex items-start gap-2">
                            <CheckIcon aria-hidden className="mt-0.75 size-3.5 shrink-0 text-icon" />
                            {feature}
                          </li>
                        ))}
                      </ul>
                      <div className="flex flex-col gap-2">
                        <Button
                          // A fresh button per state: focus on one that turns disabled would be stuck there.
                          key={open ? "open" : "closed"}
                          type="button"
                          variant={open && plan === fits ? "solid" : "outline"}
                          aria-describedby={note}
                          loading={busy === plan.id}
                          disabled={!open || (!staying && plan.blocked !== undefined) || (busy !== null && busy !== plan.id)}
                          onClick={() => void change(plan)}
                        >
                          {staying ? text.stay : toYearly ? text.changeToYearly : mine ? text.currentAction : text.change(plan)}
                        </Button>
                        {error ? (
                          <p id={note} role="alert" className="flex min-h-8 items-start gap-1.5 text-xs text-danger-subtle-foreground">
                            <CircleAlertIcon aria-hidden className="mt-px size-3.5 shrink-0" />
                            <span className="min-w-0 [overflow-wrap:anywhere]">{error}</span>
                          </p>
                        ) : (
                          <p id={note} className="min-h-8 text-xs text-muted-foreground">
                            {toYearly
                              ? text.yearlyStartsNow(amount)
                              : mine
                                ? text.nextPayment(renews)
                                : (plan.blocked ?? (now ? text.startsNow(amount) : text.startsLater(renews)))}
                          </p>
                        )}
                      </div>
                    </li>
                  )
                })}
          </ul>
        </section>
      )}
    </div>
  )
}

export { PlanUsage, type Plan, type PlanCycle, type PlanUsageLabels, type PlanUsageProps }
