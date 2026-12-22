"use client"

import * as React from "react"
import { CheckIcon, CircleAlertIcon, CircleHelpIcon, RefreshCwIcon, TriangleAlertIcon } from "lucide-react"

import { formatCount } from "@/lib/store-format"
import { statusTint } from "@/lib/status"
import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"

type AppPartStatus = "success" | "warning" | "danger"

type AppPart = {
  id: string
  /** The part in the merchant's words: "Mağaza bloğu". */
  label: string
  /** success works, warning works but needs a look, danger does not work. */
  status: AppPartStatus
  /** What is true right now: "Son eşitleme 4 dakika önce". */
  text: string
  /** Headline while this is the most important problem: "Mağazanızda görünmüyor". */
  title?: string
  /** Button that puts it right: "Bloğu aç". Leave out when the app can't. */
  fix?: string
}

type AppStatusLabels = {
  /** Name of the section. */
  section: string
  working: string
  warning: string
  danger: string
  /** Read by screen readers in each row. */
  status: Record<AppPartStatus, string>
  /** Under the list when more than one part needs attention. */
  more: (count: number) => string
  checking: string
  checkError: string
  retry: string
  /** Shown when a callback rejects without a message. */
  error: string
}

const defaultLabels: AppStatusLabels = {
  section: "Uygulama durumu",
  working: "Uygulama çalışıyor",
  warning: "Çalışıyor, bir konuya bakın",
  danger: "Uygulama çalışmıyor",
  status: { success: "Çalışıyor", warning: "Dikkat", danger: "Çalışmıyor" },
  more: (count) => `Bu çözülünce ${formatCount(count)} konu daha var.`,
  checking: "Durum kontrol ediliyor",
  checkError: "Durum kontrol edilemedi",
  retry: "Tekrar dene",
  error: "İşlem tamamlanamadı. Tekrar deneyin.",
}

/** Stands for the check itself where failures are kept by part id. */
const CHECK = "\u0000check"

type AppStatusProps = Omit<React.ComponentProps<"section">, "children"> & {
  /** What has to work for the app to work. Among equally bad parts the first one is shown on top. */
  parts: AppPart[]
  /** Under the headline while everything works. A number proves it: "Bugün 1.284 ziyarette gösterildi." */
  summary: string
  /** Fixes the part on top, then update `parts`. Reject with an Error to say why it did not work. */
  onFix?: (part: AppPart) => Promise<unknown>
  /** The status is still being checked. */
  loading?: boolean
  /** The status could not be checked: why, in the merchant's words. Hides `parts`, which may be out of date. */
  error?: string
  /** Checks again after an `error`. */
  onRetry?: () => Promise<unknown> | void
  /** Replaces the built-in texts. */
  labels?: Partial<AppStatusLabels>
}

const rank: Record<AppPartStatus, number> = { success: 0, warning: 1, danger: 2 }
const icons = { success: CheckIcon, warning: TriangleAlertIcon, danger: CircleAlertIcon, neutral: CircleHelpIcon }

/** Top of the app's home: does it work in the store right now, and if not, the one next step. */
function AppStatus({ parts, summary, onFix, loading = false, error, onRetry, labels, className, onFocus, onBlur, ...props }: AppStatusProps) {
  const text = { ...defaultLabels, ...labels }
  const [busy, setBusy] = React.useState(false)
  /** `key` is the part's id, or "" for the check itself. */
  const [failure, setFailure] = React.useState<{ key: string; message: string } | null>(null)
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

  // A fixed part takes its button away; the keyboard goes on from the new headline.
  React.useEffect(() => {
    if (hasFocus.current && document.activeElement === document.body) heading.current?.focus({ preventScroll: true })
  })

  async function run(key: string, work: () => Promise<unknown> | void) {
    if (running.current) return
    running.current = true
    setBusy(true)
    setFailure(null)
    try {
      await work()
    } catch (reason) {
      if (alive.current) setFailure({ key, message: (reason instanceof Error && reason.message) || text.error })
    } finally {
      running.current = false
      if (alive.current) setBusy(false)
    }
  }

  const unknown = !loading && error !== undefined
  const worst = parts.reduce<AppPart | undefined>((found, part) => (rank[part.status] > (found ? rank[found.status] : 0) ? part : found), undefined)
  const waiting = parts.filter((part) => part.status !== "success").length
  const status = loading || unknown ? "neutral" : (worst?.status ?? "success")
  const Icon = icons[status]
  const title = unknown ? text.checkError : !worst ? text.working : (worst.title ?? text[worst.status === "danger" ? "danger" : "warning"])
  /** The check itself has no part, and neither has a healthy app: they must not share a key. */
  const key = unknown ? CHECK : worst?.id
  const failed = key !== undefined && failure?.key === key && !loading ? failure.message : undefined
  const description = unknown ? (failed ?? error) : (worst?.text ?? summary)

  return (
    <section
      data-slot="app-status"
      data-status={status}
      aria-label={text.section}
      aria-busy={loading || undefined}
      className={cn("@container overflow-hidden rounded-xl bg-card shadow-card", className)}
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
      <div className={cn(statusTint[status], "flex items-center gap-x-4 gap-y-3 bg-(--s-subtle) p-5 @max-md:flex-wrap")}>
        {loading ? (
          <Skeleton className="size-10 shrink-0 rounded-full" />
        ) : (
          <span aria-hidden className={cn("flex size-10 shrink-0 items-center justify-center rounded-full", status === "neutral" ? "border bg-card text-icon" : "bg-(--s) text-(--s-fg)")}>
            <Icon className="size-5" />
          </span>
        )}
        <div className="flex min-w-0 flex-1 flex-col gap-0.5" role="status">
          <h2 ref={heading} tabIndex={-1} className="rounded-sm text-[15px] font-semibold text-(--s-title) outline-none focus-visible:ring-3 focus-visible:ring-ring/30">
            {loading ? text.checking : title}
          </h2>
          {loading ? <Skeleton className="h-5 w-full max-w-56" /> : <p className="text-sm text-(--s-body) [overflow-wrap:anywhere]">{description}</p>}
          {failed && !unknown && (
            <p className="mt-1 flex items-start gap-1.5 text-[13px] font-medium text-(--s-title)">
              <CircleAlertIcon aria-hidden className="mt-0.75 size-3.5 shrink-0" />
              <span className="min-w-0 [overflow-wrap:anywhere]">{failed}</span>
            </p>
          )}
        </div>
        {unknown && onRetry && (
          <Button key="retry" type="button" variant="outline" className="shrink-0 @max-md:w-full" loading={busy} onClick={() => void run(CHECK, onRetry)}>
            <RefreshCwIcon data-icon="inline-start" data-anim="spin" />
            {text.retry}
          </Button>
        )}
        {!loading && !unknown && worst?.fix && onFix && (
          <Button key={worst.id} type="button" className="shrink-0 @max-md:w-full" loading={busy} onClick={() => void run(worst.id, () => onFix(worst))}>
            {failed ? text.retry : worst.fix}
          </Button>
        )}
      </div>

      {loading ? (
        <div className="divide-y">
          {Array.from({ length: parts.length || 3 }, (_, index) => (
            <div key={index} className="flex items-center gap-3 px-5 py-3">
              <Skeleton className="h-5 w-28 shrink-0" />
              <Skeleton className="h-5 w-full max-w-60" />
            </div>
          ))}
        </div>
      ) : (
        !unknown &&
        parts.length > 0 && (
          <dl className="divide-y">
            {parts.map((part) => {
              const PartIcon = icons[part.status]
              return (
                <div key={part.id} className="flex gap-x-3 px-5 py-3 text-sm @max-md:flex-col">
                  <dt className={cn(statusTint[part.status], "flex w-36 shrink-0 items-start gap-2.5 font-medium @max-md:w-auto")}>
                    <PartIcon aria-hidden className="mt-0.5 size-4 shrink-0 text-(--s-icon)" />
                    <span className="min-w-0">
                      {part.label}
                      <span className="sr-only"> ({text.status[part.status]})</span>
                    </span>
                  </dt>
                  <dd className="min-w-0 flex-1 text-muted-foreground @max-md:pl-6.5">{part.text}</dd>
                </div>
              )
            })}
          </dl>
        )
      )}
      {!loading && !unknown && waiting > 1 && <p className="border-t px-5 py-2.5 text-[13px] text-muted-foreground">{text.more(waiting - 1)}</p>}
    </section>
  )
}

export { AppStatus, type AppPart, type AppPartStatus, type AppStatusLabels, type AppStatusProps }
