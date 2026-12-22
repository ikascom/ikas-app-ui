"use client"

import * as React from "react"
import { CheckIcon, CircleAlertIcon } from "lucide-react"

import { formatCount } from "@/lib/store-format"
import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import { Switch } from "@/components/ui/switch"
import { SwapText } from "@/components/ikas/swap-text"

type SyncSource = {
  id: string
  /** What is counted, lower case: "ürün". */
  label: string
  /** Why the app reads it. Shown before the sync starts. */
  description: string
  /** Records read so far. */
  done: number
  /** Leave out until it is known; the tile then only counts up. */
  total?: number
  /** Set when this source could not be read. The others go on without it. */
  problem?: {
    /** What went wrong: "Okuma izni verilmemiş". */
    message: string
    /** The button that puts it right: "İzin ver". Defaults to "Tekrar dene". */
    action?: string
  }
}

/** Something the merchant can finish without the data. */
type SyncTask = {
  id: string
  title: string
  description?: string
  /** The button: "Adı yaz". */
  action: string
  done?: boolean
}

type SyncResult = {
  title: string
  /** What was found and what is missing: "650 ürün geldi. 41 tanesinin görseli yok." */
  description: string
  /** The first thing worth doing now: "İlk widget'ı kurun". */
  action?: string
}

type FirstSyncLabels = {
  readyTitle: string
  readyDescription: string
  start: string
  runningTitle: string
  /** `minutes` is undefined until the time left is known. */
  runningDescription: (minutes?: number) => string
  sources: string
  waiting: string
  syncing: string
  synced: string
  retry: string
  tasks: string
  taskDone: string
  notify: string
  /** Shown when a callback rejects without a message. */
  error: string
}

const defaultLabels: FirstSyncLabels = {
  readyTitle: "Mağazanızı tanıyalım",
  readyDescription: "Aşağıdakileri yalnızca okuruz, mağazanızda hiçbir şey değişmez.",
  start: "Eşitlemeyi başlat",
  runningTitle: "Mağazanız geliyor",
  runningDescription: (minutes) =>
    minutes === undefined
      ? "Ne kadar süreceği birazdan belli olur. Sayfayı kapatabilirsiniz, eşitleme sürer."
      : `${minutes < 1 ? "Bir dakikadan az" : `Yaklaşık ${formatCount(Math.round(minutes))} dakika`} kaldı. Sayfayı kapatabilirsiniz, eşitleme sürer.`,
  sources: "Okunan bilgiler",
  waiting: "Sırada",
  syncing: "Geliyor",
  synced: "Hepsi geldi",
  retry: "Tekrar dene",
  tasks: "Beklerken bitirebilirsiniz",
  taskDone: "Tamam",
  notify: "Bitince e-postayla haber ver",
  error: "İşlem tamamlanamadı. Tekrar deneyin.",
}

type FirstSyncProps = Omit<React.ComponentProps<"div">, "children"> & {
  /** ready before the first sync, running while it reads, done once every readable source is in. */
  phase: "ready" | "running" | "done"
  /** Kinds of records the app reads. Two to four read well. */
  sources: SyncSource[]
  /** Whole minutes left. Leave out until it can be told honestly. */
  minutesLeft?: number
  /** Starts the sync on the server. Set `phase` to running once it accepted; reject with an Error to say why not. */
  onStart: () => Promise<unknown> | void
  /** Runs the action of a source with a `problem`. Without it the problem shows without a button. */
  onFixSource?: (source: SyncSource) => Promise<unknown> | void
  /** What can be done while waiting. Shown while running. */
  tasks?: SyncTask[]
  /** Opens a task. */
  onTask?: (task: SyncTask) => void
  /** Whether to send an e-mail at the end. */
  notify?: boolean
  /** Saves the choice. Without it the switch is not shown. */
  onNotifyChange?: (notify: boolean) => Promise<unknown> | void
  /** Headline once done. */
  result: SyncResult
  /** Runs the result's action. */
  onContinue?: () => void
  /** Replaces the built-in texts. */
  labels?: Partial<FirstSyncLabels>
}

/** Tiles per row, by number of sources, so no row ends with a lonely tile when it can be avoided. */
const columns: Record<number, string> = { 1: "", 2: "@lg:grid-cols-2", 3: "@lg:grid-cols-3", 4: "@lg:grid-cols-2 @3xl:grid-cols-4" }

/**
 * The first minutes after install. The numbers are the picture: each kind of record is a tile that
 * fills from the bottom while its count goes up, so the page shows the store arriving.
 */
function FirstSync({
  phase,
  sources,
  minutesLeft,
  onStart,
  onFixSource,
  tasks = [],
  onTask,
  notify = false,
  onNotifyChange,
  result,
  onContinue,
  labels,
  className,
  onFocus,
  onBlur,
  ...props
}: FirstSyncProps) {
  const text = { ...defaultLabels, ...labels }
  const id = React.useId()
  /** Running actions: "start", "notify" or a source id with a prefix. Sources can be fixed side by side. */
  const [busy, setBusy] = React.useState<string[]>([])
  const [errors, setErrors] = React.useState<Record<string, string>>({})
  const running = React.useRef(new Set<string>())
  const alive = React.useRef(true)
  const heading = React.useRef<HTMLHeadingElement>(null)
  const hasFocus = React.useRef(false)

  React.useEffect(() => {
    alive.current = true
    return () => {
      alive.current = false
    }
  }, [])

  // Starting, finishing and fixing take away the button that was pressed; the keyboard goes on from the heading.
  React.useEffect(() => {
    if (hasFocus.current && document.activeElement === document.body) heading.current?.focus({ preventScroll: true })
  })

  async function run(key: string, work: () => Promise<unknown> | void) {
    if (running.current.has(key)) return
    running.current.add(key)
    setBusy([...running.current])
    setErrors((current) => ({ ...current, [key]: "" }))
    try {
      await work()
    } catch (reason) {
      if (alive.current) setErrors((current) => ({ ...current, [key]: (reason instanceof Error && reason.message) || text.error }))
    } finally {
      running.current.delete(key)
      if (alive.current) setBusy([...running.current])
    }
  }

  const title = phase === "ready" ? text.readyTitle : phase === "running" ? text.runningTitle : result.title

  return (
    <div
      data-slot="first-sync"
      data-phase={phase}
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
      <div className="flex flex-col items-start gap-4 @lg:flex-row @lg:items-end @lg:justify-between">
        <div className="flex max-w-md min-w-0 flex-col gap-1.5">
          <h2 ref={heading} tabIndex={-1} className="rounded-sm text-xl leading-tight font-semibold tracking-[-0.02em] outline-none focus-visible:ring-3 focus-visible:ring-ring/30">
            <SwapText>{title}</SwapText>
          </h2>
          <p role="status" className="text-sm leading-6 text-pretty text-muted-foreground">
            {phase === "ready" ? text.readyDescription : phase === "running" ? text.runningDescription(minutesLeft) : result.description}
          </p>
        </div>
        {phase === "ready" && (
          <Button type="button" className="shrink-0" loading={busy.includes("start")} onClick={() => void run("start", onStart)}>
            {errors.start ? text.retry : text.start}
          </Button>
        )}
        {phase === "done" && result.action && (
          <Button type="button" className="shrink-0" onClick={onContinue}>
            {result.action}
          </Button>
        )}
      </div>

      {phase === "ready" && errors.start && <ErrorLine className="-mt-4">{errors.start}</ErrorLine>}

      <ul aria-label={text.sources} className={cn("grid gap-3", columns[sources.length] ?? "@lg:grid-cols-3")}>
        {sources.map((source) => {
          const blocked = phase !== "ready" && source.problem !== undefined
          const known = source.total !== undefined
          const finished = phase !== "ready" && !blocked && (phase === "done" || (source.total !== undefined && source.done >= source.total))
          const share = phase === "ready" || blocked || !source.total ? 0 : Math.min(1, source.done / source.total)
          const key = `source:${source.id}`
          const error = errors[key]
          return (
            <li
              key={source.id}
              data-state={phase === "ready" ? "ready" : blocked ? "problem" : finished ? "done" : source.done === 0 ? "waiting" : "running"}
              className={cn("relative isolate flex min-h-28 flex-col justify-between gap-4 overflow-hidden rounded-xl p-4 @lg:min-h-44 @lg:p-5", blocked ? "bg-warning-subtle text-warning-subtle-foreground" : "bg-muted")}
            >
              <span
                aria-hidden
                className={cn(
                  "absolute inset-0 -z-10 origin-bottom transition-[scale,background-color] duration-500 ease-(--ease-out) motion-reduce:transition-none",
                  finished ? "bg-success-subtle" : "bg-foreground/[0.05]"
                )}
                // An empty store is finished too: its tile turns green although there was nothing to count.
                style={{ scale: `1 ${finished ? 1 : share}` }}
              />
              {phase === "ready" || blocked ? (
                <span className="text-base font-semibold tracking-[-0.01em] first-letter:uppercase">{source.label}</span>
              ) : (
                <span className="flex flex-col">
                  {/* Changes several times a second, so it just changes; rolling digits would never be readable. */}
                  <span className="text-2xl font-semibold tracking-[-0.02em] tabular-nums @lg:text-3xl">{formatCount(source.done)}</span>
                  <span className={cn("text-sm", finished ? "text-success-subtle-foreground" : "text-neutral-subtle-foreground")}>
                    {!finished && known ? `/ ${formatCount(source.total ?? 0)} ${source.label}` : source.label}
                  </span>
                </span>
              )}
              {blocked ? (
                <span className="flex flex-col items-start gap-2.5 text-[13px]">
                  <span id={`${id}-${source.id}`} role={error ? "alert" : undefined} className="[overflow-wrap:anywhere]">
                    {error || source.problem?.message}
                  </span>
                  {onFixSource && (
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      aria-describedby={`${id}-${source.id}`}
                      loading={busy.includes(key)}
                      onClick={() => void run(key, () => onFixSource(source))}
                    >
                      {source.problem?.action ?? text.retry}
                    </Button>
                  )}
                </span>
              ) : (
                <span className={cn("flex items-center gap-1.5 text-[13px]", finished ? "text-success-subtle-foreground" : "text-neutral-subtle-foreground")}>
                  {finished && <CheckIcon aria-hidden className="size-3.5 shrink-0" />}
                  {phase === "ready" ? source.description : finished ? text.synced : source.done === 0 ? text.waiting : text.syncing}
                </span>
              )}
            </li>
          )
        })}
      </ul>

      {phase === "running" && (tasks.length > 0 || onNotifyChange) && (
        <div className="flex flex-col gap-5">
          {tasks.length > 0 && (
            <>
              <h3 id={`${id}-tasks`} className="text-[15px] font-semibold">
                {text.tasks}
              </h3>
              <ul aria-labelledby={`${id}-tasks`} className="flex flex-col gap-5">
                {tasks.map((task) => (
                  <li key={task.id} className="flex min-h-8 items-center justify-between gap-6">
                    <span className="flex min-w-0 flex-col">
                      <span className={cn("text-sm font-medium transition-colors duration-150", task.done && "text-muted-foreground line-through decoration-foreground/30")}>{task.title}</span>
                      {task.description && <span className="text-[13px] text-muted-foreground">{task.description}</span>}
                    </span>
                    {task.done ? (
                      <span className="flex shrink-0 items-center gap-1.5 text-[13px] font-medium text-success-subtle-foreground">
                        <CheckIcon aria-hidden className="size-3.5" />
                        {text.taskDone}
                      </span>
                    ) : (
                      <Button type="button" variant="outline" size="sm" onClick={() => onTask?.(task)}>
                        {task.action}
                      </Button>
                    )}
                  </li>
                ))}
              </ul>
            </>
          )}
          {onNotifyChange && (
            <div className="flex flex-col gap-1.5">
              <label htmlFor={`${id}-notify`} className="flex items-center justify-between gap-6 text-sm font-medium">
                {text.notify}
                <Switch
                  id={`${id}-notify`}
                  checked={notify}
                  disabled={busy.includes("notify")}
                  aria-describedby={errors.notify ? `${id}-notify-error` : undefined}
                  onCheckedChange={(next) => void run("notify", () => onNotifyChange(next))}
                />
              </label>
              {errors.notify && <ErrorLine id={`${id}-notify-error`}>{errors.notify}</ErrorLine>}
            </div>
          )}
        </div>
      )}
    </div>
  )
}

function ErrorLine({ className, children, ...props }: React.ComponentProps<"p">) {
  return (
    <p role="alert" className={cn("flex items-start gap-1.5 text-[13px] text-danger-subtle-foreground", className)} {...props}>
      <CircleAlertIcon aria-hidden className="mt-0.5 size-3.5 shrink-0" />
      <span className="min-w-0 [overflow-wrap:anywhere]">{children}</span>
    </p>
  )
}

export { FirstSync, type FirstSyncLabels, type FirstSyncProps, type SyncResult, type SyncSource, type SyncTask }
