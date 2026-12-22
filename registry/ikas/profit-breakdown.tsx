"use client"

import * as React from "react"
import { CircleAlertIcon, ReceiptTextIcon } from "lucide-react"

import { cn } from "@/lib/utils"
import { formatMoney as formatExactMoney } from "@/lib/store-format"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { AnimatedNumber } from "@/components/ikas/animated-number"
import { EmptyState } from "@/components/ikas/empty-state"

type ProfitCost = {
  id: string
  /** What the money went to, e.g. "Kargo". */
  label: string
  /** Total of the period, as a positive number. A credit is negative. */
  amount: number
  /** Share of revenue in the period before, 0–100. Adds the change column. */
  before?: number
  /**
   * Set when part of the cost is unknown. The row says why and the result counts as an estimate. With an
   * `amount` of 0 the row shows "Bilinmiyor" instead of a zero. `onAction` adds a button that leads to the fix.
   */
  missing?: { text: string; actionLabel?: string; onAction?: () => void }
}

type ProfitBreakdownLabels = {
  profit: string
  loss: string
  /** Added to the result while a cost is missing. */
  estimated: string
  /** The sentence under the result. `hundred` is 100 and `part` the share of it, both written as money. */
  kept: (part: string, hundred: string) => string
  lost: (part: string, hundred: string) => string
  /** The sentence when profit and loss both round to nothing. */
  breakEven: string
  /** The sentence when there are costs but no revenue. */
  costsWithoutSales: string
  /** Under the bar, below the green part. */
  left: (share: string) => string
  /** Under the bar in a loss, below the mark where revenue ends. */
  revenueEnds: string
  costColumn: string
  amountColumn: string
  shareColumn: string
  changeColumn: string
  revenue: string
  unknown: string
  /** Default text of a missing cost's button. */
  fix: string
  unchanged: string
  /** Change in points of revenue share. Never 0. */
  change: (points: number) => string
  emptyTitle: string
  emptyDescription: string
  errorTitle: string
  errorDescription: string
}

const defaultLabels: ProfitBreakdownLabels = {
  profit: "Net kâr",
  loss: "Net zarar",
  estimated: "tahmini",
  kept: (part, hundred) => `Her ${hundred}'lük satıştan size ${part} kalıyor.`,
  lost: (part, hundred) => `Her ${hundred}'lük satışta cebinizden ${part} çıkıyor.`,
  breakEven: "Gelir ve gider neredeyse eşit.",
  costsWithoutSales: "Bu dönemde satış yok, giderler cebinizden çıktı.",
  left: (share) => `Size kalan ${share}`,
  revenueEnds: "Ciro burada bitiyor",
  costColumn: "Nereye gitti",
  amountColumn: "Tutar",
  shareColumn: "Pay",
  changeColumn: "Geçen aya göre",
  revenue: "Ciro",
  unknown: "Bilinmiyor",
  fix: "Tamamla",
  unchanged: "aynı",
  change: (points) => `${points > 0 ? "+" : "−"}${Math.abs(points)} puan`,
  emptyTitle: "Bu dönemde satış yok",
  emptyDescription: "İlk siparişle birlikte cironun nereye gittiği burada görünür.",
  errorTitle: "Kâr bilgisi yüklenemedi",
  errorDescription: "Bağlantınızı kontrol edip tekrar deneyin.",
}

/** Kuruş is noise in a summary, so the default writes whole lira. */
const wholeMoney = (value: number) => formatExactMoney(Math.round(value))
const percent = (value: number) => `%${Math.round(value)}`
/** A rise under this many points is noise from month to month, not news. */
const NOTABLE = 5

type ProfitBreakdownProps = Omit<React.ComponentProps<"div">, "children"> & {
  /** Sales of the period. */
  revenue: number
  /** Where the money went, largest or most familiar first. The order is kept. */
  costs: ProfitCost[]
  /** Shows every amount per unit instead of as a total, e.g. `{ count: 312, label: "sipariş başına" }`. */
  per?: { count: number; label: string }
  /** Shows a skeleton. `revenue` and `costs` are not read. */
  loading?: boolean
  /** The numbers failed to load. `true` uses the default message; a string or node becomes its description. `loading` wins while set. */
  error?: React.ReactNode
  /** Adds "Tekrar dene" to the error state. Set `loading` while the retry runs. */
  onRetry?: () => void
  /** Writes amounts. Turkish lira without kuruş by default. */
  formatMoney?: (value: number) => string
  /** Replaces the built-in Turkish texts. */
  labels?: Partial<ProfitBreakdownLabels>
}

/**
 * What is left of a sale. The answer first, then one bar cut into where the money went, then the same cuts as a
 * table. Costs share one neutral on purpose: their names are in the table, and only the result needs a color.
 */
function ProfitBreakdown({ revenue, costs, per, loading = false, error, onRetry, formatMoney = wholeMoney, labels: labelsProp, className, ...props }: ProfitBreakdownProps) {
  const labels = { ...defaultLabels, ...labelsProp }
  const failed = Boolean(error)
  const sold = revenue > 0

  return (
    <div data-slot="profit-breakdown" aria-busy={loading || undefined} className={cn("@container w-full min-w-0", className)} {...props}>
      {loading ? (
        <LoadingBreakdown labels={labels} />
      ) : failed ? (
        <EmptyState status="danger" title={labels.errorTitle} description={error === true ? labels.errorDescription : error} onRetry={onRetry} />
      ) : !sold && costs.every((cost) => cost.amount === 0) ? (
        <EmptyState media={<ReceiptTextIcon />} title={labels.emptyTitle} description={labels.emptyDescription} />
      ) : (
        <Breakdown revenue={revenue} costs={costs} per={per} formatMoney={formatMoney} labels={labels} />
      )}
    </div>
  )
}

type BreakdownProps = Required<Pick<ProfitBreakdownProps, "revenue" | "costs" | "formatMoney">> & Pick<ProfitBreakdownProps, "per"> & { labels: ProfitBreakdownLabels }

function Breakdown({ revenue, costs, per, formatMoney, labels }: BreakdownProps) {
  const [active, setActive] = React.useState<string | null>(null)
  const spent = costs.reduce((sum, cost) => sum + cost.amount, 0)
  const net = revenue - spent
  const loss = net < 0
  const sold = revenue > 0
  const count = per && per.count > 0 ? per.count : 1
  const compared = costs.some((cost) => cost.before !== undefined)
  const columns = compared ? 4 : 3
  const of = (amount: number) => (amount / revenue) * 100
  const share = (amount: number) => (sold ? percent(of(amount)) : "–")
  // A real minus sign, and none in front of an amount that is written as zero.
  const signed = (value: number) => {
    const text = formatMoney(Math.abs(value))
    return value < 0 && text !== formatMoney(0) ? `−${text}` : text
  }
  const inHundred = Math.round(Math.abs(of(net)))
  const sentence = !sold
    ? labels.costsWithoutSales
    : inHundred === 0
      ? labels.breakEven
      : (loss ? labels.lost : labels.kept)(formatMoney(inHundred), formatMoney(100))

  // A credit has no length of its own in the bar. In a loss the costs are longer than the revenue, so they set
  // the scale and revenue becomes a mark on it.
  const drawn = costs.filter((cost) => cost.amount > 0)
  const revenueAt = Math.min(100, (Math.max(0, revenue) / Math.max(1, drawn.reduce((sum, cost) => sum + cost.amount, 0))) * 100)
  const hover = (id: string) => ({ onPointerEnter: () => setActive(id), onPointerLeave: () => setActive(null) })

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-1">
        <span className="text-sm text-muted-foreground">
          {loss ? labels.loss : labels.profit}
          {per && `, ${per.label}`}
          {costs.some((cost) => cost.missing) && ` (${labels.estimated})`}
        </span>
        <AnimatedNumber
          value={net / count}
          format={signed}
          className={cn("max-w-full self-start text-[32px] leading-none font-semibold tracking-[-0.03em] @max-xs:text-2xl", loss && "text-danger-subtle-foreground")}
        />
        <span className="pt-1 text-sm">{sentence}</span>
      </div>

      {/* The table says all of this in words. */}
      <div aria-hidden className="flex flex-col gap-2">
        <div className="relative flex h-11 gap-0.5">
          {drawn.map((cost, index) => (
            // The name wraps to a second, hidden line where it does not fit; the table below names them all.
            <span
              key={cost.id}
              {...hover(cost.id)}
              className={cn(
                "flex min-w-1 flex-wrap items-center overflow-hidden bg-foreground/20 text-xs whitespace-nowrap transition-[flex-grow,background-color,color] duration-300 ease-(--ease-out) first:rounded-l-lg motion-reduce:transition-none",
                net <= 0 && index === drawn.length - 1 && "rounded-r-lg",
                active === cost.id && "bg-foreground/75 text-background"
              )}
              style={{ flex: `${cost.amount} 0 0` }}
            >
              <span className="h-full w-0" />
              <span className="px-2.5">{cost.label}</span>
            </span>
          ))}
          {net > 0 && (
            <span
              className="rounded-r-lg bg-success transition-[flex-grow] duration-300 ease-(--ease-out) first:rounded-l-lg motion-reduce:transition-none"
              style={{ flex: `${net} 0 0` }}
            />
          )}
          {loss && sold && (
            <span
              className="absolute -inset-y-1 w-0.5 -translate-x-1/2 rounded-full bg-danger shadow-[0_0_0_2px_var(--card)] transition-[left] duration-300 ease-(--ease-out) motion-reduce:transition-none"
              style={{ left: `${revenueAt}%` }}
            />
          )}
        </div>
        {sold && (
          <div className="relative h-5 text-[13px] tabular-nums">
            {loss ? (
              // Shifted by its own share, so it stays inside the bar at both ends.
              <span className="absolute whitespace-nowrap text-danger-subtle-foreground" style={{ left: `${revenueAt}%`, transform: `translateX(-${revenueAt}%)` }}>
                {labels.revenueEnds}
              </span>
            ) : (
              <span className="absolute right-0 text-success-subtle-foreground">{labels.left(percent(of(net)))}</span>
            )}
          </div>
        )}
      </div>

      <table className="w-full text-sm">
        <TableHead labels={labels} compared={compared} />
        {costs.map((cost) => {
          const change = cost.before === undefined || !sold ? null : Math.round(of(cost.amount)) - Math.round(cost.before)
          const unknown = cost.amount === 0 && Boolean(cost.missing)
          return (
            <tbody key={cost.id} {...hover(cost.id)} className={cn("border-t tabular-nums transition-colors duration-100", active === cost.id && "bg-muted/70")}>
              <tr className={cn("align-top *:pt-2.5", !cost.missing && "*:pb-2.5")}>
                <th scope="row" className="text-left font-normal break-words">
                  {cost.label}
                </th>
                <td className="pl-3 text-right">{unknown ? <span className="text-muted-foreground">{labels.unknown}</span> : signed(cost.amount / count)}</td>
                <td className="pl-3 text-right">{unknown ? "–" : share(cost.amount)}</td>
                {compared && (
                  <td className={cn("pl-3 text-right", change !== null && change >= NOTABLE ? "font-medium text-danger-subtle-foreground" : "text-muted-foreground")}>
                    {change === null || unknown ? "–" : change === 0 ? labels.unchanged : labels.change(change)}
                  </td>
                )}
              </tr>
              {cost.missing && (
                <tr>
                  <td colSpan={columns} className="pb-2.5">
                    <span className="flex items-start gap-1.5 text-[13px] text-warning-subtle-foreground">
                      <CircleAlertIcon aria-hidden className="mt-0.75 size-3.5 shrink-0" />
                      <span className="flex flex-wrap items-center gap-x-1.5">
                        {cost.missing.text}
                        {cost.missing.onAction && (
                          <Button type="button" variant="link" size="xs" color="amber" className="min-h-6" onClick={cost.missing.onAction}>
                            {cost.missing.actionLabel ?? labels.fix}
                          </Button>
                        )}
                      </span>
                    </span>
                  </td>
                </tr>
              )}
            </tbody>
          )
        })}
        <tbody className="border-t border-border-strong tabular-nums">
          <tr className="font-medium *:pt-3">
            <th scope="row" className="text-left font-medium">
              {labels.revenue}
            </th>
            <td className="pl-3 text-right">{signed(revenue / count)}</td>
            <td className="pl-3 text-right">{sold ? "%100" : "–"}</td>
            {compared && <td />}
          </tr>
        </tbody>
      </table>
    </div>
  )
}

function TableHead({ labels, compared }: { labels: ProfitBreakdownLabels; compared: boolean }) {
  return (
    <thead>
      <tr className="align-bottom text-[13px] text-muted-foreground *:pb-2 *:font-normal">
        <th scope="col" className="text-left">
          {labels.costColumn}
        </th>
        <th scope="col" className="pl-3 text-right @lg:w-28">
          {labels.amountColumn}
        </th>
        <th scope="col" className="pl-3 text-right @lg:w-20">
          {labels.shareColumn}
        </th>
        {compared && (
          <th scope="col" className="w-20 pl-3 text-right @lg:w-32">
            {labels.changeColumn}
          </th>
        )}
      </tr>
    </thead>
  )
}

/** The rows are not known yet, so their sizes are by hand; the column names are real. */
function LoadingBreakdown({ labels }: { labels: ProfitBreakdownLabels }) {
  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-1">
        <span className="text-sm text-muted-foreground">{labels.profit}</span>
        <Skeleton className="h-8 w-36" />
        <Skeleton className="mt-2 h-4 w-60 max-w-full" />
      </div>
      <div className="flex flex-col gap-2">
        <Skeleton className="h-11 rounded-lg" />
        <Skeleton className="h-4 w-24 self-end" />
      </div>
      <table className="w-full text-sm">
        <TableHead labels={labels} compared={false} />
        <tbody>
          {["w-24", "w-14", "w-20", "w-16"].map((width) => (
            <tr key={width} className="border-t *:h-10">
              <td>
                <Skeleton className={cn("h-4", width)} />
              </td>
              <td>
                <Skeleton className="ml-auto h-4 w-16" />
              </td>
              <td>
                <Skeleton className="ml-auto h-4 w-9" />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

export { ProfitBreakdown, type ProfitBreakdownLabels, type ProfitBreakdownProps, type ProfitCost }
