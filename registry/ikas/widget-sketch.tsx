"use client"

import * as React from "react"
import { CheckIcon, MailIcon, PlusIcon, TruckIcon } from "lucide-react"
import { motion } from "motion/react"

import { EASE_OUT, INSTANT, usePrefersReducedMotion } from "@/lib/motion"
import { cn } from "@/lib/utils"
import { AnimatedCheckIcon } from "@/components/ikas/animated-check"
import { SwapText } from "@/components/ikas/swap-text"

/** Where the widget lives in the store. The page around it is drawn from this. */
type SketchSurface = "header" | "product" | "cart" | "corner" | "bottom" | "popup"

/**
 * One piece of the widget, with its own small motion: a timer ticks, a bar fills, a field is typed in, a
 * choice moves. `offer`, `title`, `text` and `image` stay still. The strips (`header`, `bottom`, `corner`)
 * hold one row; give the stacked kinds (`options`, `items`, `pairs`, `checks`) to the other surfaces.
 */
type SketchPart =
  /** Large real characters that say what it is about: "%10". */
  | { kind: "offer"; label: string }
  | { kind: "title" | "text" | "image" | "timer" }
  /** `icon` stands for the subject, e.g. a truck for free shipping. */
  | { kind: "progress" | "field" | "button"; icon?: React.ReactNode }
  /** Up to 3 choices: `{ label: "2 adet", note: "−%10" }`. */
  | { kind: "options"; options: { label?: string; note?: string }[] }
  /** Cart lines (up to 3) or products bought together (2 or 3). The last one joins while it plays. */
  | { kind: "items" | "pairs"; count?: number }
  /** Up to 3 promises, one icon each. */
  | { kind: "checks"; icons: React.ReactNode[] }

type WidgetSketchProps = Omit<React.ComponentProps<"span">, "children"> & {
  /** Where the widget sits in the store. */
  surface: SketchSurface
  /** What the widget is made of, in reading order. */
  parts: SketchPart[]
  /** Plays the parts once, in order. Off shows the widget at rest. */
  active?: boolean
}

const moves = (part: SketchPart) => !["offer", "title", "text", "image"].includes(part.kind)
/** One part finishes before the next begins, so the eye has a single thing to follow. In milliseconds. */
const FIRST = 160
const GAP = 620

/** How many of the moving parts have started. Reduced motion goes straight to the end. */
function useSequence(active: boolean, count: number) {
  const reduce = usePrefersReducedMotion()
  const [step, setStep] = React.useState(0)

  React.useEffect(() => {
    if (!active || reduce) return
    const timers = Array.from({ length: count }, (_, index) => window.setTimeout(() => setStep(index + 1), FIRST + index * GAP))
    return () => {
      timers.forEach((timer) => window.clearTimeout(timer))
      setStep(0)
    }
  }, [active, reduce, count])

  return active ? (reduce ? count : step) : 0
}

// Thin round lines for words. The page is barely there; the widget is the only ink on the sheet.
const line = "block h-1.5 rounded-full"
const strong = cn(line, "bg-current opacity-75")
const soft = cn(line, "bg-current opacity-20")
const ghost = "bg-foreground/[0.06] dark:bg-foreground/[0.08]"
// On a dark theme depth is light: the page behind sinks, and what lies on it is one step brighter than the sheet.
const dimmed = "absolute inset-0 bg-foreground/[0.05] dark:bg-background/55"
const raised = "bg-popover dark:bg-accent"
const ease = "ease-(--ease-out) motion-reduce:transition-none"
const thinIcon = "flex shrink-0 [&_svg]:size-full [&_svg]:stroke-[1.75]"

/** The empty store page every sketch is drawn on, cut off at the bottom of its tile. */
function SketchSheet({ className, children, ...props }: React.ComponentProps<"span">) {
  return (
    <span aria-hidden className={cn("relative isolate block size-full overflow-hidden text-foreground select-none", className)} {...props}>
      <span className="absolute inset-x-7 top-7 -bottom-px block overflow-hidden rounded-t-xl bg-popover dark:bg-muted shadow-[0_0_0_1px_var(--border),0_12px_32px_-20px_var(--shade-3)]">{children}</span>
    </span>
  )
}

/**
 * A storefront widget as a thin skeleton, drawn from a description instead of a picture: each widget in a list
 * gets a drawing and a motion that fit it. Fills its parent, which needs a height (about 224px). Decorative:
 * hidden from screen readers, so write the widget's name next to it.
 */
function WidgetSketch({ surface, parts, active = false, ...props }: WidgetSketchProps) {
  const step = useSequence(active, parts.filter(moves).length)
  const row = surface === "header" || surface === "bottom" || surface === "corner"
  const body = parts.map((part, index) => (
    <Part key={index} part={part} row={row} inverted={surface === "header"} on={moves(part) && step > parts.slice(0, index).filter(moves).length} playing={active} />
  ))
  // Widgets that arrive on their own arrive again when the tile is used.
  const arrive = active && "animate-in duration-220 ease-(--ease-out) fade-in-0 motion-reduce:animate-none"

  return (
    <SketchSheet data-slot="widget-sketch" data-surface={surface} {...props}>
      {surface === "header" && (
        <>
          <span className="flex h-9 items-center justify-center gap-3 bg-primary px-4 text-primary-foreground">{body}</span>
          <Store />
        </>
      )}
      {surface === "bottom" && (
        <>
          <span className={cn("block transition-[translate] duration-500", ease, active && "-translate-y-8")}>
            <Store />
          </span>
          <span className={cn("absolute inset-x-0 bottom-0 flex items-center gap-3 border-t px-4 py-3", raised, arrive, active && "slide-in-from-bottom-full")}>{body}</span>
        </>
      )}
      {surface === "corner" && (
        <>
          <Store />
          <span className={cn("absolute bottom-4 left-4 flex w-44 max-w-[calc(100%-2rem)] items-center gap-3 rounded-lg p-2.5 shadow-overlay", raised, arrive, active && "slide-in-from-bottom-3")}>{body}</span>
        </>
      )}
      {surface === "popup" && (
        <>
          <Store />
          <span className={cn(dimmed, "flex items-center justify-center")}>
            <span className={cn("flex w-42 flex-col gap-3 rounded-xl p-4 shadow-overlay", raised, arrive, active && "zoom-in-96")}>{body}</span>
          </span>
        </>
      )}
      {surface === "cart" && (
        <>
          <Store />
          <span className={dimmed} />
          <span className={cn("absolute inset-y-0 right-0 flex w-[62%] flex-col gap-4 p-4 shadow-[-1px_0_0_var(--border)]", raised)}>{body}</span>
        </>
      )}
      {surface === "product" && (
        <span className="grid size-full grid-cols-[38%_minmax(0,1fr)] gap-5 p-5 pb-6">
          <span className={cn(ghost, "rounded-lg")} />
          <span className="flex flex-col justify-center gap-3.5">
            <span className={cn(line, "w-3/5 bg-foreground/10")} />
            {body}
          </span>
        </span>
      )}
    </SketchSheet>
  )
}

function Store() {
  return (
    <span className="flex flex-col gap-4 px-5 py-4">
      <span className="flex items-center justify-between">
        <span className={cn(line, "w-9 bg-foreground/15")} />
        <span className={cn(line, "w-4 bg-foreground/10")} />
      </span>
      <span className="grid grid-cols-3 gap-3">
        {[0, 1, 2].map((index) => (
          <span key={index} className={cn(ghost, "h-32 rounded-md")} />
        ))}
      </span>
    </span>
  )
}

const TIMER_START = 18

/** Real digits, because a countdown is only a countdown when it counts. */
function Timer({ running }: { running: boolean }) {
  const reduce = usePrefersReducedMotion()
  const [left, setLeft] = React.useState(TIMER_START)

  React.useEffect(() => {
    if (!running || reduce) return
    const timer = window.setInterval(() => setLeft((value) => Math.max(0, value - 1)), 1000)
    return () => {
      window.clearInterval(timer)
      setLeft(TIMER_START)
    }
  }, [running, reduce])

  return (
    <span className="flex items-center text-xs font-medium tabular-nums">
      02:14:
      {[...String(left).padStart(2, "0")].map((digit, index) => (
        <SwapText key={index}>{digit}</SwapText>
      ))}
    </span>
  )
}

type PartProps = {
  part: SketchPart
  /** Laid out in one row with the others. */
  row: boolean
  /** Drawn on the primary color, where the widget's own fills would disappear. */
  inverted: boolean
  /** Its turn has come. */
  on: boolean
  /** The tile is in use at all. */
  playing: boolean
}

function Part({ part, row, inverted, on, playing }: PartProps) {
  const reduce = usePrefersReducedMotion()

  switch (part.kind) {
    case "offer":
      return <span className={cn("leading-none font-semibold", row ? "text-sm" : "text-2xl tracking-[-0.03em]")}>{part.label}</span>
    case "title":
      return <span className={cn(strong, row ? "w-16" : "w-3/4")} />
    case "text":
      return (
        <span className={cn("flex flex-col gap-2", row && !inverted && "flex-1")}>
          <span className={cn(row ? strong : soft, row ? "w-16" : "w-full")} />
          <span className={cn(soft, row ? "w-10" : "w-3/5")} />
        </span>
      )
    case "image":
      return <span className={cn("shrink-0 rounded-md bg-current/8", inverted ? "size-5" : "size-8")} />
    case "timer":
      return <Timer running={on} />
    case "progress":
      return (
        <span className={cn("flex", row ? "min-w-0 flex-1 items-center gap-2" : "flex-col gap-2.5")}>
          <span className="flex items-center gap-2">
            {on ? (
              <AnimatedCheckIcon className={cn("size-3.5", !inverted && "text-success")} />
            ) : (
              <span className={cn(thinIcon, "size-3.5 opacity-70")}>{part.icon ?? <TruckIcon />}</span>
            )}
            {!row && <span className={cn(soft, "w-16")} />}
          </span>
          <span className={cn("block h-1 overflow-hidden rounded-full bg-current/10", row && "flex-1")}>
            <span className={cn("block h-full origin-left rounded-full transition-[scale,background-color] duration-500", ease, on ? "scale-x-100" : "scale-x-55", on && !inverted ? "bg-success" : "bg-current")} />
          </span>
        </span>
      )
    case "field":
      return (
        <span className={cn("flex items-center gap-2 rounded-md border px-2", row ? "h-6 flex-1" : "h-7", inverted && "max-w-28 border-current/30")}>
          <span className={cn(thinIcon, "size-3 opacity-50")}>{part.icon ?? <MailIcon />}</span>
          <span className="flex items-center gap-0.5">
            {/* Typed letter by letter, then gone at once. */}
            <span className={cn(on ? "w-14 transition-[width] duration-480 ease-[steps(8)] motion-reduce:transition-none" : "w-9", on ? strong : soft)} />
            {playing && <span className="h-3 w-px bg-current" />}
          </span>
        </span>
      )
    case "button":
      return (
        // Pressed once on its turn, like a finger would.
        <motion.span
          initial={false}
          animate={{ scale: on && !reduce ? [1, 0.96, 1] : 1 }}
          transition={on && !reduce ? { duration: 0.16, times: [0, 0.4, 1], ease: EASE_OUT } : INSTANT}
          className={cn(
            "flex items-center justify-center gap-1.5 rounded-md",
            inverted ? "h-5 w-14 shrink-0 bg-primary-foreground text-primary" : "h-7 bg-primary text-primary-foreground",
            row && !inverted && "ml-auto w-16 shrink-0"
          )}
        >
          {on ? (
            <AnimatedCheckIcon className="size-3.5" />
          ) : (
            <>
              {part.icon && <span className={cn(thinIcon, "size-3")}>{part.icon}</span>}
              <span className={cn(line, "h-1 w-6 bg-current opacity-80")} />
            </>
          )}
        </motion.span>
      )
    case "options": {
      const options = part.options.slice(0, 3)
      return (
        <span className="relative flex flex-col gap-1.5">
          {/* One frame that moves, instead of several that blink. */}
          <span className={cn("absolute inset-x-0 top-0 z-10 h-7 rounded-md shadow-[inset_0_0_0_1.5px_var(--foreground)] transition-[translate] duration-250", ease, on && options.length > 1 && "translate-y-[2.125rem]")} />
          {options.map((option, index) => (
            <span key={index} className="flex h-7 items-center justify-between gap-2 rounded-md px-2.5 text-[11px] font-medium whitespace-nowrap shadow-[inset_0_0_0_1px_var(--border)]">
              {option.label ?? <span className={cn(soft, "w-8")} />}
              {option.note && <span className="text-success-subtle-foreground">{option.note}</span>}
            </span>
          ))}
        </span>
      )
    }
    case "items": {
      const count = Math.min(part.count ?? 2, 3)
      return (
        <span className="flex flex-col gap-3">
          {Array.from({ length: count }, (_, index) => (
            <span key={index} className={cn("flex items-center gap-2.5 transition-[opacity,translate] duration-220", ease, count > 1 && index === count - 1 && !on && "translate-y-1.5 opacity-0")}>
              <span className="size-8 shrink-0 rounded-md bg-foreground/8" />
              <span className="flex flex-1 flex-col gap-2">
                <span className={cn(strong, "w-3/5")} />
                <span className={cn(soft, "w-1/3")} />
              </span>
            </span>
          ))}
        </span>
      )
    }
    case "pairs": {
      const count = Math.max(2, Math.min(part.count ?? 3, 3))
      return (
        <span className="flex items-center gap-1.5">
          {Array.from({ length: count }, (_, index) => {
            const picked = index < count - 1 || on
            return (
              <React.Fragment key={index}>
                {index > 0 && <PlusIcon className="size-3 shrink-0 opacity-40" strokeWidth={1.75} />}
                <span className={cn("relative aspect-square max-w-12 flex-1 rounded-md transition-[background-color,box-shadow] duration-220", ease, picked ? "bg-foreground/8" : "shadow-[inset_0_0_0_1px_var(--border-strong)]")}>
                  {picked && (
                    <span className="absolute top-1/2 left-1/2 flex size-4 -translate-1/2 items-center justify-center rounded-full bg-primary text-primary-foreground">
                      <AnimatedCheckIcon className="size-2.5" strokeWidth={3} />
                    </span>
                  )}
                </span>
              </React.Fragment>
            )
          })}
        </span>
      )
    }
    case "checks":
      return (
        <span className="flex flex-col gap-3.5">
          {part.icons.slice(0, 3).map((icon, index) => (
            // Remounts when its turn comes, so the lines come in again, one after another.
            <span
              key={`${index}-${on}`}
              className={cn("flex items-center gap-2.5", on && "animate-in duration-220 ease-(--ease-out) fade-in-0 fill-mode-both slide-in-from-left-1 motion-reduce:animate-none")}
              style={{ animationDelay: on ? `${index * 140}ms` : undefined }}
            >
              <span className={cn(thinIcon, "size-4 opacity-75")}>{icon ?? <CheckIcon />}</span>
              <span className={cn(line, "bg-current opacity-35")} style={{ width: `${[56, 44, 50][index]}%` }} />
            </span>
          ))}
        </span>
      )
  }
}

type BlankSketchProps = Omit<React.ComponentProps<"span">, "children"> & {
  /** Brings the open place and what could follow it forward. */
  active?: boolean
}

/** Starting from nothing, on the same sheet as the widget sketches: an open place waiting for its first part. */
function BlankSketch({ active = false, ...props }: BlankSketchProps) {
  return (
    <SketchSheet data-slot="blank-sketch" {...props}>
      <span className="absolute inset-0 flex flex-col gap-3 p-5">
        <span className={cn("flex h-24 items-center justify-center rounded-lg border border-dashed transition-[border-color,background-color] duration-200", ease, active ? "border-foreground/60 bg-foreground/[0.03]" : "border-border-strong")}>
          <span className={cn("flex size-9 items-center justify-center rounded-full transition-[background-color,color] duration-200", ease, active ? "bg-primary text-primary-foreground" : "bg-foreground/[0.06] text-icon")}>
            <PlusIcon className="size-4" strokeWidth={1.75} />
          </span>
        </span>
        {/* What could follow: hinted at rest, one shade clearer when in use. */}
        {["w-1/2", "w-1/3"].map((width, index) => (
          <span
            key={width}
            className={cn("h-7 rounded-lg border border-dashed transition-[opacity,translate] duration-240", ease, width, active ? "opacity-100" : "translate-y-1 opacity-45")}
            style={{ transitionDelay: active ? `${60 + index * 60}ms` : undefined }}
          />
        ))}
      </span>
    </SketchSheet>
  )
}

export { BlankSketch, WidgetSketch, type BlankSketchProps, type SketchPart, type SketchSurface, type WidgetSketchProps }
