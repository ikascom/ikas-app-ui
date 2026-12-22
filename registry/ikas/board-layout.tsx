"use client"

import * as React from "react"
import { ArrowRightIcon, EllipsisIcon, OctagonAlertIcon } from "lucide-react"

import { cn } from "@/lib/utils"
import { formatCount } from "@/lib/store-format"
import { Button } from "@/components/ui/button"
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuTrigger } from "@/components/ui/dropdown-menu"
import { Skeleton } from "@/components/ui/skeleton"
import { SegmentedControl } from "@/components/ikas/segmented-control"

type BoardStage = {
  id: string
  label: string
  /** Most cards the stage can take at once. Past it the count says so; nothing is blocked. */
  limit?: number
}

type BoardLayoutLabels = {
  /** Name of the stage picker on narrow widths. */
  stagePicker: string
  /** Name of a card's menu button. */
  menu: (card: string) => string
  /** Heading of that menu. */
  moveTo: string
  /** Next to a stage's name. `shown` is less than `total` while a filter hides some; `limit` is set only when it is passed. */
  count: (shown: number, total: number, limit?: number) => string
  /** A stage without cards. */
  empty: string
  /** A stage whose cards are all hidden by the filter. */
  filtered: string
  /** Read out after a move. */
  moved: (card: string, stage: string) => string
  /** On a card that could not be moved, when the rejection has no message. */
  failed: string
  retry: string
}

const defaultLabels: BoardLayoutLabels = {
  stagePicker: "Aşama",
  menu: (card) => `${card}: aşamasını değiştir`,
  moveTo: "Aşamaya taşı",
  count: (shown, total, limit) => `${shown === total ? "" : `${formatCount(shown)} / `}${formatCount(total)}${limit === undefined ? "" : `, sınır ${formatCount(limit)}`}`,
  empty: "Bu aşamada kart yok",
  filtered: "Süzgece uyan yok",
  moved: (card, stage) => `${card}, ${stage} aşamasına taşındı`,
  failed: "Taşınamadı. Bağlantınızı kontrol edip tekrar deneyin.",
  retry: "Tekrar dene",
}

type BoardLayoutProps<T extends { id: string; stage: string }> = Omit<React.ComponentProps<"div">, "children"> & {
  /** Columns, in the order work goes through them. */
  stages: BoardStage[]
  /** The cards to show, after your filters. `stage` is the id of the column a card is in. */
  cards: T[]
  /**
   * Moves a card. Return the promise of your request and change `cards` once it is stored: the card waits
   * in its new column meanwhile, and a rejection puts it back and shows the message of the `Error` on it.
   */
  onMove: (card: T, stage: string) => unknown
  /** Body of a card. The frame, the drag and the move controls come from the board. */
  renderCard: (card: T) => React.ReactNode
  /** Left end of a card's last line, e.g. who has it. */
  renderMeta?: (card: T) => React.ReactNode
  /** Accessible name of a card, e.g. "1048, Keten gömlek". */
  cardLabel: (card: T) => string
  /** Cards per stage id before filtering. Pass it while a filter is on, so the count reads "2 / 8". */
  totals?: Record<string, number>
  /** Height of the columns in px. Long ones scroll on their own, so every stage name stays in view. */
  height?: number
  /** Placeholder cards until the first load is done. */
  loading?: boolean
  /** Replaces the Turkish texts. Pass only the ones you change. */
  labels?: Partial<BoardLayoutLabels>
}

const isPromise = (value: unknown): value is PromiseLike<unknown> => typeof (value as PromiseLike<unknown> | null | undefined)?.then === "function"

function without<V>(record: Record<string, V>, id: string) {
  const rest = { ...record }
  delete rest[id]
  return rest
}

/** Work that goes through stages. Drag a card, press its arrow for the next stage, or pick any stage from its menu. */
function BoardLayout<T extends { id: string; stage: string }>({
  stages,
  cards,
  onMove,
  renderCard,
  renderMeta,
  cardLabel,
  totals,
  height = 420,
  loading = false,
  labels: labelsProp,
  className,
  style,
  onKeyDownCapture,
  onPointerDownCapture,
  ...props
}: BoardLayoutProps<T>) {
  const labels = { ...defaultLabels, ...labelsProp }
  const root = React.useRef<HTMLDivElement>(null)
  const track = React.useRef<HTMLDivElement>(null)
  const [dragging, setDragging] = React.useState<string | null>(null)
  const [over, setOver] = React.useState<string | null>(null)
  /** Card id → stage it is on its way to, while the request runs. */
  const [pending, setPending] = React.useState<Record<string, string>>({})
  const [failures, setFailures] = React.useState<Record<string, { from: string; stage: string; message: string }>>({})
  const [notice, setNotice] = React.useState("")
  const [inView, setInView] = React.useState(stages[0]?.id ?? "")
  const running = React.useRef(new Set<string>())
  /** A moved card is a new element in another column, so its focus has to be carried over. */
  const follow = React.useRef<{ id: string; stage: string; scroll: boolean } | null>(null)
  /** Moved with the keyboard? Then the board scrolls along to show the focus. A tap leaves the view where it is. */
  const byKey = React.useRef(false)

  const stageOf = (card: T) => pending[card.id] ?? card.stage
  const labelOf = (stage: string) => stages.find((item) => item.id === stage)?.label ?? stage
  const cardNode = (id: string) => root.current?.querySelector<HTMLElement>(`[data-card="${CSS.escape(id)}"]`)

  function totalOf(stage: string, shown: number) {
    if (!totals) return shown
    // Cards on their way already sit in the new column; the app's totals do not know yet.
    const shift = cards.reduce((sum, card) => (stageOf(card) === card.stage ? sum : sum + Number(stageOf(card) === stage) - Number(card.stage === stage)), 0)
    return Math.max(shown, (totals[stage] ?? 0) + shift)
  }

  React.useEffect(() => {
    const target = follow.current
    const node = target && cardNode(target.id)
    if (!target) return
    if (!node || node.dataset.stage !== target.stage) {
      // The app did not take the move, so there is nothing to follow.
      if (!running.current.has(target.id)) follow.current = null
      return
    }
    follow.current = null
    const active = document.activeElement
    if (active && active !== document.body && root.current && !root.current.contains(active) && !active.closest("[role=menu]")) return
    node.focus({ preventScroll: !target.scroll })
  })

  async function move(card: T, stage: string) {
    const from = card.stage
    if (stage === from || running.current.has(card.id)) return
    running.current.add(card.id)
    setFailures((before) => without(before, card.id))
    follow.current = { id: card.id, stage, scroll: byKey.current }
    try {
      const result = onMove(card, stage)
      if (isPromise(result)) {
        setPending((before) => ({ ...before, [card.id]: stage }))
        await result
      }
      setNotice(labels.moved(cardLabel(card), labelOf(stage)))
    } catch (reason) {
      // Back where it was. The focus follows only if it is still on the card.
      if (cardNode(card.id)?.contains(document.activeElement)) follow.current = { id: card.id, stage: from, scroll: byKey.current }
      setNotice("")
      setFailures((before) => ({ ...before, [card.id]: { from, stage, message: (reason instanceof Error && reason.message) || labels.failed } }))
    }
    running.current.delete(card.id)
    setPending((before) => without(before, card.id))
  }

  /** The column that starts closest to the left edge is the one the picker marks. */
  function onScroll() {
    const box = track.current
    if (!box) return
    const columns = Array.from(box.children) as HTMLElement[]
    const left = box.getBoundingClientRect().left
    const distance = columns.map((column) => Math.abs(column.getBoundingClientRect().left - left))
    const nearest = box.scrollLeft + box.clientWidth >= box.scrollWidth - 2 ? columns.length - 1 : distance.indexOf(Math.min(...distance))
    if (stages[nearest]) setInView(stages[nearest].id)
  }

  // Keeps the marked stage visible in the picker, which is wider than a phone with four or five stages.
  React.useEffect(() => {
    const active = root.current?.querySelector<HTMLElement>("[data-board-picker] [aria-checked=true]")
    const strip = active?.parentElement
    if (!active || !strip) return
    const [box, item] = [strip.getBoundingClientRect(), active.getBoundingClientRect()]
    if (item.left < box.left || item.right > box.right) strip.scrollLeft += item.left - box.left - (box.width - item.width) / 2
  }, [inView])

  function show(stage: string) {
    const box = track.current
    const column = box?.children[stages.findIndex((item) => item.id === stage)]
    if (!box || !column) return
    const smooth = !window.matchMedia("(prefers-reduced-motion: reduce)").matches
    box.scrollTo({ left: box.scrollLeft + column.getBoundingClientRect().left - box.getBoundingClientRect().left, behavior: smooth ? "smooth" : "auto" })
  }

  const columns = stages.map((stage) => {
    const list = cards.filter((card) => stageOf(card) === stage.id)
    const total = totalOf(stage.id, list.length)
    return { stage, list, total, crowded: stage.limit !== undefined && total > stage.limit }
  })

  return (
    <div
      ref={root}
      data-slot="board-layout"
      aria-busy={loading || undefined}
      className={cn("@container flex w-full min-w-0 flex-col gap-3", className)}
      style={{ "--board-height": `${height}px`, ...style } as React.CSSProperties}
      onKeyDownCapture={(event) => {
        byKey.current = true
        onKeyDownCapture?.(event)
      }}
      onPointerDownCapture={(event) => {
        byKey.current = false
        onPointerDownCapture?.(event)
      }}
      {...props}
    >
      <div data-board-picker className="@xl:hidden">
        <SegmentedControl
          mode="radio"
          aria-label={labels.stagePicker}
          value={inView}
          onValueChange={show}
          options={columns.map(({ stage, total }) => ({ value: stage.id, label: stage.label, badge: loading ? undefined : formatCount(total) }))}
        />
      </div>

      <div
        ref={track}
        onScroll={onScroll}
        className="grid snap-x snap-mandatory auto-cols-[88%] grid-flow-col gap-3 overflow-x-auto pb-1 [scrollbar-width:thin] @xl:snap-none @xl:auto-cols-[minmax(14rem,1fr)]"
      >
        {columns.map(({ stage, list, total, crowded }, index) => {
          const next = stages[index + 1]
          return (
            <section
              key={stage.id}
              aria-label={stage.label}
              onDragOver={(event) => {
                if (!dragging) return
                event.preventDefault()
                event.dataTransfer.dropEffect = "move"
                if (over !== stage.id) setOver(stage.id)
              }}
              onDragLeave={(event) => !event.currentTarget.contains(event.relatedTarget as Node | null) && setOver(null)}
              onDrop={(event) => {
                if (!dragging) return
                event.preventDefault()
                const card = cards.find((item) => item.id === dragging)
                if (card) void move(card, stage.id)
                setDragging(null)
                setOver(null)
              }}
              className={cn(
                "flex h-[min(var(--board-height),75dvh)] min-h-0 snap-start flex-col rounded-xl bg-foreground/[0.04] transition-[background-color,box-shadow] duration-150 @xl:h-(--board-height)",
                over === stage.id && "bg-info-subtle shadow-[inset_0_0_0_1px_var(--info-border)]"
              )}
            >
              <h2 className="flex shrink-0 items-center justify-between gap-2 px-3.5 pt-3 pb-1.5 text-sm font-medium">
                <span className="min-w-0 truncate">{stage.label}</span>
                {!loading && (
                  <span className={cn("shrink-0 text-[13px] font-normal tabular-nums", crowded ? "rounded-md bg-warning-subtle px-1.5 text-warning-subtle-foreground" : "text-muted-foreground")}>
                    {labels.count(list.length, total, crowded ? stage.limit : undefined)}
                  </span>
                )}
              </h2>
              <div className="min-h-0 flex-1 overflow-y-auto px-2 pt-1 pb-2 [scrollbar-width:thin] @xl:overscroll-contain">
                {loading ? (
                  <div className="flex flex-col gap-2">
                    {Array.from({ length: index % 2 ? 1 : 2 }, (_, row) => (
                      <Skeleton key={row} className="h-32 rounded-lg" />
                    ))}
                  </div>
                ) : list.length === 0 ? (
                  <p className="px-1.5 py-6 text-center text-[13px] text-muted-foreground">{total > 0 ? labels.filtered : labels.empty}</p>
                ) : (
                  <ul className="flex flex-col gap-2">
                    {list.map((card) => {
                      const name = cardLabel(card)
                      const waiting = pending[card.id] !== undefined
                      // Gone once the card got to another stage some other way, e.g. with an undo.
                      const failure = failures[card.id]?.from === card.stage ? failures[card.id] : undefined
                      return (
                        <li key={card.id}>
                          <article
                            aria-label={name}
                            aria-busy={waiting || undefined}
                            tabIndex={-1}
                            data-card={card.id}
                            data-stage={stage.id}
                            draggable={!waiting}
                            onDragStart={(event) => {
                              event.dataTransfer.effectAllowed = "move"
                              event.dataTransfer.setData("text/plain", name)
                              setDragging(card.id)
                            }}
                            onDragEnd={() => {
                              setDragging(null)
                              setOver(null)
                            }}
                            className={cn(
                              "flex flex-col gap-2.5 rounded-lg bg-card p-3 shadow-card outline-none focus-visible:ring-3 focus-visible:ring-ring/30",
                              waiting ? "cursor-progress" : "cursor-grab active:cursor-grabbing",
                              dragging === card.id && "opacity-50"
                            )}
                          >
                            {renderCard(card)}
                            {failure && (
                              <div role="alert" className="flex flex-col items-start gap-2 rounded-md bg-danger-subtle p-2 text-[13px] text-danger-subtle-foreground">
                                <p className="flex items-start gap-1.5">
                                  <OctagonAlertIcon aria-hidden className="mt-0.75 size-3.5 shrink-0" />
                                  {failure.message}
                                </p>
                                <Button type="button" variant="outline" size="xs" onClick={() => void move(card, failure.stage)}>
                                  {labels.retry}
                                </Button>
                              </div>
                            )}
                            <div className="-mr-1 -mb-1 flex items-center gap-1">
                              <span className="mr-auto min-w-0">{renderMeta?.(card)}</span>
                              <DropdownMenu>
                                <DropdownMenuTrigger asChild>
                                  <Button type="button" variant="ghost" size="icon-xs" aria-label={labels.menu(name)} disabled={waiting && !!next} loading={waiting && !next}>
                                    <EllipsisIcon />
                                  </Button>
                                </DropdownMenuTrigger>
                                <DropdownMenuContent align="end">
                                  <DropdownMenuLabel>{labels.moveTo}</DropdownMenuLabel>
                                  {stages.map((target) => (
                                    <DropdownMenuItem key={target.id} disabled={target.id === stage.id} onSelect={() => void move(card, target.id)}>
                                      {target.label}
                                    </DropdownMenuItem>
                                  ))}
                                </DropdownMenuContent>
                              </DropdownMenu>
                              {next && (
                                <Button type="button" variant="ghost" size="xs" loading={waiting} onClick={() => void move(card, next.id)}>
                                  {next.label}
                                  <ArrowRightIcon data-icon="inline-end" data-anim="nudge" />
                                </Button>
                              )}
                            </div>
                          </article>
                        </li>
                      )
                    })}
                  </ul>
                )}
              </div>
            </section>
          )
        })}
      </div>
      <span role="status" className="sr-only">
        {notice}
      </span>
    </div>
  )
}

export { BoardLayout, type BoardLayoutLabels, type BoardLayoutProps, type BoardStage }
