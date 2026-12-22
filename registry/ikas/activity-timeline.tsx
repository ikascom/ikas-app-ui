"use client"

import * as React from "react"
import { CheckIcon, ChevronDownIcon, CircleAlertIcon, InfoIcon, TriangleAlertIcon } from "lucide-react"

import { formatCount } from "@/lib/store-format"
import { statusTint, type Status } from "@/lib/status"
import { cn } from "@/lib/utils"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { Collapse } from "@/components/ikas/collapse"
import { EmptyState } from "@/components/ikas/empty-state"

type ActivityEvent = {
  id: string
  /** Day heading, ready to read: "Bugün", "20 Aralık". Events of one day share the same text. */
  day: string
  /** Time of day, ready to read: "10:42". */
  time: string
  status: Status
  title: string
  /** Who or what did it: a person, "Otomatik eşitleme". */
  actor: string
  /** How often the same event happened in a row. One row with a count, so a retry loop does not bury the rest. */
  count?: number
  /** Opens under the row: the error text, old and new values, a retry button. */
  detail?: React.ReactNode
}

type ActivityTimelineLabels = {
  /** Read by screen readers before each title. */
  status: Record<Status, string>
  count: (count: number) => string
  loadMore: string
  /** Read by screen readers after `onLoadMore`. */
  loaded: (count: number) => string
  /** Shown when `onLoadMore` rejects without a message. */
  loadMoreError: string
  errorTitle: string
  errorDescription: string
  emptyTitle: string
  emptyDescription: string
}

const defaultLabels: ActivityTimelineLabels = {
  status: { neutral: "Kayıt", info: "Bilgi", success: "Başarılı", warning: "Uyarı", danger: "Hata" },
  count: (count) => `${formatCount(count)} kez`,
  loadMore: "Daha fazla göster",
  loaded: (count) => `${formatCount(count)} kayıt daha yüklendi`,
  loadMoreError: "Eski kayıtlar yüklenemedi. Yeniden deneyin.",
  errorTitle: "İşlem geçmişi yüklenemedi",
  errorDescription: "Bağlantınızı kontrol edip tekrar deneyin.",
  emptyTitle: "Kayıt yok",
  emptyDescription: "Bir işlem yapıldığında burada görünür.",
}

type ActivityTimelineProps = Omit<React.ComponentProps<"div">, "children"> & {
  /** Newest first. */
  events: ActivityEvent[]
  /** Shows skeleton rows. */
  loading?: boolean
  /** The events failed to load. `true` uses the default message; a string or node becomes its description. `loading` wins while set. */
  error?: React.ReactNode
  /** Adds "Tekrar dene" to the error state. Set `loading` while the retry runs. */
  onRetry?: () => void
  /** Shown when `events` is empty. Usually an EmptyState size="inline", e.g. to explain a filter without results. */
  emptyState?: React.ReactNode
  /** Loads older events; append them to `events`. Leave it out once there are no more. Reject to show a message next to the button. */
  onLoadMore?: () => Promise<unknown>
  /** Replaces the built-in texts. */
  labels?: Partial<ActivityTimelineLabels>
}

const icons: Record<Status, React.ReactNode> = {
  neutral: <span className="size-1.5 rounded-full bg-current" />,
  info: <InfoIcon />,
  success: <CheckIcon />,
  warning: <TriangleAlertIcon />,
  danger: <CircleAlertIcon />,
}

/** What happened, when, and who did it: newest first, grouped by day. */
function ActivityTimeline({ events, loading = false, error, onRetry, emptyState, onLoadMore, labels, className, ref, ...props }: ActivityTimelineProps) {
  const text = { ...defaultLabels, ...labels }
  const id = React.useId()
  const [open, setOpen] = React.useState<string[]>([])
  const [loadingMore, setLoadingMore] = React.useState(false)
  const [moreError, setMoreError] = React.useState("")
  const [notice, setNotice] = React.useState("")
  const root = React.useRef<HTMLDivElement>(null)
  React.useImperativeHandle(ref, () => root.current as HTMLDivElement)
  const alive = React.useRef(true)
  /** Events on screen when "load more" was pressed; what follows them is new. */
  const before = React.useRef<number | null>(null)
  const days = [...new Set(events.map((event) => event.day))]
  const hasMore = Boolean(onLoadMore)

  React.useEffect(() => {
    alive.current = true
    return () => {
      alive.current = false
    }
  }, [])

  React.useEffect(() => {
    if (before.current === null || loadingMore) return
    const from = before.current
    before.current = null
    if (events.length <= from) return
    setNotice(text.loaded(events.length - from))
    // The last page takes the button away; focus continues on the first new row.
    if (!hasMore) root.current?.querySelector<HTMLElement>(`[data-event="${CSS.escape(events[from].id)}"]`)?.focus({ preventScroll: true })
    // eslint-disable-next-line react-hooks/exhaustive-deps -- runs once, when the load ends
  }, [loadingMore])

  async function loadMore() {
    if (!onLoadMore || loadingMore) return
    before.current = events.length
    setLoadingMore(true)
    setMoreError("")
    setNotice("")
    try {
      await onLoadMore()
    } catch (reason) {
      before.current = null
      if (alive.current) setMoreError((reason instanceof Error && reason.message) || text.loadMoreError)
    } finally {
      if (alive.current) setLoadingMore(false)
    }
  }

  const failed = Boolean(error)
  const content = loading ? (
    <LoadingRows />
  ) : failed ? (
    <EmptyState size="inline" status="danger" title={text.errorTitle} description={error === true ? text.errorDescription : error} onRetry={onRetry} />
  ) : events.length === 0 ? (
    (emptyState ?? <EmptyState size="inline" title={text.emptyTitle} description={text.emptyDescription} />)
  ) : (
    <>
      {days.map((day) => (
        <section key={day} aria-label={day}>
          <h3 className="pb-1 text-[13px] text-muted-foreground">{day}</h3>
          <ol>
            {events
              .filter((event) => event.day === day)
              .map((event, index, list) => {
                const expanded = open.includes(event.id)
                const panel = `${id}-${event.id}`
                const row = (
                  <>
                    <span className="flex min-w-0 flex-1 flex-col text-left">
                      <span className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-sm font-medium">
                        <span className="min-w-0 [overflow-wrap:anywhere]">
                          <span className="sr-only">{text.status[event.status]}: </span>
                          {event.title}
                        </span>
                        {event.count !== undefined && event.count > 1 && <Badge size="sm">{text.count(event.count)}</Badge>}
                      </span>
                      <span className="text-[13px] text-muted-foreground">{event.actor}</span>
                    </span>
                    <time className="shrink-0 pt-0.5 text-[13px] text-muted-foreground tabular-nums">{event.time}</time>
                    <ChevronDownIcon
                      aria-hidden
                      className={cn("mt-0.5 size-4 shrink-0 text-icon transition-[rotate] duration-150 motion-reduce:transition-none", !event.detail && "invisible", expanded && "rotate-180")}
                    />
                  </>
                )
                return (
                  <li key={event.id} data-event={event.id} tabIndex={-1} className="relative flex gap-3 rounded-lg pb-1 outline-none focus-visible:ring-3 focus-visible:ring-ring/30">
                    {index < list.length - 1 && <span aria-hidden className="absolute top-9 bottom-0 left-3 w-px -translate-x-1/2 bg-border" />}
                    <span
                      aria-hidden
                      className={cn(statusTint[event.status], "mt-2 flex size-6 shrink-0 items-center justify-center rounded-full bg-(--s-subtle) text-(--s-icon) [&_svg]:size-3.5")}
                    >
                      {icons[event.status]}
                    </span>
                    <div className="min-w-0 flex-1">
                      {event.detail ? (
                        <>
                          <button
                            type="button"
                            aria-expanded={expanded}
                            aria-controls={expanded ? panel : undefined}
                            onClick={() => setOpen(expanded ? open.filter((other) => other !== event.id) : [...open, event.id])}
                            className="flex w-full items-start gap-3 rounded-lg px-2 py-1.5 outline-none hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/30"
                          >
                            {row}
                          </button>
                          <Collapse open={expanded} id={panel}>
                            <div className="mx-2 mt-1 mb-2 rounded-lg bg-muted px-3 py-2.5 text-[13px]">{event.detail}</div>
                          </Collapse>
                        </>
                      ) : (
                        <div className="flex items-start gap-3 px-2 py-1.5">{row}</div>
                      )}
                    </div>
                  </li>
                )
              })}
          </ol>
        </section>
      ))}
      {onLoadMore && (
        <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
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
    </>
  )

  return (
    <div data-slot="activity-timeline" aria-busy={loading || undefined} className={cn("flex w-full flex-col gap-4", className)} {...props} ref={root}>
      {content}
      <span role="status" className="sr-only">
        {notice}
      </span>
    </div>
  )
}

/** Rows are unknown until they load, so these are sized by hand to a real row. */
function LoadingRows() {
  return (
    <div>
      <Skeleton className="mb-1 h-5 w-14" />
      {["w-44", "w-36", "w-52", "w-40"].map((width) => (
        <div key={width} className="flex gap-3 pb-1">
          <Skeleton className="mt-2 size-6 shrink-0 rounded-full" />
          <div className="flex min-w-0 flex-1 items-start gap-3 px-2 py-1.5">
            <div className="flex min-w-0 flex-1 flex-col gap-1.5 py-0.5">
              <Skeleton className={cn("h-4 max-w-full", width)} />
              <Skeleton className="h-3.5 w-24 max-w-full" />
            </div>
            <Skeleton className="mt-1 mr-7 h-4 w-9" />
          </div>
        </div>
      ))}
    </div>
  )
}

export { ActivityTimeline, type ActivityEvent, type ActivityTimelineLabels, type ActivityTimelineProps }
