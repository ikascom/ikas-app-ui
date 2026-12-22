"use client"

import * as React from "react"

import { cn } from "@/lib/utils"
import { SegmentedControl } from "@/components/ikas/segmented-control"

type EditorLayoutProps = React.ComponentProps<"div"> & {
  /** What the settings do to the store. Stays in view while they scroll; keep it shorter than the screen. */
  preview: React.ReactNode
  /** Height in pixels of what already sticks to the top, e.g. 44 under a PageNav. The preview stays below it. */
  offset?: number
  /** Accessible name of the switch shown on narrow widths. */
  switchLabel?: string
  /** Names the settings, in the switch and for screen readers. */
  settingsLabel?: string
  /** Names the preview, in the switch and for screen readers. */
  previewLabel?: string
}

/** The box that scrolls around `node`, or null when the page does. */
function scrollParent(node: HTMLElement) {
  for (let box = node.parentElement; box && box !== document.body; box = box.parentElement) {
    if (/auto|scroll/.test(getComputedStyle(box).overflowY) && box.scrollHeight > box.clientHeight) return box
  }
  return null
}

type View = "settings" | "preview"

/**
 * Settings on the left, a live preview on the right. Where both do not fit, a switch shows one at a time.
 * Children are the settings cards; both sides stay mounted, so nothing typed is lost.
 */
function EditorLayout({ preview, offset = 0, switchLabel = "Görünüm", settingsLabel = "Ayarlar", previewLabel = "Önizleme", className, style, children, ...props }: EditorLayoutProps) {
  const [view, setView] = React.useState<View>("settings")
  const root = React.useRef<HTMLDivElement>(null)
  const leftAt = React.useRef<{ box: HTMLElement | null; top: number } | null>(null)

  function show(next: View) {
    // Found while the settings still give the box something to scroll.
    if (next === "preview" && root.current) leftAt.current = { box: scrollParent(root.current), top: root.current.getBoundingClientRect().top }
    setView(next)
  }

  // The preview opens at its start, and going back returns to the setting that was being changed.
  React.useLayoutEffect(() => {
    const left = leftAt.current
    if (!left || !root.current) return
    const { box, top } = left
    const start = (box ? box.getBoundingClientRect().top : 0) + offset
    if (top >= start) return
    ;(box ?? window).scrollBy({ top: root.current.getBoundingClientRect().top - (view === "settings" ? top : start), behavior: "instant" })
    if (view === "settings") leftAt.current = null
  }, [view, offset])

  return (
    <div ref={root} data-slot="editor-layout" className={cn("@container/editor", className)} style={{ "--editor-offset": `${offset}px`, ...style } as React.CSSProperties} {...props}>
      <div className="flex flex-col gap-2 @min-[44rem]/editor:grid @min-[44rem]/editor:grid-cols-[minmax(0,5fr)_minmax(0,6fr)] @min-[44rem]/editor:items-start @min-[44rem]/editor:gap-5">
        {/* Sticks as well: a setting is changed far down, and its result is one press away. */}
        <div className="sticky top-(--editor-offset) z-10 -mx-1 -mt-2 bg-background px-1 py-2 @min-[44rem]/editor:hidden">
          <SegmentedControl
            aria-label={switchLabel}
            value={view}
            onValueChange={show}
            options={[
              { value: "settings", label: settingsLabel },
              { value: "preview", label: previewLabel },
            ]}
          />
        </div>
        <section aria-label={settingsLabel} className={cn("min-w-0 flex-col gap-5 @min-[44rem]/editor:flex", view === "settings" ? "flex" : "hidden")}>
          {children}
        </section>
        <section
          aria-label={previewLabel}
          className={cn("min-w-0 @min-[44rem]/editor:sticky @min-[44rem]/editor:top-[calc(var(--editor-offset)+1.5rem)] @min-[44rem]/editor:block", view !== "preview" && "hidden")}
        >
          {preview}
        </section>
      </div>
    </div>
  )
}

export { EditorLayout, type EditorLayoutProps }
