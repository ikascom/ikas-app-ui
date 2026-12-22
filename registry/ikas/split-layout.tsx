"use client"

import * as React from "react"
import { ArrowLeftIcon } from "lucide-react"

import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"

type SplitLayoutProps = Omit<React.ComponentProps<"div">, "children"> & {
  /** The queue, usually a `SplitList`. */
  list: React.ReactNode
  /** The open record, or an empty state when there is none. */
  detail: React.ReactNode
  /** Id of the open record. When it changes the detail starts over: fresh fields, scrolled to its top. */
  recordId?: string
  /** Narrow widths show one side at a time: true for the detail. Wide ones always show both. */
  detailOpen: boolean
  /** The back button of narrow widths was pressed. Set `detailOpen` to false. */
  onBack: () => void
  /** Height on wide widths, in px or as a CSS length. Each side scrolls on its own. Narrow ones are as tall as their content. */
  height?: number | string
  /** Accessible name of the left side. */
  listLabel?: string
  /** Accessible name of the right side. */
  detailLabel?: string
  backLabel?: string
}

/** A queue on the left, the open record on the right. For work done one item after another. */
function SplitLayout({
  list,
  detail,
  recordId,
  detailOpen,
  onBack,
  height = 600,
  listLabel = "Liste",
  detailLabel = "Ayrıntı",
  backLabel = "Listeye dön",
  className,
  style,
  ...props
}: SplitLayoutProps) {
  const root = React.useRef<HTMLDivElement>(null)
  const listPane = React.useRef<HTMLDivElement>(null)
  const detailPane = React.useRef<HTMLDivElement>(null)
  const back = React.useRef<HTMLButtonElement>(null)
  /** The side that last had the focus. Null once it moved on to another part of the page. */
  const side = React.useRef<"list" | "detail" | null>(null)
  const shown = React.useRef({ recordId, detailOpen })

  /** One side at a time? The back button has a display value only then, also while its side is hidden. */
  const single = () => !!back.current && getComputedStyle(back.current).display !== "none"

  React.useEffect(() => {
    const before = shown.current
    const switched = before.detailOpen !== detailOpen
    const replaced = before.recordId !== recordId
    if (!switched && !replaced) return
    shown.current = { recordId, detailOpen }

    if (replaced && detailPane.current) detailPane.current.scrollTop = 0
    const one = single()
    const onDetail = one ? detailOpen : side.current === "detail"
    const row = listPane.current?.querySelector<HTMLElement>('[aria-current="true"]')
    if (one && detailOpen && root.current && root.current.getBoundingClientRect().top < 0) root.current.scrollIntoView({ block: "start" })
    if (one && switched && !detailOpen) row?.scrollIntoView({ block: "nearest" })

    // The pressed button is often hidden or gone with the change. Only then the focus is ours to place.
    const active = document.activeElement
    const lost = !active || active === document.body || active.getClientRects().length === 0
    if (!lost || !((one && switched) || side.current)) return
    if (onDetail) detailPane.current?.focus({ preventScroll: true })
    else (row ?? listPane.current)?.focus()
  }, [recordId, detailOpen])

  /** Up and down walk the queue. With both sides in view the record opens along the way. */
  function onListKeyDown(event: React.KeyboardEvent) {
    const step = event.key === "ArrowDown" ? 1 : event.key === "ArrowUp" ? -1 : 0
    if (!step || event.defaultPrevented) return
    const rows = Array.from(listPane.current?.querySelectorAll<HTMLElement>("[data-slot=split-list-item]:not(:disabled)") ?? [])
    const at = rows.indexOf(event.target as HTMLElement)
    const next = at < 0 ? undefined : rows[at + step]
    if (!next) return
    event.preventDefault()
    next.focus()
    if (!single()) next.click()
  }

  return (
    <div
      ref={root}
      data-slot="split-layout"
      className={cn("@container w-full scroll-mt-4 overflow-hidden rounded-xl bg-card shadow-card", className)}
      style={{ "--split-height": typeof height === "number" ? `${height}px` : height, ...style } as React.CSSProperties}
      {...props}
    >
      <div className="grid grid-cols-1 @2xl:h-(--split-height) @2xl:grid-cols-[17rem_minmax(0,1fr)] @4xl:grid-cols-[21rem_minmax(0,1fr)]">
        <div
          ref={listPane}
          data-slot="split-layout-list"
          role="region"
          aria-label={listLabel}
          tabIndex={-1}
          onKeyDown={onListKeyDown}
          onFocus={() => (side.current = "list")}
          onBlur={(event) => event.relatedTarget && (side.current = null)}
          className={cn("min-h-0 min-w-0 outline-none @2xl:block @2xl:overflow-y-auto @2xl:overscroll-contain @2xl:border-r", detailOpen && "hidden")}
        >
          {list}
        </div>
        <div
          ref={detailPane}
          data-slot="split-layout-detail"
          role="region"
          aria-label={detailLabel}
          tabIndex={-1}
          onFocus={() => (side.current = "detail")}
          onBlur={(event) => event.relatedTarget && (side.current = null)}
          className={cn("min-h-0 min-w-0 flex-col outline-none @2xl:flex @2xl:overflow-y-auto @2xl:overscroll-contain", detailOpen ? "flex" : "hidden")}
        >
          <Button ref={back} type="button" variant="ghost" size="sm" className="m-2 mb-0 self-start @2xl:hidden" onClick={onBack}>
            <ArrowLeftIcon data-icon="inline-start" />
            {backLabel}
          </Button>
          <React.Fragment key={recordId}>{detail}</React.Fragment>
        </div>
      </div>
    </div>
  )
}

/** The rows of the queue, divided by lines. */
function SplitList({ className, ...props }: React.ComponentProps<"ul">) {
  return <ul data-slot="split-list" className={cn("divide-y", className)} {...props} />
}

type SplitListItemProps = React.ComponentProps<"button"> & {
  /** This record is the open one. */
  selected?: boolean
}

/** One row of the queue. `onClick` opens its record; the arrow keys reach it too. */
function SplitListItem({ selected = false, className, ...props }: SplitListItemProps) {
  return (
    <li>
      <button
        type="button"
        data-slot="split-list-item"
        aria-current={selected || undefined}
        className={cn(
          "flex w-full gap-3 px-4 py-3 text-left transition-colors duration-150 outline-none hover:bg-muted/60 focus-visible:shadow-[inset_0_0_0_2px_var(--ring)]",
          // Nothing is open next to the list on narrow widths, so the mark would only puzzle there.
          selected && "@2xl:bg-muted @2xl:hover:bg-muted",
          className
        )}
        {...props}
      />
    </li>
  )
}

export { SplitLayout, SplitList, SplitListItem, type SplitLayoutProps, type SplitListItemProps }
