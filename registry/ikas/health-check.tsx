"use client"

import * as React from "react"
import { CheckIcon, ChevronDownIcon, CircleAlertIcon, RefreshCwIcon, ScanSearchIcon, TriangleAlertIcon } from "lucide-react"

import { formatCount } from "@/lib/store-format"
import { cn } from "@/lib/utils"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { Banner } from "@/components/ikas/banner"
import { Collapse } from "@/components/ikas/collapse"
import { EmptyState } from "@/components/ikas/empty-state"
import { RadialMeter, type RadialMeterBand } from "@/components/ikas/meter"

type HealthIssue = {
  id: string
  title: string
  /** What it costs the merchant if left alone. */
  effect: string
  /** danger for what hurts sales now, warning for the rest. */
  severity: "danger" | "warning"
  /** Points the score gains once it is solved. */
  points: number
  /** Names of the affected records; the first few are enough. */
  affected?: string[]
  /** All affected records. Defaults to the number of `affected`. */
  total?: number
  /** The app can solve it: the row gets a fix button. */
  fixable?: boolean
  /** What the merchant does by hand. */
  help?: React.ReactNode
}

type HealthResult = {
  /** Open issues, in any order. The score is 100 minus their points. */
  issues: HealthIssue[]
  /** Names of the checks without a problem: "stok kodu". */
  passed?: string[]
  /** What was scanned and when, ready to read: "650 ürün, bugün 09:00". */
  scanned: string
}

type HealthCheckLabels = {
  score: string
  /** Names of the score bands: below 50, below 80 and the rest. */
  weak: string
  fair: string
  good: string
  points: (points: number) => string
  severity: Record<HealthIssue["severity"], string>
  fix: string
  details: (title: string) => string
  /** Closes the list of names. */
  more: (count: number, unit: string) => string
  passed: string
  allGoodTitle: string
  allGoodDescription: string
  scan: string
  rescan: string
  scanning: string
  emptyTitle: string
  emptyDescription: string
  scanError: string
  scanErrorDescription: string
  retry: string
  /** Shown when `onFix` rejects without a message. */
  fixError: string
}

const defaultLabels: HealthCheckLabels = {
  score: "Katalog puanı",
  weak: "Zayıf",
  fair: "Geliştirilebilir",
  good: "İyi",
  points: (points) => `+${formatCount(points)} puan`,
  severity: { danger: "Önemli", warning: "Uyarı" },
  fix: "Düzelt",
  details: (title) => `${title}: ayrıntılar`,
  more: (count, unit) => `ve ${formatCount(count)} ${unit} daha`,
  passed: "Sorunsuz:",
  allGoodTitle: "Düzeltilecek bir şey kalmadı",
  allGoodDescription: "Yeni bir sorun çıkarsa bir sonraki taramada görünür.",
  scan: "Taramayı başlat",
  rescan: "Yeniden tara",
  scanning: "Taranıyor",
  emptyTitle: "Henüz tarama yapılmadı",
  emptyDescription: "Tarama yalnızca okur, mağazanızda hiçbir şeyi değiştirmez.",
  scanError: "Tarama tamamlanamadı",
  scanErrorDescription: "Bağlantınızı kontrol edip tekrar deneyin.",
  retry: "Tekrar dene",
  fixError: "Düzeltilemedi. Tekrar deneyin.",
}

type HealthCheckProps = Omit<React.ComponentProps<"div">, "children"> & {
  /** The last finished scan; `null` before the first one. */
  result: HealthResult | null
  /** A scan is running. The last result stays readable meanwhile. */
  scanning?: boolean
  /** The last scan failed: why, in the merchant's words. */
  error?: string
  /** Starts a scan. Resolves once it is over; reject with an Error to say why it failed. */
  onScan: () => Promise<unknown> | void
  /** Solves a `fixable` issue, then take it out of `result.issues`. Reject with an Error to say why it did not work. */
  onFix?: (issue: HealthIssue) => Promise<unknown>
  /** What is counted, lower case: "ürün". */
  unit?: string
  /** Replaces the built-in texts. */
  labels?: Partial<HealthCheckLabels>
}

/** A scan result that is also a to-do list: what gains most first, each with its effect and a way to solve it. */
function HealthCheck({ result, scanning = false, error, onScan, onFix, unit = "ürün", labels, className, onFocus, onBlur, ...props }: HealthCheckProps) {
  const text = { ...defaultLabels, ...labels }
  const id = React.useId()
  const [open, setOpen] = React.useState<string | null>(null)
  const [fixing, setFixing] = React.useState<string | null>(null)
  const [fixErrors, setFixErrors] = React.useState<Record<string, string>>({})
  const [starting, setStarting] = React.useState(false)
  const [scanFailure, setScanFailure] = React.useState<string | null>(null)
  const running = React.useRef(false)
  const alive = React.useRef(true)
  const list = React.useRef<HTMLDivElement>(null)
  const hasFocus = React.useRef(false)

  React.useEffect(() => {
    alive.current = true
    return () => {
      alive.current = false
    }
  }, [])

  // A solved issue takes its row away; the keyboard goes on from the list.
  React.useEffect(() => {
    if (hasFocus.current && document.activeElement === document.body) list.current?.focus({ preventScroll: true })
  })

  // A scan the app ran itself, or a new result, answers an earlier failure.
  const [seen, setSeen] = React.useState({ scanning, result })
  if (seen.scanning !== scanning || seen.result !== result) {
    setSeen({ scanning, result })
    if (scanning || seen.result !== result) setScanFailure(null)
  }

  const pending = scanning || starting
  const failure = pending ? null : (scanFailure ?? error ?? null)
  const issues = [...(result?.issues ?? [])].sort((a, b) => b.points - a.points)
  const score = Math.max(0, 100 - issues.reduce((lost, issue) => lost + issue.points, 0))
  const passed = result?.passed ?? []
  const bands: RadialMeterBand[] = [
    { from: 0, status: "danger", label: text.weak },
    { from: 50, status: "warning", label: text.fair },
    { from: 80, status: "success", label: text.good },
  ]

  async function scan() {
    if (running.current || scanning) return
    running.current = true
    setStarting(true)
    setScanFailure(null)
    setFixErrors({})
    try {
      await onScan()
    } catch (reason) {
      if (alive.current) setScanFailure((reason instanceof Error && reason.message) || text.scanErrorDescription)
    } finally {
      running.current = false
      if (alive.current) setStarting(false)
    }
  }

  async function fix(issue: HealthIssue) {
    if (running.current || scanning || !onFix) return
    running.current = true
    setFixing(issue.id)
    setFixErrors((current) => ({ ...current, [issue.id]: "" }))
    try {
      await onFix(issue)
    } catch (reason) {
      if (alive.current) setFixErrors((current) => ({ ...current, [issue.id]: (reason instanceof Error && reason.message) || text.fixError }))
    } finally {
      running.current = false
      if (alive.current) setFixing(null)
    }
  }

  const root = {
    "data-slot": "health-check",
    "aria-busy": pending || undefined,
    onFocus: (event: React.FocusEvent<HTMLDivElement>) => {
      hasFocus.current = true
      onFocus?.(event)
    },
    onBlur: (event: React.FocusEvent<HTMLDivElement>) => {
      hasFocus.current = event.currentTarget.contains(event.relatedTarget)
      onBlur?.(event)
    },
    ...props,
  }
  const focusable = "rounded-lg outline-none focus-visible:ring-3 focus-visible:ring-ring/30"

  if (!result && !pending)
    return (
      <div {...root} className={className}>
        <div ref={list} tabIndex={-1} className={focusable}>
          {failure ? (
            <EmptyState status="danger" title={text.scanError} description={failure} onRetry={() => void scan()} retryLabel={text.retry} />
          ) : (
            <EmptyState
              media={<ScanSearchIcon />}
              title={text.emptyTitle}
              description={text.emptyDescription}
              actions={
                <Button type="button" onClick={() => void scan()}>
                  {text.scan}
                </Button>
              }
            />
          )}
        </div>
      </div>
    )

  return (
    <div {...root} className={cn("@container", className)}>
      <div className="grid gap-6 @xl:grid-cols-[11rem_1fr]">
        <div className="flex flex-col items-center gap-2">
          {result ? (
            <>
              <RadialMeter variant="gauge" size={160} value={score} max={100} label={text.score} bands={bands} />
              <span className="text-center text-[13px] text-muted-foreground">{result.scanned}</span>
              {/* A failed scan has its own retry next to the reason. */}
              {!failure && (
                <Button type="button" variant="ghost" size="sm" loading={pending} disabled={fixing !== null} onClick={() => void scan()}>
                  <RefreshCwIcon data-icon="inline-start" data-anim="spin" />
                  {text.rescan}
                </Button>
              )}
            </>
          ) : (
            <>
              <Skeleton className="h-20 w-40 rounded-t-full rounded-b-lg" />
              <span className="text-[13px] text-muted-foreground">{text.score}</span>
              <Skeleton className="h-4 w-32" />
            </>
          )}
        </div>

        <div ref={list} tabIndex={-1} className={cn("flex min-w-0 flex-col gap-3", focusable)}>
          {failure && (
            <Banner
              status="danger"
              title={text.scanError}
              actions={
                <Button type="button" size="sm" variant="outline" onClick={() => void scan()}>
                  {text.retry}
                </Button>
              }
            >
              <span className="[overflow-wrap:anywhere]">{failure}</span>
            </Banner>
          )}
          {!result ? (
            <div className="divide-y rounded-lg border">
              {[0, 1, 2].map((row) => (
                <div key={row} className="flex items-start gap-3 p-3">
                  <Skeleton className="size-4 shrink-0" />
                  <div className="flex min-w-0 flex-1 flex-col gap-1.5">
                    <Skeleton className="h-4 w-2/5" />
                    <Skeleton className="h-4 w-4/5" />
                  </div>
                </div>
              ))}
            </div>
          ) : issues.length === 0 ? (
            <div className="rounded-lg border">
              <EmptyState size="inline" media={<CheckIcon />} title={text.allGoodTitle} description={text.allGoodDescription} />
            </div>
          ) : (
            <ul className="divide-y rounded-lg border">
              {issues.map((issue) => {
                const expanded = open === issue.id
                const danger = issue.severity === "danger"
                const Icon = danger ? CircleAlertIcon : TriangleAlertIcon
                const affected = issue.affected ?? []
                const rest = (issue.total ?? affected.length) - affected.length
                const fixError = fixErrors[issue.id]
                const panel = `${id}-${issue.id}`
                return (
                  <li key={issue.id}>
                    <div className="flex items-start gap-x-3 gap-y-2 p-3 @max-md:flex-wrap">
                      <Icon role="img" aria-label={text.severity[issue.severity]} className={cn("mt-0.5 size-4 shrink-0", danger ? "text-danger" : "text-warning-subtle-foreground")} />
                      <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                        <span className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-sm font-medium">
                          {issue.title}
                          <Badge size="sm">{text.points(issue.points)}</Badge>
                        </span>
                        <span className="text-[13px] text-muted-foreground">{issue.effect}</span>
                        {fixError && (
                          <span id={`${panel}-error`} role="alert" className="mt-1 flex items-start gap-1.5 text-[13px] text-danger-subtle-foreground">
                            <CircleAlertIcon aria-hidden className="mt-0.75 size-3.5 shrink-0" />
                            <span className="min-w-0 [overflow-wrap:anywhere]">{fixError}</span>
                          </span>
                        )}
                      </div>
                      {issue.fixable && onFix && (
                        <div className="shrink-0 @max-md:order-last @max-md:w-full @max-md:pl-7">
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            aria-describedby={fixError ? `${panel}-error` : undefined}
                            aria-label={`${fixError ? text.retry : text.fix}: ${issue.title}`}
                            loading={fixing === issue.id}
                            disabled={pending || (fixing !== null && fixing !== issue.id)}
                            onClick={() => void fix(issue)}
                          >
                            {fixError ? text.retry : text.fix}
                          </Button>
                        </div>
                      )}
                      {(affected.length > 0 || issue.help) && (
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon-sm"
                          className="-ml-2 @max-md:-my-1.5"
                          aria-label={text.details(issue.title)}
                          aria-expanded={expanded}
                          aria-controls={panel}
                          onClick={() => setOpen(expanded ? null : issue.id)}
                        >
                          <ChevronDownIcon className={cn("transition-[rotate] duration-150 motion-reduce:transition-none", expanded && "rotate-180")} />
                        </Button>
                      )}
                    </div>
                    <Collapse open={expanded} id={panel} className="flex flex-col gap-1 pr-3 pb-3 pl-10 text-[13px]">
                      {issue.help && <p>{issue.help}</p>}
                      {affected.length > 0 && (
                        <p className="text-muted-foreground">
                          {affected.join(", ")}
                          {rest > 0 && ` ${text.more(rest, unit)}`}
                        </p>
                      )}
                    </Collapse>
                  </li>
                )
              })}
            </ul>
          )}
          {result && passed.length > 0 && (
            <p className="flex items-start gap-1.5 text-[13px] text-muted-foreground">
              <CheckIcon aria-hidden className="mt-0.75 size-3.5 shrink-0 text-success" />
              <span className="min-w-0">
                {text.passed} {passed.join(", ")}
              </span>
            </p>
          )}
        </div>
      </div>
      <span role="status" className="sr-only">
        {pending ? text.scanning : result ? `${text.score}: ${formatCount(score)}` : ""}
      </span>
    </div>
  )
}

export { HealthCheck, type HealthCheckLabels, type HealthCheckProps, type HealthIssue, type HealthResult }
