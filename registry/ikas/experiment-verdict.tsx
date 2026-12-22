"use client"

import * as React from "react"
import { CheckIcon } from "lucide-react"

import { conversionRate, experimentResult, type ExperimentArm, type ExperimentResult } from "@/lib/experiment-result"
import { formatCount } from "@/lib/store-format"
import { statusTint, type Status } from "@/lib/status"
import { cn } from "@/lib/utils"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"

type ExperimentVerdictLabels = {
  /** Accessible name of the whole block. */
  region: string
  earlyTitle: string
  earlyText: (daysLeft: number) => string
  tooFewTitle: string
  /** `daysLeft` is 0 at the planned end. */
  tooFewText: (daysLeft: number) => string
  undecidedTitle: string
  /** `leader` is null when both rates are the same. */
  undecidedText: (leader: string | null, daysLeft: number) => string
  winnerTitle: (winner: string) => string
  /** `isCurrent` is true when the version already in use won. */
  winnerText: (isCurrent: boolean) => string
  noWinnerTitle: string
  noWinnerText: (days: number) => string
  /** The button when there is a winner. */
  apply: (winner: string) => string
  /** The button when the test ended without one. */
  finish: string
  finished: string
  /** Shown when `onFinish` rejects without a message. */
  finishError: string
  version: string
  current: string
  visitors: string
  orders: string
  conversion: string
  /** Stands in for the conversion rate before `minDays`, so nobody decides on it. */
  tooEarly: string
}

const defaultLabels: ExperimentVerdictLabels = {
  region: "Test sonucu",
  earlyTitle: "Henüz karar vermeyin",
  earlyText: (daysLeft) => `Hafta içi ile hafta sonu farklı satar. En az ${daysLeft} gün daha bekleyin.`,
  tooFewTitle: "Karar için sipariş az",
  tooFewText: (daysLeft) => (daysLeft > 0 ? "Birkaç sipariş sonucu değiştirebilir. Testi sürdürün." : "Bu sayılarla hangisinin daha iyi sattığı anlaşılmıyor. Şimdiki sürüm kalsın."),
  undecidedTitle: "Sürdürün, sonuç belirsiz",
  undecidedText: (leader, daysLeft) => `${leader ? `${leader} önde görünüyor ama fark hâlâ tesadüf olabilir.` : "Şu an ikisi aynı oranda satıyor."} En geç ${daysLeft} gün sonra karar verirsiniz.`,
  winnerTitle: (winner) => `${winner} kazandı`,
  winnerText: (isCurrent) => `Bu kadar fark tesadüfen pek görülmez. ${isCurrent ? "Şimdiki sürüm kalsın." : "Herkese gösterebilirsiniz."}`,
  noWinnerTitle: "Belirgin bir fark çıkmadı",
  noWinnerText: (days) => `${days} gün yeterli. Şimdiki sürüm kalsın, yeni bir fikir deneyin.`,
  apply: (winner) => `${winner} ile devam et`,
  finish: "Testi bitir",
  finished: "Test bitti",
  finishError: "Test bitirilemedi. Bağlantınızı kontrol edip tekrar deneyin.",
  version: "Sürüm",
  current: "Şimdiki",
  visitors: "Ziyaretçi",
  orders: "Sipariş",
  conversion: "Dönüşüm",
  tooEarly: "Erken",
}

const statuses: Record<ExperimentResult["outcome"], Status> = { early: "neutral", "too-few": "neutral", undecided: "warning", winner: "success", "no-winner": "info" }
const percent = (value: number) => `%${new Intl.NumberFormat("tr-TR", { maximumFractionDigits: 2, minimumFractionDigits: 2 }).format(value * 100)}`

type ExperimentVerdictProps = Omit<React.ComponentProps<"section">, "children"> & {
  /** The current version first, the challenger second. */
  arms: [ExperimentArm, ExperimentArm]
  /** Full days the test has run. */
  day: number
  /** No verdict before this day: weekdays and weekends shop differently. */
  minDays?: number
  /** Planned end. Decide it before the test starts and do not extend it afterwards. */
  maxDays?: number
  /**
   * Ends the test. Gets the winner, or null when there is none and the current version stays. Return the promise:
   * the button waits for it and a rejection is shown next to it.
   */
  onFinish: (winner: ExperimentArm | null) => unknown
  /** Covers the verdict and the numbers with a skeleton. The version names stay. */
  loading?: boolean
  /** Replaces the built-in Turkish texts. */
  labels?: Partial<ExperimentVerdictLabels>
}

/** An A/B test that says what to do. The decision is the headline; the numbers that tempt people to stop early are not. */
function ExperimentVerdict({ arms, day, minDays = 7, maxDays = 28, onFinish, loading = false, labels: labelsProp, className, ...props }: ExperimentVerdictProps) {
  const labels = { ...defaultLabels, ...labelsProp }
  const [phase, setPhase] = React.useState<"idle" | "finishing" | "finished">("idle")
  const [error, setError] = React.useState("")
  const busy = React.useRef(false)
  const alive = React.useRef(true)
  const verdictRef = React.useRef<HTMLDivElement>(null)

  React.useEffect(() => {
    alive.current = true
    return () => {
      alive.current = false
    }
  }, [])

  const { outcome, final, leader } = experimentResult({ arms, day, minDays, maxDays })
  const end = Math.max(1, minDays, maxDays)
  const daysLeft = Math.max(0, Math.ceil(end - day))
  const winner = outcome === "winner" ? leader : null
  const early = outcome === "early"
  const [title, text] = {
    early: [labels.earlyTitle, labels.earlyText(Math.ceil(minDays - day))],
    "too-few": [labels.tooFewTitle, labels.tooFewText(daysLeft)],
    undecided: [labels.undecidedTitle, labels.undecidedText(leader?.name ?? null, daysLeft)],
    winner: [labels.winnerTitle(winner?.name ?? ""), labels.winnerText(winner?.id === arms[0].id)],
    "no-winner": [labels.noWinnerTitle, labels.noWinnerText(end)],
  }[outcome]

  async function finish() {
    if (busy.current) return
    busy.current = true
    setError("")
    setPhase("finishing")
    try {
      await onFinish(winner)
      if (alive.current) {
        setPhase("finished")
        // The button is gone; keep the keyboard where it was.
        verdictRef.current?.focus({ preventScroll: true })
      }
    } catch (reason) {
      if (alive.current) {
        setError((reason instanceof Error && reason.message) || labels.finishError)
        setPhase("idle")
      }
    }
    busy.current = false
  }

  return (
    <section data-slot="experiment-verdict" aria-label={labels.region} aria-busy={loading || undefined} className={cn("@container w-full min-w-0 overflow-hidden rounded-xl bg-card shadow-card", className)} {...props}>
      <div
        ref={verdictRef}
        tabIndex={-1}
        className={cn(
          statusTint[loading ? "neutral" : statuses[outcome]],
          "flex flex-col gap-x-4 gap-y-3 bg-(--s-subtle) p-5 transition-colors duration-200 outline-none motion-reduce:transition-none @lg:flex-row @lg:items-center @lg:justify-between @max-md:p-4"
        )}
      >
        <div role="status" className="flex min-w-0 flex-col items-start gap-0.5">
          <Skeleton loading={loading}>
            <h3 className="text-[15px] font-semibold break-words text-(--s-title)">{title}</h3>
          </Skeleton>
          <Skeleton loading={loading} className="mt-1">
            <p className="text-sm text-(--s-body)">{text}</p>
          </Skeleton>
          {phase === "finished" && (
            <p className="mt-1 flex items-center gap-1.5 text-sm font-medium text-(--s-title)">
              <CheckIcon aria-hidden className="size-4 shrink-0" />
              {labels.finished}
            </p>
          )}
        </div>
        {final && !loading && phase !== "finished" && (
          <Button type="button" className="h-auto min-h-9 max-w-full shrink-0 self-start whitespace-normal @lg:max-w-1/2 @lg:self-center" loading={phase === "finishing"} onClick={finish}>
            {winner ? labels.apply(winner.name) : labels.finish}
          </Button>
        )}
      </div>
      {error && (
        <p role="alert" className="border-b px-5 py-3 text-sm text-danger-subtle-foreground @max-md:px-4">
          {error}
        </p>
      )}
      <table className="w-full text-sm">
        <thead>
          <tr className="border-b text-[13px] text-muted-foreground *:py-2 *:pr-3 *:font-normal *:first:pl-4 *:last:pr-4 @md:*:px-5!">
            <th scope="col" className="text-left">
              {labels.version}
            </th>
            <th scope="col" className="text-right">
              {labels.visitors}
            </th>
            <th scope="col" className="text-right">
              {labels.orders}
            </th>
            <th scope="col" className="text-right">
              {labels.conversion}
            </th>
          </tr>
        </thead>
        <tbody>
          {arms.map((arm, index) => (
            <tr key={arm.id} className="border-b *:py-3 *:pr-3 *:first:pl-4 *:last:pr-4 last:border-0 @md:*:px-5!">
              <th scope="row" className="text-left font-medium">
                <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
                  <span className="min-w-0 break-words">{arm.name}</span>
                  {index === 0 && <Badge size="sm">{labels.current}</Badge>}
                </span>
              </th>
              <td className="text-right tabular-nums">
                <Skeleton loading={loading}>{loading ? "00.000" : formatCount(arm.visitors)}</Skeleton>
              </td>
              <td className="text-right tabular-nums">
                <Skeleton loading={loading}>{loading ? "000" : formatCount(arm.orders)}</Skeleton>
              </td>
              <td className={cn("text-right tabular-nums", early ? "text-muted-foreground" : "font-medium")}>
                <Skeleton loading={loading}>{early ? labels.tooEarly : arm.visitors > 0 ? percent(conversionRate(arm)) : "–"}</Skeleton>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  )
}

export { ExperimentVerdict, type ExperimentVerdictLabels, type ExperimentVerdictProps }
