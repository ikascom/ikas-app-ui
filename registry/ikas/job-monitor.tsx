"use client"

import * as React from "react"
import { CheckIcon, ChevronDownIcon, CircleAlertIcon, RotateCwIcon } from "lucide-react"

import { formatCount } from "@/lib/store-format"
import { cn } from "@/lib/utils"
import { Badge, type BadgeStatus } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Banner } from "@/components/ikas/banner"
import { Collapse } from "@/components/ikas/collapse"
import { ConfirmMorph } from "@/components/ikas/confirm-morph"
import { ProgressBar } from "@/components/ikas/progress-bar"

type JobPhase = "ready" | "running" | "stopped" | "done"

/** Records that failed for the same reason. */
type JobError = {
  /** Unique in the list: "Satış fiyatı boş". */
  reason: string
  /** What the merchant does about it: "Fiyat girip yeniden deneyin." */
  fix?: React.ReactNode
  /** Names of the records; the first few are enough. */
  items: string[]
  /** All records with this reason. Defaults to the number of `items`. */
  total?: number
}

type JobMonitorLabels = {
  ready: string
  running: string
  stopped: string
  done: string
  doneWithErrors: string
  /** Before the start, when everything fits. */
  intro: (total: number, unit: string) => string
  limitTitle: (allowed: number, total: number, unit: string) => string
  limitDescription: (allowed: number, skipped: number, unit: string) => string
  start: (count: number, unit: string) => string
  upgrade: string
  progress: string
  progressStopped: string
  progressDone: string
  /** `seconds` is undefined until the time left is known. */
  timeLeft: (seconds?: number) => string
  succeeded: string
  failed: string
  remaining: string
  errorCount: (count: number, unit: string) => string
  /** Closes the list of names. */
  more: (count: number, unit: string) => string
  stop: string
  stopQuestion: (succeeded: number, unit: string) => string
  stopConfirm: string
  stopping: string
  untouched: (count: number, unit: string) => string
  finished: (count: number, unit: string) => string
  resume: string
  retry: string
  startError: string
  retryError: string
  /** Title over `error`. */
  stoppedError: string
  /** Shown when a callback rejects without a message. */
  error: string
}

const defaultLabels: JobMonitorLabels = {
  ready: "Hazır",
  running: "Sürüyor",
  stopped: "Durduruldu",
  done: "Bitti",
  doneWithErrors: "Eksikle bitti",
  intro: (total, unit) => `${formatCount(total)} ${unit} işlenecek. Başladıktan sonra sayfadan ayrılabilirsiniz.`,
  limitTitle: (allowed, total, unit) => (allowed === 0 ? "Bu ay hakkınız kalmadı" : `${formatCount(total)} ${unit} seçili, ${formatCount(allowed)} tanesi işlenebilir`),
  limitDescription: (allowed, skipped, unit) =>
    allowed === 0
      ? `Seçtiğiniz ${formatCount(skipped)} ${unit} olduğu gibi durur.`
      : `Planınızda bu ay ${formatCount(allowed)} hak kaldı. Kalan ${formatCount(skipped)} ${unit} olduğu gibi durur, hiçbiri yarım kalmaz.`,
  start: (count, unit) => `${formatCount(count)} ${unit} için başlat`,
  upgrade: "Planı yükselt",
  progress: "İşleniyor",
  progressStopped: "İş durduruldu",
  progressDone: "İş bitti",
  timeLeft: (seconds) =>
    `${seconds === undefined ? "Süre hesaplanıyor" : seconds < 60 ? "1 dakikadan az kaldı" : `Yaklaşık ${formatCount(Math.ceil(seconds / 60))} dakika kaldı`}. Sayfadan ayrılabilirsiniz, iş sürer.`,
  succeeded: "Tamamlandı",
  failed: "Hata",
  remaining: "Kalan",
  errorCount: (count, unit) => `${formatCount(count)} ${unit}`,
  more: (count, unit) => `ve ${formatCount(count)} ${unit} daha`,
  stop: "Durdur",
  stopQuestion: (succeeded, unit) => `Tamamlanan ${formatCount(succeeded)} ${unit} yeni haliyle kalır.`,
  stopConfirm: "Evet, durdur",
  stopping: "Durduruluyor",
  untouched: (count, unit) => `${formatCount(count)} ${unit} olduğu gibi duruyor`,
  finished: (count, unit) => `${formatCount(count)} ${unit} tamamlandı`,
  resume: "Kaldığı yerden sürdür",
  retry: "Yalnız hatalıları yeniden dene",
  startError: "İş başlatılamadı",
  retryError: "Yeniden deneme başlatılamadı",
  stoppedError: "İş yarıda kaldı",
  error: "Bağlantınızı kontrol edip tekrar deneyin.",
}

type JobMonitorProps = Omit<React.ComponentProps<"section">, "title" | "children"> & {
  /** The job in the merchant's words: "Fiyatlara %10 ekleme". */
  title: string
  /** ready before the start, stopped when it was paused or broke off, done at the end. */
  phase: JobPhase
  /** Records in the job. Before the start all that are picked, after it the ones the job really handles. */
  total: number
  /** Records tried so far, failed ones included. */
  processed?: number
  /** Records that failed so far. */
  failed?: number
  /** Leave out until there is enough pace to tell. */
  secondsLeft?: number
  /** Failures by reason, shown once the job no longer runs. */
  errors?: JobError[]
  /** Why the job broke off on its own. Shown while `phase` is stopped. */
  error?: string
  /** What is counted, lower case: "ürün". */
  unit?: string
  /** Records the plan still allows. Said before the start, not when the job hits the wall. Leave out when there is no limit. */
  allowance?: number
  /** Starts the job with `count` records, or goes on after a stop with what is left. Reject with an Error to say why it can't. */
  onStart: (count: number) => Promise<unknown>
  /** Stops after the record in hand. Without it a running job can't be stopped here. */
  onStop?: () => Promise<unknown>
  /** Runs the failed records again. Without it there is no retry button. */
  onRetry?: () => Promise<unknown>
  /** Opens the plans. Offered when the allowance is too small. */
  onUpgrade?: () => void
  /** Replaces the built-in texts. */
  labels?: Partial<JobMonitorLabels>
}

/** A bulk job on the server, starting with whether it fits the plan and ending with which ones failed and why. */
function JobMonitor({
  title,
  phase,
  total,
  processed = 0,
  failed = 0,
  secondsLeft,
  errors = [],
  error,
  unit = "ürün",
  allowance,
  onStart,
  onStop,
  onRetry,
  onUpgrade,
  labels,
  className,
  onFocus,
  onBlur,
  ...props
}: JobMonitorProps) {
  const text = { ...defaultLabels, ...labels }
  const id = React.useId()
  const [open, setOpen] = React.useState<string | null>(null)
  const [busy, setBusy] = React.useState(false)
  const [failure, setFailure] = React.useState<{ phase: JobPhase; title: string; message: string } | null>(null)
  const running = React.useRef(false)
  const alive = React.useRef(true)
  const heading = React.useRef<HTMLHeadingElement>(null)
  const hasFocus = React.useRef(false)

  React.useEffect(() => {
    alive.current = true
    return () => {
      alive.current = false
    }
  }, [])

  // Every phase has its own buttons, so the pressed one goes away; the keyboard goes on from the title.
  React.useEffect(() => {
    if (hasFocus.current && document.activeElement === document.body) heading.current?.focus({ preventScroll: true })
  })

  const allowed = Math.min(total, Math.max(0, allowance ?? total))
  const skipped = total - allowed
  const succeeded = Math.max(0, processed - failed)
  const remaining = Math.max(0, total - processed)
  // A failure belongs to the phase it happened in: once the job moves on, it no longer holds.
  const problem = failure?.phase === phase ? failure : phase === "stopped" && error ? { title: text.stoppedError, message: error } : null
  const status: { status: BadgeStatus; label: string } = {
    ready: { status: "neutral" as const, label: text.ready },
    running: { status: "info" as const, label: text.running },
    stopped: { status: error ? ("danger" as const) : ("warning" as const), label: text.stopped },
    done: failed > 0 ? { status: "warning" as const, label: text.doneWithErrors } : { status: "success" as const, label: text.done },
  }[phase]

  async function run(work: () => Promise<unknown>, failureTitle: string) {
    if (running.current) return
    running.current = true
    setBusy(true)
    setFailure(null)
    try {
      await work()
    } catch (reason) {
      if (alive.current) setFailure({ phase, title: failureTitle, message: (reason instanceof Error && reason.message) || text.error })
    } finally {
      running.current = false
      if (alive.current) setBusy(false)
    }
  }

  return (
    <section
      data-slot="job-monitor"
      data-phase={phase}
      aria-labelledby={`${id}-title`}
      className={cn("@container flex flex-col gap-4", className)}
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
      <div className="flex items-start justify-between gap-3">
        <h3 ref={heading} id={`${id}-title`} tabIndex={-1} className="min-w-0 rounded-sm text-[15px] font-semibold outline-none focus-visible:ring-3 focus-visible:ring-ring/30">
          {title}
        </h3>
        <span role="status" className="shrink-0">
          <Badge status={status.status} dot>
            {status.label}
          </Badge>
        </span>
      </div>

      {phase === "ready" ? (
        <>
          {skipped > 0 ? (
            <Banner status="warning" title={text.limitTitle(allowed, total, unit)}>
              {text.limitDescription(allowed, skipped, unit)}
            </Banner>
          ) : (
            <p className="text-sm text-muted-foreground">{text.intro(total, unit)}</p>
          )}
          {problem && <Problem title={problem.title}>{problem.message}</Problem>}
          <div className="flex flex-wrap justify-end gap-2">
            {skipped > 0 && onUpgrade && (
              <Button type="button" variant={allowed === 0 ? "solid" : "outline"} onClick={onUpgrade}>
                {text.upgrade}
              </Button>
            )}
            {allowed > 0 && (
              <Button type="button" loading={busy} onClick={() => void run(() => onStart(allowed), text.startError)}>
                {text.start(allowed, unit)}
              </Button>
            )}
          </div>
        </>
      ) : (
        <>
          <ProgressBar
            label={phase === "running" ? text.progress : phase === "stopped" ? text.progressStopped : text.progressDone}
            value={processed}
            max={total}
            status={phase === "stopped" ? (error ? "danger" : "warning") : phase === "done" ? (failed > 0 ? "warning" : "success") : "neutral"}
            valueFormat={(value, max) => `${formatCount(Math.round(value))} / ${formatCount(max)}`}
            hint={phase === "running" ? text.timeLeft(secondsLeft) : undefined}
          />
          <dl className="grid grid-cols-3 divide-x rounded-lg border text-center *:px-1 *:py-2.5">
            {[
              { label: text.succeeded, value: succeeded },
              { label: text.failed, value: failed },
              { label: text.remaining, value: remaining },
            ].map((stat) => (
              <div key={stat.label}>
                <dt className="text-[13px] text-muted-foreground">{stat.label}</dt>
                <dd className="text-base font-semibold tabular-nums">{formatCount(stat.value)}</dd>
              </div>
            ))}
          </dl>

          {phase !== "running" && failed > 0 && errors.length > 0 && (
            <ul className="divide-y rounded-lg border">
              {errors.map((item, index) => {
                const expanded = open === item.reason
                const count = item.total ?? item.items.length
                const rest = count - item.items.length
                return (
                  <li key={item.reason}>
                    <button
                      type="button"
                      aria-expanded={expanded}
                      aria-controls={`${id}-${index}`}
                      onClick={() => setOpen(expanded ? null : item.reason)}
                      className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2.5 text-left text-sm outline-none hover:bg-muted/60 focus-visible:ring-3 focus-visible:ring-ring/30 focus-visible:ring-inset"
                    >
                      <CircleAlertIcon aria-hidden className="size-4 shrink-0 text-danger" />
                      <span className="min-w-0 flex-1 font-medium">{item.reason}</span>
                      <span className="shrink-0 text-[13px] text-muted-foreground tabular-nums">{text.errorCount(count, unit)}</span>
                      <ChevronDownIcon aria-hidden className={cn("size-4 shrink-0 text-icon transition-[rotate] duration-150 motion-reduce:transition-none", expanded && "rotate-180")} />
                    </button>
                    <Collapse open={expanded} id={`${id}-${index}`} className="flex flex-col gap-1 pr-3 pb-3 pl-9.5 text-[13px]">
                      {item.fix && <p>{item.fix}</p>}
                      {item.items.length > 0 && (
                        <p className="text-muted-foreground">
                          {item.items.join(", ")}
                          {rest > 0 && ` ${text.more(rest, unit)}`}
                        </p>
                      )}
                    </Collapse>
                  </li>
                )
              })}
            </ul>
          )}

          {problem && <Problem title={problem.title}>{problem.message}</Problem>}

          {phase === "running"
            ? onStop && (
                <ConfirmMorph
                  label={text.stop}
                  question={text.stopQuestion(succeeded, unit)}
                  confirmLabel={text.stopConfirm}
                  pendingLabel={text.stopping}
                  doneLabel={text.stopped}
                  errorLabel={text.error}
                  onConfirm={onStop}
                />
              )
            : (phase === "stopped" || failed > 0 || succeeded > 0) && (
                <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2">
                  <span className="flex items-center gap-1.5 text-[13px] text-muted-foreground">
                    <CheckIcon aria-hidden className="size-3.5 shrink-0" />
                    {phase === "stopped" ? text.untouched(remaining, unit) : text.finished(succeeded, unit)}
                  </span>
                  {phase === "stopped" ? (
                    <Button type="button" className="ml-auto" loading={busy} onClick={() => void run(() => onStart(remaining), text.startError)}>
                      {text.resume}
                    </Button>
                  ) : (
                    failed > 0 &&
                    onRetry && (
                      <Button type="button" className="ml-auto" loading={busy} onClick={() => void run(onRetry, text.retryError)}>
                        <RotateCwIcon data-icon="inline-start" data-anim="spin" />
                        {text.retry}
                      </Button>
                    )
                  )}
                </div>
              )}
        </>
      )}
    </section>
  )
}

function Problem({ title, children }: { title: string; children: string }) {
  return (
    <Banner status="danger" title={title}>
      <span className="[overflow-wrap:anywhere]">{children}</span>
    </Banner>
  )
}

export { JobMonitor, type JobError, type JobMonitorLabels, type JobMonitorProps, type JobPhase }
