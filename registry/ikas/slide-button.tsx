"use client"

import * as React from "react"
import { ChevronsRightIcon, CircleAlertIcon } from "lucide-react"

import { usePrefersReducedMotion } from "@/lib/motion"
import { cn } from "@/lib/utils"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import { Spinner } from "@/components/ui/spinner"
import { AnimatedCheckIcon } from "@/components/ikas/animated-check"

/** The same palette and names as Button. */
const colors = {
  neutral: "[--c:var(--neutral)] [--c-fg:var(--neutral-foreground)] [--c-subtle:var(--neutral-subtle)] [--c-text:var(--foreground)]",
  blue: "[--c:var(--blue)] [--c-fg:var(--blue-foreground)] [--c-subtle:var(--blue-subtle)] [--c-text:var(--blue-subtle-foreground)]",
  violet: "[--c:var(--violet)] [--c-fg:var(--violet-foreground)] [--c-subtle:var(--violet-subtle)] [--c-text:var(--violet-subtle-foreground)]",
  green: "[--c:var(--green)] [--c-fg:var(--green-foreground)] [--c-subtle:var(--green-subtle)] [--c-text:var(--green-subtle-foreground)]",
  lime: "[--c:var(--lime)] [--c-fg:var(--lime-foreground)] [--c-subtle:var(--lime-subtle)] [--c-text:var(--lime-subtle-foreground)]",
  amber: "[--c:var(--amber)] [--c-fg:var(--amber-foreground)] [--c-subtle:var(--amber-subtle)] [--c-text:var(--amber-subtle-foreground)]",
  red: "[--c:var(--red)] [--c-fg:var(--red-foreground)] [--c-subtle:var(--red-subtle)] [--c-text:var(--red-subtle-foreground)]",
} as const

/** The knob, its 4px of air on both sides included. */
const KNOB = 44
/** Back to the start after letting go early, and the last bit to the end. */
const SETTLE = "240ms var(--ease-drawer)"
/** Close enough to the end to count, so nobody has to fight for the last pixels. */
const END = 0.97
/** Less travel than this was a tap. */
const TAP_PX = 6
const DONE_MS = 1400

type SlideButtonLabels = {
  /** On the track once the knob is at the end: letting go runs the action. */
  release: string
  /** Read by screen readers after letting go early. */
  cancelled: string
  /** Read by screen readers with the button: how to slide, and what happens if they cannot. */
  hint: string
  /** The safe button of the fallback dialog. */
  cancel: string
  /** Shown when `onConfirm` rejects without a message. */
  error: string
}

const defaultLabels: SlideButtonLabels = {
  release: "Bırakın",
  cancelled: "Vazgeçildi",
  hint: "Onaylamak için sonuna kadar kaydırıp bırakın. Kaydıramıyorsanız etkinleştirin, onay penceresi açılır.",
  cancel: "Vazgeç",
  error: "İşlem tamamlanamadı.",
}

type SlideButtonProps = Omit<React.ComponentProps<"div">, "children" | "color"> & {
  /** The action: "Kampanyayı bitir". The accessible name, and the button of the fallback dialog. */
  label: string
  /** On the track, with the verb and the gesture: "Bitirmek için kaydırın". */
  slideLabel?: string
  /** On the knob. An arrow by default. */
  icon?: React.ReactNode
  /** Shown while the action runs: "Bitiriliyor". */
  pendingLabel: string
  /** Shown once it is done: "Kampanya bitti". */
  doneLabel: string
  /** What happens or what is lost. Shown in the fallback dialog for people who cannot slide. */
  consequence: string
  /** Runs the action after a full slide. Reject with an Error to show its message under the button. */
  onConfirm: () => Promise<unknown>
  /** red for losses, neutral for a deliberate step such as sending. Use another color only where it is the app's accent. */
  color?: keyof typeof colors
  /** solid fills up in the full color behind a white knob; soft keeps a light tint and puts the color on the knob. */
  variant?: "solid" | "soft"
  /** pill rounds the track and the knob fully. */
  shape?: "rounded" | "pill"
  /** Comes back after the result has been read. Leave off when there is nothing left to repeat. */
  repeatable?: boolean
  disabled?: boolean
  /** Replaces the built-in texts. */
  labels?: Partial<SlideButtonLabels>
}

type Slide = { pointerId: number; startX: number; travel: number; moved: number; progress: number }

/**
 * Confirms when the knob is slid to the end and let go there; before that, letting go backs out. The same
 * weight as HoldButton, but the gesture explains itself on a phone. Fills the width it is given.
 */
function SlideButton({
  label,
  slideLabel = "Onaylamak için kaydırın",
  icon,
  pendingLabel,
  doneLabel,
  consequence,
  onConfirm,
  color = "red",
  variant = "solid",
  shape = "rounded",
  repeatable = false,
  disabled = false,
  labels,
  className,
  ...props
}: SlideButtonProps) {
  const text = { ...defaultLabels, ...labels }
  const id = React.useId()
  const reduce = usePrefersReducedMotion()
  const [phase, setPhase] = React.useState<"idle" | "sliding" | "ready" | "pending" | "done">("idle")
  const [asking, setAsking] = React.useState(false)
  const [notice, setNotice] = React.useState("")
  const [error, setError] = React.useState("")
  const button = React.useRef<HTMLButtonElement>(null)
  /** As wide as the knob can travel, so its own translate in percent is the progress. */
  const rail = React.useRef<HTMLSpanElement>(null)
  const fill = React.useRef<HTMLSpanElement>(null)
  const slide = React.useRef<Slide | null>(null)
  const alive = React.useRef(true)
  const running = React.useRef(false)
  const busy = phase === "pending" || phase === "done"
  const radius = shape === "pill" ? "9999px" : "var(--radius-xl)"

  /** Knob and fill are written together, straight to the elements: under the finger nothing may lag. */
  const paint = React.useCallback(
    (progress: number, settle: boolean) => {
      if (!rail.current || !fill.current) return
      const eased = settle && !reduce
      rail.current.style.transition = eased ? `transform ${SETTLE}` : "none"
      rail.current.style.transform = `translateX(${progress * 100}%)`
      fill.current.style.transition = eased ? `clip-path ${SETTLE}, opacity 100ms ease-out ${progress === 0 ? 140 : 0}ms` : "none"
      fill.current.style.clipPath = `inset(0 calc((100% - ${KNOB}px) * ${1 - progress}) 0 0 round ${radius})`
      fill.current.style.opacity = progress === 0 ? "0" : "1"
    },
    [reduce, radius]
  )

  async function commit() {
    // The dialog can still be clicked while it closes.
    if (running.current || disabled) return
    running.current = true
    paint(1, true)
    setPhase("pending")
    setError("")
    setNotice(pendingLabel)
    try {
      await onConfirm()
      if (!alive.current) return
      setPhase("done")
      setNotice(doneLabel)
    } catch (reason) {
      if (!alive.current) return
      paint(0, true)
      setPhase("idle")
      setNotice("")
      setError((reason instanceof Error && reason.message) || text.error)
    } finally {
      running.current = false
    }
  }

  const cancel = React.useCallback(
    (announce: string) => {
      if (!slide.current) return
      slide.current = null
      paint(0, true)
      setPhase("idle")
      setNotice(announce)
    },
    [paint]
  )

  function end() {
    const current = slide.current
    if (!current) return
    if (current.progress >= END) {
      slide.current = null
      void commit()
      return
    }
    const tapped = current.moved < TAP_PX
    cancel(tapped ? "" : text.cancelled)
    // A tap gets an answer too: the knob shows which way it goes.
    if (tapped && !reduce)
      rail.current?.animate([{ transform: "translateX(0)" }, { transform: "translateX(12px)", easing: "cubic-bezier(0.23, 1, 0.32, 1)" }, { transform: "translateX(0)" }], {
        duration: 420,
        easing: "cubic-bezier(0.23, 1, 0.32, 1)",
      })
  }

  React.useEffect(() => {
    alive.current = true
    return () => {
      alive.current = false
    }
  }, [])

  // Switched off in the middle of a slide: the knob goes back and nothing runs.
  const stop = React.useEffectEvent(() => cancel(""))
  React.useEffect(() => {
    if (disabled) stop()
  }, [disabled])

  const sliding = phase === "sliding" || phase === "ready"
  const cancelledText = text.cancelled
  React.useEffect(() => {
    if (!sliding) return
    const events = new AbortController()
    const { signal } = events
    const stop = () => cancel(cancelledText)
    window.addEventListener("blur", stop, { signal })
    document.addEventListener("visibilitychange", () => document.hidden && stop(), { signal })
    // Escape belongs to the slide first; the next one closes a dialog around it.
    window.addEventListener(
      "keydown",
      (event) => {
        if (event.key !== "Escape") return
        event.preventDefault()
        event.stopPropagation()
        stop()
      },
      { capture: true, signal }
    )
    return () => events.abort()
  }, [sliding, cancel, cancelledText])

  React.useEffect(() => {
    if (phase !== "done" || !repeatable) return
    const timer = window.setTimeout(() => {
      paint(0, true)
      setPhase("idle")
      setNotice("")
    }, DONE_MS)
    return () => window.clearTimeout(timer)
  }, [phase, repeatable, paint])

  const words = { idle: slideLabel, sliding: slideLabel, ready: text.release, pending: pendingLabel, done: doneLabel }
  const shown = phase === "sliding" ? "idle" : phase
  // Two copies: one on the track, one on the fill, so the text changes color exactly along the edge.
  const stack = (
    <span aria-hidden className="absolute inset-0 grid items-center px-12 text-center *:[grid-area:1/1]">
      {(["idle", "ready", "pending", "done"] as const).map((key) => (
        <span key={key} className={cn("truncate transition-[opacity,translate,filter] duration-160 ease-(--ease-out) motion-reduce:translate-y-0 motion-reduce:blur-none", key !== shown && "translate-y-1 opacity-0 blur-[2px]")}>
          {words[key]}
        </span>
      ))}
    </span>
  )

  return (
    <div data-slot="slide-button" data-phase={phase} className={cn("flex w-full max-w-sm flex-col gap-1.5", className)} {...props}>
      <div
        className={cn(
          "relative isolate h-11 text-sm font-medium text-(--c-text) select-none forced-colors:border",
          colors[color],
          shape === "pill" ? "rounded-full" : "rounded-xl",
          variant === "soft" ? "bg-(--c-subtle)" : "bg-foreground/[0.05] shadow-[inset_0_1px_2px_0_var(--shade-1)]",
          disabled && "opacity-50"
        )}
      >
        {stack}
        <span
          ref={fill}
          aria-hidden
          className={cn(
            "absolute inset-0 rounded-[inherit] forced-colors:bg-[Highlight] forced-colors:text-[HighlightText]",
            variant === "soft" ? "bg-[color-mix(in_oklab,var(--c-subtle),var(--c)_16%)] text-(--c-text)" : "bg-(--c) text-(--c-fg)"
          )}
          style={{ clipPath: `inset(0 calc(100% - ${KNOB}px) 0 0 round ${radius})`, opacity: 0 }}
        >
          {stack}
        </span>
        <span ref={rail} className="pointer-events-none absolute inset-y-1 right-10 left-1">
          <button
            ref={button}
            type="button"
            disabled={disabled}
            aria-label={label}
            aria-describedby={error ? `${id}-error ${id}-hint` : `${id}-hint`}
            aria-disabled={busy || undefined}
            onPointerDown={(event) => {
              if (busy || slide.current || event.button !== 0 || event.ctrlKey || event.metaKey || event.altKey) return
              event.currentTarget.setPointerCapture(event.pointerId)
              slide.current = { pointerId: event.pointerId, startX: event.clientX, travel: rail.current?.offsetWidth ?? 1, moved: 0, progress: 0 }
              setNotice("")
            }}
            onPointerMove={(event) => {
              const current = slide.current
              if (!current || current.pointerId !== event.pointerId) return
              const distance = event.clientX - current.startX
              current.moved = Math.max(current.moved, Math.abs(distance))
              if (current.moved < TAP_PX) return
              current.progress = Math.min(1, Math.max(0, distance / current.travel))
              paint(current.progress, false)
              setPhase(current.progress >= END ? "ready" : "sliding")
            }}
            onPointerUp={end}
            // The browser took the finger over for scrolling, or the capture was lost.
            onPointerCancel={() => cancel(text.cancelled)}
            onLostPointerCapture={() => cancel(text.cancelled)}
            onContextMenu={(event) => slide.current && event.preventDefault()}
            onKeyDown={(event) => event.repeat && event.preventDefault()}
            // Keyboard and assistive technology: nothing to slide with, so ask instead.
            onClick={(event) => event.detail === 0 && !busy && setAsking(true)}
            className={cn(
              "pointer-events-auto relative flex size-9 touch-pan-y items-center justify-center transition-[scale,color] duration-140 ease-(--ease-out) outline-none [-webkit-tap-highlight-color:transparent] [-webkit-touch-callout:none] after:absolute after:-inset-1 focus-visible:ring-3 focus-visible:ring-ring/40 disabled:pointer-events-none motion-reduce:transition-none forced-colors:border [&_svg]:size-4",
              shape === "pill" ? "rounded-full" : "rounded-lg",
              variant === "soft" ? "bg-(--c) text-(--c-fg) shadow-solid" : "bg-card shadow-raised",
              busy ? "cursor-default" : sliding ? "scale-[0.96] cursor-grabbing" : "cursor-grab active:scale-[0.96] motion-reduce:active:scale-100"
            )}
          >
            <span aria-hidden className="contents">
              {phase === "pending" ? <Spinner /> : phase === "done" ? <AnimatedCheckIcon /> : (icon ?? <ChevronsRightIcon />)}
            </span>
          </button>
        </span>
      </div>
      {error && (
        <p id={`${id}-error`} role="alert" className="flex items-start gap-1.5 text-[13px] text-danger-subtle-foreground">
          <CircleAlertIcon aria-hidden className="mt-0.5 size-3.5 shrink-0" />
          <span className="min-w-0 [overflow-wrap:anywhere]">{error}</span>
        </p>
      )}
      <span id={`${id}-hint`} className="sr-only">
        {text.hint}
      </span>
      <span role="status" className="sr-only">
        {notice}
      </span>
      <AlertDialog open={asking} onOpenChange={setAsking}>
        <AlertDialogContent
          onCloseAutoFocus={(event) => {
            event.preventDefault()
            button.current?.focus()
          }}
        >
          <AlertDialogHeader>
            <AlertDialogTitle>{label}</AlertDialogTitle>
            <AlertDialogDescription>{consequence}</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{text.cancel}</AlertDialogCancel>
            <AlertDialogAction disabled={disabled || busy} color={color} onClick={() => void commit()}>
              {label}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}

export { SlideButton, type SlideButtonLabels, type SlideButtonProps }
