"use client"

import * as React from "react"
import { ArrowRightIcon, HistoryIcon } from "lucide-react"

import { cn } from "@/lib/utils"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { Banner } from "@/components/ikas/banner"
import { EmptyState } from "@/components/ikas/empty-state"

type HistoryVersion<T> = {
  id: string
  /** Given by a person, e.g. "İlk taslak". Without it the time is the name. */
  name?: string
  /** When it was saved, ready to read: "Bugün 14.20". */
  time: string
  /** Who saved it. */
  by?: string
  /** The design itself. `diff` and `renderPreview` get it. */
  value: T
  /** This is the one customers see. */
  published?: boolean
}

/** One difference in words. Leave `before` out for something that comes back, `after` for something that goes. */
type VersionChange = { id: string; label: string; before?: string; after?: string }

type VersionHistoryLabels = {
  /** Name of the strip. */
  versions: string
  current: string
  published: string
  changes: string
  /** Read out before a value that goes and one that comes. */
  before: string
  after: string
  noChanges: string
  /** Next to the current version when it is picked. */
  pickHint: string
  /** There is nothing to go back to yet. */
  onlyVersion: string
  restore: string
  restoreNote: string
  /** After a restore, with the name of the version. */
  restored: (name: string) => string
  restoreError: string
  restoreErrorDescription: string
  retry: string
  errorTitle: string
  errorDescription: string
  emptyTitle: string
  emptyDescription: string
}

const defaultLabels: VersionHistoryLabels = {
  versions: "Sürümler, yeniden eskiye",
  current: "Şimdiki",
  published: "Yayında",
  changes: "Geri dönerseniz",
  before: "Şimdiki:",
  after: "Eski:",
  noChanges: "Şimdiki hâliyle aynı.",
  pickHint: "Aşağıdan eski bir hâli seçin, yan yana görün.",
  onlyVersion: "Şimdilik tek sürüm var. Değiştirip kaydettikçe eski hâlleri burada birikir.",
  restore: "Bu hâline dön",
  restoreNote: "Şimdiki hâli de geçmişte kalır, yayındaki değişmez.",
  restored: (name) => `“${name}” geri geldi. Önceki hâli geçmişte duruyor.`,
  restoreError: "Eski hâline dönülemedi",
  restoreErrorDescription: "Şimdiki hâli duruyor. Bağlantınızı kontrol edip tekrar deneyin.",
  retry: "Tekrar dene",
  errorTitle: "Sürümler yüklenemedi",
  errorDescription: "Bağlantınızı kontrol edip tekrar deneyin.",
  emptyTitle: "Henüz sürüm yok",
  emptyDescription: "İlk kaydettiğinizde burada görünür.",
}

type VersionHistoryProps<T> = Omit<React.ComponentProps<"div">, "children"> & {
  /** Newest first. The first one is what is being edited now. */
  versions: HistoryVersion<T>[]
  /** Differences in words, from the current value to the older one. */
  diff: (current: T, older: T) => VersionChange[]
  /**
   * Draws a version so that it fills its box. The box is large on the stage and small in the strip, so size the
   * drawing with container units. Draw buttons and links as plain spans: the strip puts this inside a button.
   */
  renderPreview: (value: T) => React.ReactNode
  /**
   * Adds the old value as a new version on top, so nothing is lost. Return the promise: the button waits for it,
   * and a rejection is shown with a retry.
   */
  onRestore: (version: HistoryVersion<T>) => unknown
  /** The versions are on their way. */
  loading?: boolean
  /** The versions could not be loaded. `true` uses the default text; a string or node replaces it. */
  error?: React.ReactNode
  /** Adds "Tekrar dene" to that error. Set `loading` while it runs. */
  onRetry?: () => void
  /** Replaces the Turkish texts. Pass only the ones you change. */
  labels?: Partial<VersionHistoryLabels>
}

const stageGrid = "grid grid-cols-2 gap-x-4 gap-y-6 rounded-xl bg-foreground/[0.04] p-4 @2xl:gap-x-8 @2xl:p-6 @4xl:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_17rem] @4xl:p-8"
const stageHeight = "h-52 @md:h-72 @4xl:h-[27rem]"

/**
 * Past states of one design, told by the design itself: a strip of what it looked like, and on the stage the
 * picked one beside today's. People remember a picture better than a time.
 */
function VersionHistory<T>({ versions, diff, renderPreview, onRestore, loading = false, error, onRetry, labels: labelsProp, className, ...props }: VersionHistoryProps<T>) {
  const labels = { ...defaultLabels, ...labelsProp }
  const [openId, setOpenId] = React.useState<string | null>(null)
  const [busy, setBusy] = React.useState(false)
  const [failure, setFailure] = React.useState<{ id: string; message: string } | null>(null)
  const [restored, setRestored] = React.useState<string | null>(null)
  const strip = React.useRef<HTMLOListElement>(null)
  const running = React.useRef(false)
  const mounted = React.useRef(true)
  React.useEffect(() => {
    mounted.current = true
    return () => {
      mounted.current = false
    }
  }, [])

  const now = versions[0] as HistoryVersion<T> | undefined
  // Until one is picked the last saved state is open: going back one step is what people come for.
  const open = openId === null ? (versions[1] ?? now) : (versions.find((version) => version.id === openId) ?? now)
  const nameOf = (version: HistoryVersion<T>) => version.name ?? version.time
  const detailOf = (version: HistoryVersion<T>) => [version.name && version.time, version.by].filter(Boolean).join(", ")

  if (loading)
    return (
      <div data-slot="version-history" aria-busy className={cn("@container w-full min-w-0", className)} {...props}>
        <div className="flex flex-col gap-6">
          <div className={stageGrid}>
            <Skeleton className={cn("rounded-lg", stageHeight)} />
            <Skeleton className={cn("rounded-lg", stageHeight)} />
            <div className="col-span-2 flex flex-col gap-4 @4xl:col-span-1">
              <Skeleton className="h-5 w-32" />
              <Skeleton className="h-10" />
              <Skeleton className="h-10" />
            </div>
          </div>
          <div className="flex gap-4 overflow-hidden p-1">
            {Array.from({ length: 4 }, (_, index) => (
              <Skeleton key={index} className="h-44 w-28 shrink-0 rounded-lg @md:w-36" />
            ))}
          </div>
        </div>
      </div>
    )

  if (error || !now || !open)
    return (
      <div data-slot="version-history" className={cn("w-full min-w-0 rounded-xl bg-card shadow-card", className)} {...props}>
        {error ? (
          <EmptyState status="danger" title={labels.errorTitle} description={error === true ? labels.errorDescription : error} onRetry={onRetry} retryLabel={labels.retry} />
        ) : (
          <EmptyState media={<HistoryIcon />} title={labels.emptyTitle} description={labels.emptyDescription} />
        )}
      </div>
    )

  const isNow = open === now
  const changes = isNow ? [] : diff(now.value, open.value)

  function pick(version: HistoryVersion<T>) {
    setOpenId(version.id)
    setFailure(null)
    setRestored(null)
  }

  function onKeyDown(event: React.KeyboardEvent, index: number) {
    const next = event.key === "ArrowRight" ? index + 1 : event.key === "ArrowLeft" ? index - 1 : event.key === "Home" ? 0 : event.key === "End" ? versions.length - 1 : -1
    if (!versions[next]) return
    event.preventDefault()
    pick(versions[next])
    strip.current?.querySelectorAll("button")[next]?.focus()
  }

  async function restore(version: HistoryVersion<T>) {
    if (running.current) return
    running.current = true
    setBusy(true)
    setFailure(null)
    setRestored(null)
    try {
      await onRestore(version)
      if (!mounted.current) return
      // Back to the current one, which now looks like the one that was picked. "" matches no version.
      setOpenId("")
      setRestored(nameOf(version))
      requestAnimationFrame(() => strip.current?.querySelector("button")?.focus())
    } catch (reason) {
      if (mounted.current) setFailure({ id: version.id, message: reason instanceof Error && reason.message ? reason.message : labels.restoreErrorDescription })
    } finally {
      running.current = false
      if (mounted.current) setBusy(false)
    }
  }

  return (
    <div data-slot="version-history" className={cn("@container w-full min-w-0", className)} {...props}>
      <div className="flex flex-col gap-6">
        <div className={stageGrid}>
          {(isNow ? [now] : [open, now]).map((version) => {
            const current = version === now
            return (
              // Alone it keeps the size it has next to another, so picking one does not make it jump.
              <figure key={version.id} className={cn("flex min-w-0 flex-col gap-3", isNow && "col-span-2 mx-auto w-[calc(50%-0.5rem)] @2xl:w-[calc(50%-1rem)]")}>
                <div className={cn("light min-w-0 text-foreground", stageHeight)}>{renderPreview(version.value)}</div>
                <figcaption className="flex min-h-6 flex-wrap items-center justify-center gap-x-2 gap-y-0.5 text-center text-sm">
                  <span className={cn("min-w-0 break-words", current && !isNow ? "text-muted-foreground" : "font-medium")}>{current ? labels.current : nameOf(version)}</span>
                  {version.published && (
                    <Badge size="sm" status="success">
                      {labels.published}
                    </Badge>
                  )}
                  {!current && version.name && <span className="text-[13px] text-muted-foreground">{version.time}</span>}
                </figcaption>
              </figure>
            )
          })}
          <div className="col-span-2 flex min-w-0 flex-col gap-6 @4xl:col-span-1">
            <p role="status" className="text-sm empty:hidden">
              {isNow && restored ? labels.restored(restored) : ""}
            </p>
            {isNow ? (
              !restored && <p className="text-sm text-muted-foreground">{versions.length > 1 ? labels.pickHint : labels.onlyVersion}</p>
            ) : (
              <>
                <div className="flex flex-col gap-4">
                  <h3 className="text-[15px] font-semibold">{labels.changes}</h3>
                  {changes.length === 0 ? (
                    <p className="text-sm text-muted-foreground">{labels.noChanges}</p>
                  ) : (
                    <ul className="flex flex-col gap-3.5 text-sm">
                      {changes.map((change) => {
                        // Short values read best as one line: "Orman → Kobalt".
                        const short = (change.before?.length ?? 0) + (change.after?.length ?? 0) < 26
                        return (
                          <li key={change.id} className="flex min-w-0 flex-col gap-0.5">
                            <span className="text-[13px] text-muted-foreground">{change.label}</span>
                            <span className={cn("flex min-w-0 break-words", short ? "flex-wrap items-center gap-x-1.5" : "flex-col")}>
                              {change.before !== undefined && (
                                <del className="min-w-0 text-muted-foreground decoration-foreground/30">
                                  <span className="sr-only">{labels.before} </span>
                                  {change.before}
                                </del>
                              )}
                              {short && change.before !== undefined && change.after !== undefined && <ArrowRightIcon aria-hidden className="size-3.5 text-icon" />}
                              {change.after !== undefined && (
                                <ins className="min-w-0 no-underline">
                                  <span className="sr-only">{labels.after} </span>
                                  {change.after}
                                </ins>
                              )}
                            </span>
                          </li>
                        )
                      })}
                    </ul>
                  )}
                </div>
                <div className="mt-auto flex flex-col gap-2">
                  {failure?.id === open.id && (
                    <Banner status="danger" title={labels.restoreError}>
                      {failure.message}
                    </Banner>
                  )}
                  <Button type="button" disabled={changes.length === 0} loading={busy} onClick={() => restore(open)}>
                    {failure?.id === open.id ? labels.retry : labels.restore}
                  </Button>
                  <span className="text-[13px] text-muted-foreground">{labels.restoreNote}</span>
                </div>
              </>
            )}
          </div>
        </div>

        <ol ref={strip} aria-label={labels.versions} className="flex gap-4 overflow-x-auto p-1 [scrollbar-width:thin]">
          {versions.map((version, index) => {
            const on = version === open
            return (
              <li key={version.id} className="shrink-0">
                <button
                  type="button"
                  aria-current={on || undefined}
                  disabled={busy}
                  onClick={() => pick(version)}
                  onKeyDown={(event) => onKeyDown(event, index)}
                  className="group/version flex w-28 flex-col gap-2 rounded-lg text-left outline-none @md:w-36"
                >
                  <span
                    aria-hidden
                    className={cn(
                      "block h-28 w-full rounded-lg bg-foreground/[0.05] p-2.5 transition-[background-color,box-shadow] duration-150 group-focus-visible/version:ring-3 group-focus-visible/version:ring-ring/40 motion-reduce:transition-none @md:h-36 @md:p-3",
                      on ? "shadow-[0_0_0_2px_var(--foreground)]" : "group-hover/version:bg-foreground/10"
                    )}
                  >
                    <span className="light block size-full text-foreground">{renderPreview(version.value)}</span>
                  </span>
                  <span className="flex w-full flex-col px-0.5">
                    <span className="truncate text-sm font-medium">{index === 0 ? labels.current : nameOf(version)}</span>
                    <span className="line-clamp-2 text-[13px] break-words text-muted-foreground">{index === 0 ? [version.time, version.by].filter(Boolean).join(", ") : detailOf(version)}</span>
                    {version.published && <span className="text-[13px] text-success-subtle-foreground">{labels.published}</span>}
                  </span>
                </button>
              </li>
            )
          })}
        </ol>
      </div>
    </div>
  )
}

export { VersionHistory, type HistoryVersion, type VersionChange, type VersionHistoryLabels, type VersionHistoryProps }
