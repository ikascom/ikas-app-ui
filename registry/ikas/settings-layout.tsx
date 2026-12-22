"use client"

import * as React from "react"

import { usePrefersReducedMotion } from "@/lib/motion"
import { cn } from "@/lib/utils"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"

type SettingsLayoutItem = {
  /** The `id` of its SettingsLayoutSection. */
  id: string
  label: string
  /** Changes in this section that are not saved yet. */
  changes?: number
}

type SettingsLayoutProps = React.ComponentProps<"div"> & {
  /** The menu, in the order of the sections. */
  sections: SettingsLayoutItem[]
  /** The element that scrolls. Leave out when the page itself does. */
  scroller?: React.RefObject<HTMLElement | null>
  /** Height in pixels of what already sticks to the top, e.g. 44 under a PageNav. The menu stays below it. */
  offset?: number
  /** Accessible name of the menu. */
  menuLabel?: string
  /** Reads the count next to a section out. */
  changesLabel?: (count: number) => string
}

const reads = (section: HTMLElement) => section.getBoundingClientRect().top
/** Where a section lands below the top of the scroll area: its own scroll margin, which clears the menu row on narrow widths. */
const landing = (section: HTMLElement) => parseFloat(getComputedStyle(section).scrollMarginTop) || 0
/** Longest a smooth scroll may take, for browsers without `scrollend`. In milliseconds. */
const JUMP = 1000

/** The scroll position of an element, or of the page without one. */
function measure(area: HTMLElement | null | undefined) {
  const node = area ?? document.documentElement
  const height = area ? area.clientHeight : window.innerHeight
  return { top: area ? area.getBoundingClientRect().top + area.clientTop : 0, height, at: area ? area.scrollTop : window.scrollY, max: node.scrollHeight - height }
}

/**
 * Many settings on one page. The menu follows the scroll, jumps on click and counts what is not saved in each
 * section; on narrow widths it is a row that stays at the top. Children are SettingsLayoutSections with the same ids.
 */
function SettingsLayout({
  sections,
  scroller,
  offset = 0,
  menuLabel = "Ayar bölümleri",
  changesLabel = (count) => `${count} kaydedilmemiş değişiklik`,
  className,
  style,
  children,
  ...props
}: SettingsLayoutProps) {
  const reduce = usePrefersReducedMotion()
  const [current, setCurrent] = React.useState(sections[0]?.id)
  const body = React.useRef<HTMLDivElement>(null)
  const menu = React.useRef<HTMLUListElement>(null)
  // A click names its section at once; the scroll it causes must not flicker through the ones in between.
  const jumping = React.useRef(0)

  // Sections may arrive after their data; the menu then needs a first reading again.
  const ids = sections.map((section) => section.id).join("\n")

  React.useEffect(() => {
    const area = scroller?.current
    const target = area ?? window

    function read() {
      const blocks = Array.from(body.current?.querySelectorAll<HTMLElement>("[data-slot=settings-layout-section]") ?? [])
      if (jumping.current || blocks.length === 0) return
      const { top, height, at, max } = measure(area)
      // The line a section has to cross sits just below the landing place. Over the last screen it sinks to the
      // bottom, so short sections at the end, which can never reach the top, still get their turn.
      const span = Math.min(height, max)
      const sink = span > 0 ? Math.min(1, Math.max(0, (at - (max - span)) / span)) : 0
      const start = landing(blocks[0]) + 32
      const line = top + start + sink * (height - start)
      const passed = blocks.filter((block) => reads(block) <= line)
      setCurrent((passed[passed.length - 1] ?? blocks[0]).id)
    }
    const release = () => {
      window.clearTimeout(jumping.current)
      jumping.current = 0
    }

    // Reads once on arrival too: the page may open at #section or at a restored position.
    const first = requestAnimationFrame(read)
    target.addEventListener("scroll", read, { passive: true })
    target.addEventListener("scrollend", release)
    // The person takes over in the middle of a jump.
    target.addEventListener("wheel", release, { passive: true })
    target.addEventListener("touchmove", release, { passive: true })
    window.addEventListener("resize", read)
    return () => {
      cancelAnimationFrame(first)
      release()
      target.removeEventListener("scroll", read)
      target.removeEventListener("scrollend", release)
      target.removeEventListener("wheel", release)
      target.removeEventListener("touchmove", release)
      window.removeEventListener("resize", read)
    }
  }, [scroller, ids])

  // In the narrow row the current section may be out of sight. Moves the row only, never the page.
  React.useEffect(() => {
    const row = menu.current
    const button = row?.querySelector<HTMLElement>("[aria-current]")
    if (!row || !button || row.scrollWidth <= row.clientWidth) return
    const left = button.getBoundingClientRect().left - row.getBoundingClientRect().left + row.scrollLeft
    row.scrollTo({ left: left - (row.clientWidth - button.offsetWidth) / 2, behavior: reduce ? "auto" : "smooth" })
  }, [current, reduce])

  function jump(id: string) {
    const section = body.current?.querySelector<HTMLElement>(`[data-slot=settings-layout-section][id="${CSS.escape(id)}"]`)
    if (!section) return
    const area = scroller?.current
    const { top, at } = measure(area)
    window.clearTimeout(jumping.current)
    jumping.current = window.setTimeout(() => {
      jumping.current = 0
    }, JUMP)
    setCurrent(id)
    // Not scrollIntoView: that would also move every scroll area around this one.
    ;(area ?? window).scrollTo({ top: at + reads(section) - top - landing(section), behavior: reduce ? "auto" : "smooth" })
    section.focus({ preventScroll: true })
  }

  return (
    <div data-slot="settings-layout" className={cn("@container/settings", className)} style={{ "--settings-offset": `${offset}px`, ...style } as React.CSSProperties} {...props}>
      <div className="flex flex-col gap-4 @2xl/settings:flex-row @2xl/settings:items-start @2xl/settings:gap-8">
        <nav
          aria-label={menuLabel}
          className="sticky top-(--settings-offset) z-10 -mx-1 -mt-2 bg-background @2xl/settings:top-[calc(var(--settings-offset)+1.5rem)] @2xl/settings:mx-0 @2xl/settings:mt-0 @2xl/settings:w-48 @2xl/settings:shrink-0 @2xl/settings:bg-transparent"
        >
          <ul ref={menu} className="flex gap-1 overflow-x-auto px-1 py-2 [scrollbar-width:none] @2xl/settings:flex-col @2xl/settings:gap-0.5 @2xl/settings:overflow-visible @2xl/settings:p-0">
            {sections.map((section) => {
              const active = section.id === current
              return (
                <li key={section.id} className="shrink-0">
                  <button
                    type="button"
                    aria-current={active ? "location" : undefined}
                    onClick={() => jump(section.id)}
                    className={cn(
                      "flex h-8 w-full items-center justify-between gap-2 rounded-md px-2.5 text-left text-sm whitespace-nowrap transition-colors duration-150 outline-none focus-visible:ring-3 focus-visible:ring-ring/30 @2xl/settings:h-auto @2xl/settings:min-h-8 @2xl/settings:py-1 @2xl/settings:whitespace-normal",
                      active ? "bg-foreground/[0.07] font-medium" : "text-muted-foreground hover:bg-foreground/[0.04] hover:text-foreground"
                    )}
                  >
                    {section.label}
                    {!!section.changes && (
                      <span className="flex h-4 min-w-4 shrink-0 items-center justify-center rounded-full bg-info px-1 text-[10px] font-semibold text-info-foreground tabular-nums">
                        <span aria-hidden>{section.changes}</span>
                        <span className="sr-only">{changesLabel(section.changes)}</span>
                      </span>
                    )}
                  </button>
                </li>
              )
            })}
          </ul>
        </nav>
        <div ref={body} className="flex w-full min-w-0 flex-1 flex-col gap-6">
          {children}
        </div>
      </div>
    </div>
  )
}

type SettingsLayoutSectionProps = Omit<React.ComponentProps<"section">, "title" | "id"> & {
  /** Same as in the menu. Also works as a link target: /settings#hours. */
  id: string
  title: string
  /** One sentence on what the settings here change. */
  description?: React.ReactNode
  /** danger outlines the section in red. For actions that delete or reset, kept at the end. */
  tone?: "default" | "danger"
}

/** One section of a SettingsLayout: a card with a heading the menu can jump to. */
function SettingsLayoutSection({ id, title, description, tone = "default", className, children, ...props }: SettingsLayoutSectionProps) {
  const titleId = React.useId()

  return (
    <section
      data-slot="settings-layout-section"
      id={id}
      aria-labelledby={titleId}
      tabIndex={-1}
      className={cn(
        "scroll-mt-[calc(var(--settings-offset,0px)+3.75rem)] rounded-xl outline-none focus-visible:ring-3 focus-visible:ring-ring/30 @2xl/settings:scroll-mt-[calc(var(--settings-offset,0px)+1.5rem)]",
        className
      )}
      {...props}
    >
      <Card className={cn(tone === "danger" && "shadow-[0_0_0_1px_var(--danger-border)]!")}>
        <CardHeader>
          <CardTitle id={titleId} role="heading" aria-level={2}>
            {title}
          </CardTitle>
          {description && <CardDescription>{description}</CardDescription>}
        </CardHeader>
        <CardContent>{children}</CardContent>
      </Card>
    </section>
  )
}

export { SettingsLayout, SettingsLayoutSection, type SettingsLayoutItem, type SettingsLayoutProps, type SettingsLayoutSectionProps }
