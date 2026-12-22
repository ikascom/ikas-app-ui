"use client"

import * as React from "react"
import { ArrowLeftIcon, CheckIcon, CircleAlertIcon, ClockIcon, TriangleAlertIcon, XIcon } from "lucide-react"

import { formatCount } from "@/lib/store-format"
import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { EmptyState } from "@/components/ikas/empty-state"
import { SegmentedControl } from "@/components/ikas/segmented-control"

type RunState = "done" | "waiting" | "failed"

/** One subject's way through an automation: an order, a customer, a product. */
type HistoryRun = {
  id: string
  /** Who or what went through: a customer's name, an order number. */
  title: string
  /** What tells it apart: "₺310 sepet, 2 siparişi var". */
  detail: string
  /** When it started, ready to read: "14.32", "20 Aralık". */
  at: string
  state: RunState
  /** Id of the step it stands at: the one it waits in, or the one that failed. */
  stopAt?: string
  /** Why it stands there and what follows, in the merchant's words. */
  reason?: string
  /** Label of the button that moves it on: "Yeniden dene". Without it there is no button. */
  resumeLabel?: string
}

type RunStep = {
  id: string
  label: string
  detail?: string
  /** When it ran, ready to read. */
  at?: string
}

type RunHistoryLabels = {
  title: string
  back: string
  close: string
  /** Name of the filter. */
  filter: string
  all: string
  /** On the filter. */
  filters: Record<RunState, string>
  /** Read before a run's title, and before the step it stands at. */
  states: Record<RunState, string>
  started: (at: string) => string
  /** Read out once `onResume` is done. */
  resumed: (title: string) => string
  /** Shown when `onResume` rejects without a message. */
  resumeError: string
  loadMore: string
  /** Shown when `onLoadMore` rejects without a message. */
  loadMoreError: string
  errorTitle: string
  errorDescription: string
  emptyTitle: string
  emptyDescription: string
  /** Under a filter that finds nothing. */
  filtered: (filter: string) => string
}

const defaultLabels: RunHistoryLabels = {
  title: "Çalışma geçmişi",
  back: "Geçmişe dön",
  close: "Geçmişi kapat",
  filter: "Geçmişi süz",
  all: "Tümü",
  filters: { failed: "Hatalı", waiting: "Bekleyen", done: "Biten" },
  states: { failed: "Hata", waiting: "Bekliyor", done: "Tamamlandı" },
  started: (at) => `Başlangıç ${at}.`,
  resumed: (title) => `${title} devam ettirildi`,
  resumeError: "Devam ettirilemedi. Biraz sonra yeniden deneyin.",
  loadMore: "Daha fazla göster",
  loadMoreError: "Eski çalışmalar yüklenemedi. Yeniden deneyin.",
  errorTitle: "Çalışma geçmişi yüklenemedi",
  errorDescription: "Bağlantınızı kontrol edip tekrar deneyin.",
  emptyTitle: "Henüz çalışma yok",
  emptyDescription: "İlk müşteri akışa girince burada görünür.",
  filtered: (filter) => `${filter} çalışma yok`,
}

type RunHistoryProps<R extends HistoryRun> = Omit<React.ComponentProps<"section">, "children"> & {
  /** Newest first. */
  runs: R[]
  /** The steps a run went through, in order, the one it stands at last. */
  stepsOf: (run: R) => RunStep[]
  /** Id of the opened run, null for the list. Without it the component keeps it. */
  activeId?: string | null
  /** Called when a run is opened or left. */
  onActiveChange?: (id: string | null) => void
  /** Makes the steps of an opened run pressable, e.g. to show the step in the flow. */
  onStepSelect?: (id: string) => void
  /** Moves a waiting or failed run on; change `runs` once it did. Reject with an Error to show its message. */
  onResume?: (run: R) => Promise<unknown>
  /** Adds a close button, for a drawer. */
  onClose?: () => void
  /** Totals for the filter while not every run is loaded. Counts `runs` by default. */
  counts?: Partial<Record<RunState, number>>
  /** Shows skeleton rows. */
  loading?: boolean
  /** The runs failed to load. `true` uses the default message; a string or node becomes its description. `loading` wins while set. */
  error?: React.ReactNode
  /** Adds "Tekrar dene" to the error state. Set `loading` while the retry runs. */
  onRetry?: () => void
  /** Loads older runs; append them to `runs`. Leave it out once there are no more. Reject to show a message next to the button. */
  onLoadMore?: () => Promise<unknown>
  /** Replaces the Turkish texts. Pass only the ones you change. */
  labels?: Partial<RunHistoryLabels>
}

const looks: Record<RunState, { Icon: typeof CheckIcon; className: string }> = {
  failed: { Icon: TriangleAlertIcon, className: "bg-danger-subtle text-danger-subtle-foreground" },
  waiting: { Icon: ClockIcon, className: "bg-warning-subtle text-warning-subtle-foreground" },
  done: { Icon: CheckIcon, className: "bg-success-subtle text-success-subtle-foreground" },
}
/** What needs a hand comes first. */
const order: RunState[] = ["failed", "waiting", "done"]

function StateMark({ state, label, small }: { state: RunState; label: string; small?: boolean }) {
  const { Icon, className } = looks[state]
  return (
    <span className={cn("flex shrink-0 items-center justify-center rounded-full", small ? "size-5 [&_svg]:size-3" : "size-7 [&_svg]:size-3.5", className)}>
      <Icon aria-hidden />
      <span className="sr-only">{label}: </span>
    </span>
  )
}

const messageOf = (reason: unknown, fallback: string) => (reason instanceof Error && reason.message) || fallback

/**
 * Who went through an automation and how far each one got. A run opens into its steps with their times and, when it
 * is stuck, why it is and the button that moves it on.
 */
function RunHistory<R extends HistoryRun>({
  runs,
  stepsOf,
  activeId: activeIdProp,
  onActiveChange,
  onStepSelect,
  onResume,
  onClose,
  counts,
  loading = false,
  error,
  onRetry,
  onLoadMore,
  labels,
  className,
  ...props
}: RunHistoryProps<R>) {
  const text = { ...defaultLabels, ...labels }
  const id = React.useId()
  const [ownId, setOwnId] = React.useState<string | null>(null)
  const [filter, setFilter] = React.useState<"all" | RunState>("all")
  /** Runs on their way, and what went wrong with others: one can be opened while another is still being moved on. */
  const [resuming, setResuming] = React.useState<string[]>([])
  const [failures, setFailures] = React.useState<Record<string, string>>({})
  const [loadingMore, setLoadingMore] = React.useState(false)
  const [moreError, setMoreError] = React.useState("")
  const [notice, setNotice] = React.useState("")
  const back = React.useRef<HTMLButtonElement>(null)
  const root = React.useRef<HTMLElement>(null)
  const list = React.useRef<HTMLUListElement>(null)
  /** The run on screen, for a request that comes back later. */
  const shown = React.useRef<string | null>(null)
  const working = React.useRef(new Set<string>())
  const alive = React.useRef(true)
  /** Where the focus goes after the next switch between list and run: the run that was left, or the back button. */
  const focusNext = React.useRef<{ row: string } | "back" | null>(null)
  const lastActive = React.useRef<string | null>(null)

  const activeId = activeIdProp === undefined ? ownId : activeIdProp
  const active = loading || error ? undefined : runs.find((run) => run.id === activeId)
  const visible = filter === "all" ? runs : runs.filter((run) => run.state === filter)
  const countOf = (state: RunState) => counts?.[state] ?? runs.filter((run) => run.state === state).length

  React.useEffect(() => {
    shown.current = active?.id ?? null
  })

  React.useEffect(() => {
    alive.current = true
    return () => {
      alive.current = false
    }
  }, [])

  React.useEffect(() => {
    // Left from outside, e.g. with Escape: the back button went away with the focus on it.
    const dropped = activeId === null && lastActive.current !== null && document.activeElement === document.body
    const target = focusNext.current ?? (dropped && lastActive.current !== null ? { row: lastActive.current } : null)
    focusNext.current = null
    lastActive.current = activeId
    if (target === "back") back.current?.focus({ preventScroll: true })
    else if (target) list.current?.querySelector<HTMLElement>(`[data-run="${CSS.escape(target.row)}"]`)?.focus()
  }, [activeId])

  function open(next: string | null) {
    focusNext.current = next === null ? (activeId === null ? null : { row: activeId }) : "back"
    setOwnId(next)
    onActiveChange?.(next)
  }

  async function resume(run: R) {
    if (!onResume || working.current.has(run.id)) return
    working.current.add(run.id)
    setResuming((ids) => [...ids, run.id])
    setFailures((all) => ({ ...all, [run.id]: "" }))
    setNotice("")
    try {
      await onResume(run)
      if (!alive.current) return
      setNotice(text.resumed(run.title))
      // The button is usually gone now, or about to be: its focus stays in the run. Anyone who moved on is left alone.
      const focused = document.activeElement
      if (shown.current === run.id && (!focused || focused === document.body || (root.current?.contains(focused) && focused.hasAttribute("data-resume")))) back.current?.focus({ preventScroll: true })
    } catch (reason) {
      if (alive.current) setFailures((all) => ({ ...all, [run.id]: messageOf(reason, text.resumeError) }))
    } finally {
      working.current.delete(run.id)
      if (alive.current) setResuming((ids) => ids.filter((other) => other !== run.id))
    }
  }

  async function loadMore() {
    if (!onLoadMore || loadingMore) return
    setLoadingMore(true)
    setMoreError("")
    try {
      await onLoadMore()
    } catch (reason) {
      if (alive.current) setMoreError(messageOf(reason, text.loadMoreError))
    } finally {
      if (alive.current) setLoadingMore(false)
    }
  }

  return (
    <section data-slot="run-history" aria-labelledby={`${id}-title`} aria-busy={loading || undefined} className={cn("flex min-h-0 w-full min-w-0 flex-col bg-card", className)} {...props} ref={root}>
      <div className="flex h-12 shrink-0 items-center gap-1.5 border-b pr-2 pl-4">
        {active && (
          <Button ref={back} type="button" variant="ghost" size="icon-xs" className="-ml-2" aria-label={text.back} onClick={() => open(null)}>
            <ArrowLeftIcon />
          </Button>
        )}
        <h3 id={`${id}-title`} className="min-w-0 flex-1 truncate text-sm font-semibold">
          {active ? active.title : text.title}
        </h3>
        {onClose && (
          <Button type="button" variant="ghost" size="icon-xs" aria-label={text.close} onClick={onClose}>
            <XIcon />
          </Button>
        )}
      </div>

      {active ? (
        <RunDetail
          key={active.id}
          run={active}
          steps={stepsOf(active)}
          labels={text}
          busy={resuming.includes(active.id)}
          failure={failures[active.id]}
          onStepSelect={onStepSelect}
          onResume={onResume && (() => void resume(active))}
        />
      ) : !loading && error ? (
        <EmptyState size="inline" status="danger" className="my-auto" title={text.errorTitle} description={error === true ? text.errorDescription : error} onRetry={onRetry} />
      ) : !loading && runs.length === 0 && !onLoadMore ? (
        <EmptyState size="inline" className="my-auto" title={text.emptyTitle} description={text.emptyDescription} />
      ) : (
        <>
          <div className="px-3 pt-3 pb-2">
            <SegmentedControl
              size="sm"
              aria-label={text.filter}
              value={filter}
              onValueChange={setFilter}
              options={[
                { value: "all", label: text.all },
                // The finished ones are the rule; only what is stuck is worth a number.
                ...order.map((value) => ({ value, label: text.filters[value], badge: value === "done" || loading || countOf(value) === 0 ? undefined : formatCount(countOf(value)) })),
              ]}
            />
          </div>
          <div className="flex min-h-0 flex-1 flex-col overflow-y-auto overscroll-contain px-2 pb-2">
            {loading ? (
              <LoadingRows />
            ) : visible.length === 0 ? (
              <EmptyState size="inline" title={filter === "all" ? text.emptyTitle : text.filtered(text.filters[filter])} />
            ) : (
              <ul ref={list}>
                {visible.map((run) => (
                  <li key={run.id}>
                    <button
                      type="button"
                      data-run={run.id}
                      onClick={() => open(run.id)}
                      className="flex w-full items-start gap-3 rounded-lg px-2 py-2.5 text-left outline-none hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/40 focus-visible:ring-inset"
                    >
                      <StateMark state={run.state} label={text.states[run.state]} />
                      <span className="flex min-w-0 flex-1 flex-col">
                        <span className="flex items-baseline justify-between gap-2">
                          <span className="truncate text-sm font-medium">{run.title}</span>
                          <span className="shrink-0 text-xs text-muted-foreground tabular-nums">{run.at}</span>
                        </span>
                        <span className={cn("line-clamp-2 text-[13px]", run.state === "failed" ? "text-danger-subtle-foreground" : "text-muted-foreground")}>{(run.state !== "done" && run.reason) || run.detail}</span>
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
            {!loading && onLoadMore && (
              <div className="flex flex-wrap items-center gap-x-3 gap-y-2 px-2 pt-2 pb-1">
                <Button type="button" variant="outline" size="sm" loading={loadingMore} aria-describedby={moreError ? `${id}-more` : undefined} onClick={() => void loadMore()}>
                  {text.loadMore}
                </Button>
                {moreError && (
                  <p id={`${id}-more`} role="alert" className="text-[13px] text-danger-subtle-foreground">
                    {moreError}
                  </p>
                )}
              </div>
            )}
          </div>
        </>
      )}
      <span role="status" className="sr-only">
        {notice}
      </span>
    </section>
  )
}

type RunDetailProps = { run: HistoryRun; steps: RunStep[]; labels: RunHistoryLabels; busy: boolean; failure?: string; onStepSelect?: (id: string) => void; onResume?: () => void }

function RunDetail({ run, steps, labels, busy, failure, onStepSelect, onResume }: RunDetailProps) {
  const errorId = React.useId()
  const stopped = run.state !== "done"
  const reason = stopped && run.reason && <p className={cn("text-[13px]", run.state === "failed" ? "text-danger-subtle-foreground" : "text-warning-subtle-foreground")}>{run.reason}</p>
  // The step may have been taken out of the flow since; the reason is still worth reading.
  const homeless = !steps.some((step) => step.id === run.stopAt)

  return (
    <div className="flex min-h-0 flex-1 animate-in flex-col duration-200 ease-(--ease-out) fade-in-0 slide-in-from-right-2 motion-reduce:slide-in-from-right-0">
      <div className="flex min-h-0 flex-1 flex-col gap-5 overflow-y-auto overscroll-contain p-4">
        <div className="flex flex-col gap-1">
          <p className="text-[13px] text-muted-foreground">
            {run.detail}. {labels.started(run.at)}
          </p>
          {homeless && reason}
        </div>
        <ol className="flex flex-col">
          {steps.map((step, index) => {
            const here = stopped && step.id === run.stopAt
            const state = here ? run.state : "done"
            const line = (
              <>
                <span className="min-w-0 text-sm font-medium [overflow-wrap:anywhere]">{step.label}</span>
                {step.at && <span className="shrink-0 text-xs text-muted-foreground tabular-nums">{step.at}</span>}
              </>
            )
            return (
              <li key={step.id} className="relative grid grid-cols-[1.25rem_minmax(0,1fr)] gap-x-3 pb-4 last:pb-0">
                {index < steps.length - 1 && <span aria-hidden className="absolute top-6 bottom-1 left-[9.5px] w-px bg-border-strong" />}
                <StateMark small state={state} label={labels.states[state]} />
                <div className="flex min-w-0 flex-col">
                  {onStepSelect ? (
                    <button
                      type="button"
                      onClick={() => onStepSelect(step.id)}
                      className="relative flex items-baseline justify-between gap-3 rounded-sm text-left outline-none after:absolute after:-inset-1 hover:underline hover:decoration-foreground/25 hover:underline-offset-4 focus-visible:ring-3 focus-visible:ring-ring/40"
                    >
                      {line}
                    </button>
                  ) : (
                    <p className="flex items-baseline justify-between gap-3">{line}</p>
                  )}
                  {step.detail && <p className="text-[13px] text-muted-foreground">{step.detail}</p>}
                  {here && reason && <div className="pt-1">{reason}</div>}
                </div>
              </li>
            )
          })}
        </ol>
      </div>
      {stopped && run.resumeLabel && onResume && (
        <div className="flex shrink-0 flex-col gap-2 border-t p-3">
          {failure && (
            <p id={errorId} role="alert" className="flex items-start gap-1.5 text-[13px] text-danger-subtle-foreground">
              <CircleAlertIcon aria-hidden className="mt-0.5 size-3.5 shrink-0" />
              <span className="min-w-0 [overflow-wrap:anywhere]">{failure}</span>
            </p>
          )}
          <Button type="button" variant="outline" className="w-full" data-resume loading={busy} aria-describedby={failure ? errorId : undefined} onClick={onResume}>
            {run.resumeLabel}
          </Button>
        </div>
      )}
    </div>
  )
}

/** Rows are unknown until they load, so these are sized by hand to a real row. */
function LoadingRows() {
  return (
    <div>
      {["w-24", "w-20", "w-28", "w-24"].map((width, index) => (
        <div key={index} className="flex items-start gap-3 px-2 py-2.5">
          <Skeleton className="size-7 shrink-0 rounded-full" />
          <div className="flex min-w-0 flex-1 flex-col gap-1.5 py-0.5">
            <div className="flex justify-between">
              <Skeleton className={cn("h-4", width)} />
              <Skeleton className="h-3.5 w-9" />
            </div>
            <Skeleton className="h-3.5 w-44 max-w-full" />
          </div>
        </div>
      ))}
    </div>
  )
}

export { RunHistory, type HistoryRun, type RunHistoryLabels, type RunHistoryProps, type RunState, type RunStep }
