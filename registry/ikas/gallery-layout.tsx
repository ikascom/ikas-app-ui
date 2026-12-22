"use client"

import * as React from "react"
import { ArrowRightIcon, LayoutGridIcon } from "lucide-react"

import { formatCount } from "@/lib/store-format"
import { cn } from "@/lib/utils"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { Spinner } from "@/components/ui/spinner"
import { EmptyState } from "@/components/ikas/empty-state"
import { SegmentedControl } from "@/components/ikas/segmented-control"
import { BlankSketch } from "@/components/ikas/widget-sketch"

const isPromise = (value: unknown): value is PromiseLike<unknown> => typeof (value as PromiseLike<unknown> | null | undefined)?.then === "function"

type GalleryItem = {
  id: string
  title: string
  /** What it does for the store, in a few words. */
  description?: string
  /** The filter it belongs to. */
  group?: string
  /** One short mark: "En çok seçilen". */
  badge?: string
  /** The design itself, 224px high. As a function it is told when its tile is in use, to show what it does. */
  preview: React.ReactNode | ((active: boolean) => React.ReactNode)
}

type GalleryLayoutLabels = {
  filter: string
  all: string
  /** Read out after filtering. */
  results: (count: number) => string
  pending: string
  retry: string
  /** Shown when `onPick` rejects without a message. */
  pickError: string
  emptyTitle: string
  emptyDescription: string
  groupEmptyTitle: (group: string) => string
  showAll: string
  errorTitle: string
  errorDescription: string
}

const defaultLabels: GalleryLayoutLabels = {
  filter: "Tasarımları süz",
  all: "Tümü",
  results: (count) => `${formatCount(count)} tasarım`,
  pending: "Açılıyor",
  retry: "Tekrar dene",
  pickError: "Tasarım açılamadı.",
  emptyTitle: "Henüz hazır tasarım yok",
  emptyDescription: "Yeni tasarımlar eklendiğinde burada görürsünüz.",
  groupEmptyTitle: (group) => `${group} grubunda henüz tasarım yok`,
  showAll: "Tümünü göster",
  errorTitle: "Tasarımlar yüklenemedi",
  errorDescription: "Bağlantınızı kontrol edip tekrar deneyin.",
}

type GalleryLayoutProps = Omit<React.ComponentProps<"div">, "children"> & {
  /** Ready designs, best first. */
  items: GalleryItem[]
  /** Names of the filters, in order. Taken from `items` when left out; give them to keep the filters in place while loading. */
  groups?: string[]
  /** First tile: start from nothing. Without `preview` it draws an empty page. */
  blank?: Pick<GalleryItem, "title" | "description"> & Partial<Pick<GalleryItem, "preview">>
  /** Opens the picked design; `null` is the blank tile. Return a promise to keep the tile busy, reject with an Error to say why it did not open. */
  onPick: (item: GalleryItem | null) => Promise<unknown> | void
  /** Shows placeholder tiles. The blank tile can be picked already. */
  loading?: boolean
  /** The designs could not be read. `true` for the built-in text, or your own sentence. */
  error?: React.ReactNode
  /** Adds "Tekrar dene" to the error state. Set `loading` while it runs. */
  onRetry?: () => void
  /** Replaces the built-in Turkish texts. */
  labels?: Partial<GalleryLayoutLabels>
}

/** No group has an empty name, so it is safe as the filter's own value. */
const ALL = ""
const PLACEHOLDERS = 5

const drawBlank = (active: boolean) => <BlankSketch active={active} />

/** Start from something that works: ready designs drawn live, plus an empty one. */
function GalleryLayout({ items, groups: groupsProp, blank, onPick, loading = false, error, onRetry, labels: labelsProp, className, ...props }: GalleryLayoutProps) {
  const labels = { ...defaultLabels, ...labelsProp }
  const [picked, setPicked] = React.useState(ALL)
  const [busy, setBusy] = React.useState<string | null>(null)
  const [failed, setFailed] = React.useState<{ key: string; message: string } | null>(null)
  const running = React.useRef(false)
  const alive = React.useRef(true)
  const filterRef = React.useRef<HTMLDivElement>(null)

  React.useEffect(() => {
    alive.current = true
    return () => {
      alive.current = false
    }
  }, [])

  const groups = groupsProp ?? [...new Set(items.flatMap((item) => item.group || []))]
  // The chosen group may be gone after a reload.
  const group = groups.includes(picked) ? picked : ALL
  const ready = !loading && !error
  const shown = ready ? items.filter((item) => group === ALL || item.group === group) : []
  const withBlank = blank && group === ALL

  async function pick(key: string, item: GalleryItem | null) {
    if (running.current) return
    running.current = true
    setFailed(null)
    try {
      const result = onPick(item)
      if (isPromise(result)) {
        setBusy(key)
        await result
      }
    } catch (reason) {
      if (alive.current) setFailed({ key, message: (reason instanceof Error && reason.message) || labels.pickError })
    } finally {
      running.current = false
      if (alive.current) setBusy(null)
    }
  }

  function tile(item: GalleryItem | null, { title, description, badge, preview }: Omit<GalleryItem, "id">) {
    const key = item ? `item-${item.id}` : "blank"
    return (
      <GalleryTile
        key={key}
        title={title}
        description={description}
        badge={badge}
        preview={preview}
        busy={busy === key}
        locked={busy !== null}
        error={failed?.key === key ? failed.message : undefined}
        retryLabel={labels.retry}
        onPick={() => pick(key, item)}
      />
    )
  }

  return (
    <div data-slot="gallery-layout" className={cn("@container flex flex-col gap-5", className)} {...props}>
      {groups.length > 1 && (
        <div ref={filterRef}>
          <SegmentedControl
            mode="radio"
            aria-label={labels.filter}
            value={group}
            onValueChange={setPicked}
            options={[{ value: ALL, label: labels.all, badge: ready ? items.length : undefined }, ...groups.map((value) => ({ value, label: value }))]}
          />
        </div>
      )}
      <p role="status" className="sr-only">
        {busy ? labels.pending : ready && labels.results(shown.length)}
      </p>
      {(withBlank || shown.length > 0 || loading) && (
        <ul aria-busy={loading || undefined} className="grid grid-cols-1 gap-x-5 gap-y-8 @xl:grid-cols-2 @4xl:grid-cols-3">
          {withBlank && tile(null, { ...blank, preview: blank.preview ?? drawBlank })}
          {shown.map((item) => tile(item, item))}
          {loading &&
            Array.from({ length: PLACEHOLDERS }, (_, index) => (
              <li key={index} aria-hidden className="flex flex-col gap-3">
                <Skeleton className="h-56 rounded-xl" />
                <span className="flex flex-col gap-2 px-1 py-1">
                  <Skeleton className="h-3.5 w-32" />
                  <Skeleton className="h-3 w-48 max-w-full" />
                </span>
              </li>
            ))}
        </ul>
      )}
      {!loading && error ? (
        <EmptyState status="danger" title={labels.errorTitle} description={error === true ? labels.errorDescription : error} onRetry={onRetry} retryLabel={labels.retry} />
      ) : (
        ready &&
        shown.length === 0 &&
        (group !== ALL ? (
          <EmptyState
            media={<LayoutGridIcon />}
            title={labels.groupEmptyTitle(group)}
            actions={
              <Button
                type="button"
                variant="outline"
                onClick={() => {
                  setPicked(ALL)
                  // This button goes away with the empty state.
                  filterRef.current?.querySelector<HTMLElement>("button")?.focus()
                }}
              >
                {labels.showAll}
              </Button>
            }
          />
        ) : (
          !blank && <EmptyState media={<LayoutGridIcon />} title={labels.emptyTitle} description={labels.emptyDescription} />
        ))
      )}
    </div>
  )
}

/** Passing over a tile must not start it: it waits for the pointer to stay this long. In milliseconds. */
const INTENT = 80

type GalleryTileProps = Pick<GalleryItem, "title" | "description" | "badge" | "preview"> & {
  busy: boolean
  /** Some tile is opening; a second pick has to wait. */
  locked: boolean
  error?: string
  retryLabel: string
  onPick: () => void
}

function GalleryTile({ title, description, badge, preview, busy, locked, error, retryLabel, onPick }: GalleryTileProps) {
  const id = React.useId()
  const [used, setUsed] = React.useState(false)
  const buttonRef = React.useRef<HTMLButtonElement>(null)
  const timer = React.useRef(0)
  const active = used || busy

  React.useEffect(() => () => window.clearTimeout(timer.current), [])

  // Without hover the tile plays while it passes the middle of the screen, so scrolling shows them one by one.
  React.useEffect(() => {
    const node = buttonRef.current
    if (!node || !window.matchMedia("(hover: none) and (prefers-reduced-motion: no-preference)").matches) return
    // `document` as root: an app runs in an iframe, where margins on the default root are ignored.
    const observer = new IntersectionObserver(([entry]) => setUsed(entry.isIntersecting), { root: document, rootMargin: "-48% 0px -48% 0px" })
    observer.observe(node)
    return () => observer.disconnect()
  }, [])

  function rest() {
    window.clearTimeout(timer.current)
    timer.current = 0
    setUsed(false)
  }

  return (
    <li className="flex min-w-0 flex-col gap-2">
      <button
        ref={buttonRef}
        type="button"
        aria-labelledby={`${id}-title`}
        aria-describedby={[description && `${id}-text`, error && `${id}-error`].filter(Boolean).join(" ") || undefined}
        aria-disabled={locked || undefined}
        aria-busy={busy || undefined}
        onClick={() => !locked && onPick()}
        // Real movement, not pointerenter: content scrolled under a still pointer would fire that too.
        onPointerMove={(event) => {
          if (event.pointerType !== "mouse" || used || timer.current || (event.movementX === 0 && event.movementY === 0)) return
          timer.current = window.setTimeout(() => setUsed(true), INTENT)
        }}
        onPointerLeave={(event) => event.pointerType === "mouse" && rest()}
        onFocus={(event) => event.currentTarget.matches(":focus-visible") && setUsed(true)}
        onBlur={rest}
        className="group/tile flex flex-col gap-3 rounded-xl text-left outline-none aria-disabled:cursor-default"
      >
        {/* No frame around the pair and no line between them: the surface alone holds the design, the words sit on the page. */}
        <span
          aria-hidden
          className="block h-56 w-full overflow-hidden rounded-xl bg-foreground/[0.035] transition-[background-color,scale] duration-150 ease-(--ease-out) group-hover/tile:bg-foreground/[0.06] dark:group-hover/tile:bg-foreground/[0.05] group-focus-visible/tile:ring-3 group-focus-visible/tile:ring-ring/40 group-active/tile:scale-[0.99] motion-reduce:transition-none motion-reduce:group-active/tile:scale-100"
        >
          {typeof preview === "function" ? preview(active) : preview}
        </span>
        <span className="flex w-full items-start gap-3 px-1">
          <span className="flex min-w-0 flex-1 flex-col gap-0.5">
            <span id={`${id}-title`} className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm font-medium">
              {title}
              {badge && <Badge size="sm">{badge}</Badge>}
            </span>
            {description && (
              <span id={`${id}-text`} className="text-[13px] text-muted-foreground">
                {description}
              </span>
            )}
          </span>
          <span className="mt-0.5 flex size-4 shrink-0">
            {busy ? (
              <Spinner aria-hidden className="size-4" />
            ) : (
              <ArrowRightIcon
                className={cn(
                  "size-4 transition-[opacity,translate] duration-150 ease-(--ease-out) motion-reduce:transition-none",
                  // Without hover nothing else says the tile can be pressed.
                  active ? "opacity-100" : "-translate-x-1 opacity-0 [@media(hover:none)]:translate-x-0 [@media(hover:none)]:opacity-100"
                )}
              />
            )}
          </span>
        </span>
      </button>
      {error && (
        <div className="flex flex-wrap items-center justify-between gap-2 px-1">
          <p id={`${id}-error`} role="alert" className="min-w-0 flex-1 text-[13px] text-danger-subtle-foreground">
            {error}
          </p>
          <Button
            type="button"
            size="sm"
            variant="outline"
            onClick={() => {
              // This button goes away with the message.
              buttonRef.current?.focus()
              onPick()
            }}
          >
            {retryLabel}
          </Button>
        </div>
      )}
    </li>
  )
}

export { GalleryLayout, type GalleryItem, type GalleryLayoutLabels, type GalleryLayoutProps }
