"use client"

import * as React from "react"
import { AnimatePresence, motion } from "motion/react"

import { cn } from "@/lib/utils"
import { EASE_OUT, FADE_IN, FADE_OUT, usePrefersReducedMotion } from "@/lib/motion"
import { Button } from "@/components/ui/button"
import { Spinner } from "@/components/ui/spinner"
import { AnimatedCheckIcon } from "@/components/ikas/animated-check"

type ConfirmPhase = "idle" | "asking" | "pending" | "done" | "error"

type ConfirmMorphProps = Omit<React.ComponentProps<"div">, "color" | "children"> & {
  /** The action, as its button says it: "Kampanyayı sil". */
  label: string
  /** Icon before the label. */
  icon?: React.ReactNode
  /** Short question on the opened strip. Say what is lost: "214 kupon da silinsin mi?". */
  question: string
  /** The yes button. Repeat the verb: "Evet, sil". */
  confirmLabel: string
  /** Shown while the action runs: "Siliniyor". */
  pendingLabel: string
  /** Shown once it is done: "Silindi". */
  doneLabel: string
  /** The no button. */
  cancelLabel?: string
  /** The yes button after a failure. */
  retryLabel?: string
  /** Shown when `onConfirm` rejects without a message. */
  errorLabel?: string
  /** red for losses, neutral for a deliberate step such as publishing with a warning. */
  color?: "red" | "neutral"
  /** Skips the question and runs right away, for an action that only sometimes needs a second look. */
  direct?: boolean
  disabled?: boolean
  /** Runs the action. Reject with an Error to show its message and offer a retry. */
  onConfirm: () => Promise<unknown>
  /** Called after the result has been readable for a moment: close the dialog here. Without it the button comes back. */
  onDone?: () => void
  /** The other footer buttons, e.g. Vazgeç. Covered while the question is open. */
  children?: React.ReactNode
}

/** Long enough to read two words before the dialog closes. */
const DONE_MS = 1100
/** A faster answer never shows a spinner. */
const SPINNER_DELAY = 300
const DIALOG = "[role=dialog],[role=alertdialog]"

/** A held Enter must not run through question and answer. */
const ignoreRepeat = (event: React.KeyboardEvent) => {
  if (event.repeat && (event.key === "Enter" || event.key === " ")) event.preventDefault()
}

/**
 * A dialog footer whose action grows into its own confirmation: the question, "no" and "yes" open out
 * of the button, over the footer, without a second dialog. The same surface then reports the result.
 */
function ConfirmMorph({
  label,
  icon,
  question,
  confirmLabel,
  pendingLabel,
  doneLabel,
  cancelLabel = "Hayır",
  retryLabel = "Tekrar dene",
  errorLabel = "İşlem tamamlanamadı.",
  color = "red",
  direct = false,
  disabled = false,
  onConfirm,
  onDone,
  children,
  className,
  style,
  ...props
}: ConfirmMorphProps) {
  const reduce = usePrefersReducedMotion()
  const [phase, setPhaseOnly] = React.useState<ConfirmPhase>("idle")
  /** What the strip shows. Follows `phase`, but keeps the last words while it closes. */
  const [view, setView] = React.useState<Exclude<ConfirmPhase, "idle">>("asking")
  const [error, setError] = React.useState("")
  const [slow, setSlow] = React.useState(false)
  /** Where the button sits in the footer; the strip grows out of there. Null until measured. */
  const [origin, setOrigin] = React.useState<number | null>(null)
  /** Counts the openings, so a new question never starts out as the last result. */
  const [round, setRound] = React.useState(0)
  /** Height of the tallest words so far: the footer makes room for them and keeps it until the strip closes. */
  const [height, setHeight] = React.useState(0)
  const root = React.useRef<HTMLDivElement>(null)
  const trigger = React.useRef<HTMLButtonElement>(null)
  const cancel = React.useRef<HTMLButtonElement>(null)
  const surface = React.useRef<HTMLDivElement>(null)
  const content = React.useRef<HTMLDivElement>(null)
  const alive = React.useRef(true)
  const open = phase !== "idle"

  function setPhase(next: ConfirmPhase) {
    setPhaseOnly(next)
    if (next !== "idle") setView(next)
  }

  React.useEffect(() => {
    alive.current = true
    return () => {
      alive.current = false
    }
  }, [])

  // Known before the first press: the strip must already lie on the button when it starts to grow.
  React.useLayoutEffect(() => {
    if (open || !root.current || !trigger.current) return
    const [area, button] = [root.current, trigger.current]
    const measure = () => setOrigin(button.offsetLeft)
    measure()
    const observer = new ResizeObserver(measure)
    observer.observe(area)
    observer.observe(button)
    return () => observer.disconnect()
  }, [open])

  React.useEffect(() => {
    if (!open || !content.current) return
    const node = content.current
    const observer = new ResizeObserver(() => setHeight((tallest) => Math.max(tallest, node.offsetHeight)))
    observer.observe(node)
    return () => observer.disconnect()
  }, [open])

  // Escape takes back the question first; the next one closes the dialog around it. While the action runs
  // it does nothing, so the result has a place to appear.
  React.useEffect(() => {
    if (phase === "idle" || phase === "done") return
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== "Escape" || !(event.target instanceof Element)) return
      if (event.target.closest(DIALOG) !== root.current?.closest(DIALOG)) return
      event.preventDefault()
      event.stopPropagation()
      if (phase !== "pending") setPhaseOnly("idle")
    }
    window.addEventListener("keydown", onKey, true)
    return () => window.removeEventListener("keydown", onKey, true)
  }, [phase])

  // Focus the safe answer, so a second Enter backs out instead of confirming; backing out returns to the button.
  const previous = React.useRef<ConfirmPhase>("idle")
  React.useEffect(() => {
    if (phase === "idle" && previous.current !== "idle") trigger.current?.focus({ preventScroll: true })
    previous.current = phase
    if (phase === "asking" || phase === "error") cancel.current?.focus({ preventScroll: true })
    if (phase === "pending") surface.current?.focus({ preventScroll: true })
  }, [phase])

  async function run() {
    if (phase === "pending") return
    setPhase("pending")
    setSlow(false)
    const timer = window.setTimeout(() => alive.current && setSlow(true), SPINNER_DELAY)
    try {
      await onConfirm()
      if (!alive.current) return
      setPhase("done")
      window.setTimeout(() => {
        if (!alive.current) return
        if (onDone) onDone()
        else setPhase("idle")
      }, DONE_MS)
    } catch (reason) {
      if (!alive.current) return
      setError((reason instanceof Error && reason.message) || errorLabel)
      setPhase("error")
    } finally {
      window.clearTimeout(timer)
    }
  }

  function start() {
    setHeight(0)
    setRound(round + 1)
    if (direct) void run()
    else setPhase("asking")
  }

  // While closing, the strip keeps what it last said: words that vanish before their surface look like a glitch.
  const message = view === "pending" ? pendingLabel : view === "done" ? doneLabel : view === "error" ? error : question
  const asks = view === "asking" || view === "error"
  const danger = view !== "done" && (color === "red" || view === "error")
  // 40px: the button and the 4px the strip reaches below it. A taller strip still closes onto the button.
  const left = (origin ?? 0) + 6
  const closed = `inset(calc(100% - 40px) 6px 4px ${left}px round 8px)`
  // Out, one move: the button turns solid under the press and that same shape grows over the footer.
  // Back: the words go first, the shape returns to the button and only there takes its colors again, so
  // two texts never lie on top of each other. Visibility waits only on the way back; on the way in a
  // hidden first frame would refuse focus.
  const settling = phase === "done" || phase === "error" ? 160 : 0
  const surfaceTransition = reduce
    ? `opacity 150ms var(--ease-out), visibility 0s ${open ? 0 : 150}ms`
    : open
      ? `clip-path 260ms var(--ease-drawer), background-color ${settling}ms ease, color ${settling}ms ease`
      : "clip-path 200ms var(--ease-drawer), background-color 130ms ease 100ms, color 130ms ease 100ms, visibility 0s 230ms"
  /** The words arrive once there is a surface to read them on, moving the way the strip opens. */
  const arrive = (delay: number, from: string): React.CSSProperties =>
    reduce
      ? {}
      : {
          opacity: open ? 1 : 0,
          translate: open ? "0" : from,
          filter: open ? "blur(0)" : "blur(2px)",
          transition: open
            ? `opacity 140ms ease-out ${delay}ms, filter 140ms ease-out ${delay}ms, translate 220ms var(--ease-out) ${delay}ms`
            : "opacity 70ms ease-out, filter 70ms ease-out, translate 0s 230ms",
        }
  const swap = {
    initial: { opacity: 0, y: reduce ? 0 : 6, filter: reduce ? "blur(0px)" : "blur(2px)" },
    animate: { opacity: 1, y: 0, filter: "blur(0px)", transition: { duration: reduce ? 0.15 : 0.18, ease: EASE_OUT } },
    exit: { opacity: 0, y: reduce ? 0 : -6, filter: reduce ? "blur(0px)" : "blur(2px)", transition: FADE_OUT },
  }

  return (
    <div
      data-slot="confirm-morph"
      data-phase={phase}
      {...props}
      ref={root}
      className={cn("relative flex w-full flex-col justify-end", !reduce && "transition-[min-height] duration-260 ease-(--ease-drawer)", className)}
      // The strip reaches 4px past the footer on each side; one row of buttons is 36px.
      style={{ minHeight: open ? Math.max(36, height - 8) : 36, ...style }}
    >
      <div inert={open} className="flex flex-wrap items-center justify-end gap-2">
        {children}
        <Button ref={trigger} type="button" variant={color === "red" ? "outline" : "solid"} color={color} disabled={disabled} onClick={start} onKeyDown={ignoreRepeat}>
          {icon}
          {label}
        </Button>
      </div>

      {/* Tied to the bottom edge, where the button is, whatever height a long question needs. */}
      <div
        ref={surface}
        tabIndex={-1}
        role="group"
        aria-label={label}
        inert={!open}
        // The second press of a double click must not pull focus off the safe answer.
        onMouseDown={(event) => event.detail > 1 && event.preventDefault()}
        onKeyDown={ignoreRepeat}
        className={cn(
          "absolute -inset-x-1.5 -bottom-1 z-10 flex min-h-[calc(100%+8px)] rounded-lg text-sm outline-none forced-colors:border",
          // Closed it wears the button's own colors, so the hand-over at the end cannot be seen.
          !open && !reduce && color === "red" ? "bg-card text-red-subtle-foreground" : danger ? "bg-destructive text-destructive-foreground" : "bg-primary text-primary-foreground"
        )}
        style={{
          clipPath: open || reduce ? "inset(0 round 8px)" : closed,
          opacity: reduce && !open ? 0 : 1,
          visibility: open ? "visible" : "hidden",
          transition: surfaceTransition,
        }}
      >
        {/* The button's own face, exactly over the button: the strip leaves it and lands on it. */}
        {!reduce && (
          <span
            aria-hidden
            className="absolute right-1.5 bottom-1 flex h-9 items-center justify-center gap-2 font-medium whitespace-nowrap [&_svg]:size-4"
            style={{ left, opacity: open ? 0 : 1, filter: open ? "blur(2px)" : "blur(0)", transition: open ? "opacity 70ms ease-out, filter 70ms ease-out" : "opacity 100ms ease-out 70ms, filter 100ms ease-out 70ms" }}
          >
            {icon}
            {label}
          </span>
        )}
        <div
          ref={content}
          className="relative flex min-w-0 flex-1 flex-wrap items-center self-center justify-end gap-x-2 gap-y-1.5 py-1.5 pr-1.5 pl-3.5"
        >
          <span className="min-w-0 flex-[1_1_9rem] font-medium" style={arrive(40, "10px")}>
            <AnimatePresence key={round} mode="popLayout" initial={false}>
              <motion.span key={view} {...swap} className="flex min-w-0 items-center gap-2">
                {view === "pending" && slow && <Spinner />}
                {view === "done" && <AnimatedCheckIcon />}
                <span className="min-w-0 leading-snug [overflow-wrap:anywhere]">{message}</span>
              </motion.span>
            </AnimatePresence>
          </span>
          <span className="shrink-0 empty:hidden" style={arrive(90, "0")}>
            <AnimatePresence key={round} mode="popLayout" initial={false}>
              {asks && (
                <motion.span key="answers" initial={{ opacity: 0 }} animate={{ opacity: 1, transition: FADE_IN }} exit={{ opacity: 0, transition: FADE_OUT }} className="flex gap-1">
                  <Button
                    ref={cancel}
                    type="button"
                    size="sm"
                    variant="ghost"
                    className="text-current hover:bg-current/15 hover:text-current focus-visible:ring-current/50 active:bg-current/20"
                    // The second half of a double click can land on either answer: it was meant for the first button.
                    onClick={(event) => event.detail <= 1 && setPhase("idle")}
                  >
                    {cancelLabel}
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    className={
                      danger
                        ? "[--c-fg:var(--destructive)] [--c:var(--destructive-foreground)] focus-visible:ring-destructive-foreground/50"
                        : "[--c-fg:var(--primary)] [--c:var(--primary-foreground)] focus-visible:ring-primary-foreground/50"
                    }
                    onClick={(event) => event.detail <= 1 && void run()}
                  >
                    {view === "error" ? retryLabel : confirmLabel}
                  </Button>
                </motion.span>
              )}
            </AnimatePresence>
          </span>
        </div>
      </div>
      <span role="status" className="sr-only">
        {phase === "asking" ? question : phase === "pending" && slow ? pendingLabel : phase === "done" ? doneLabel : phase === "error" ? error : ""}
      </span>
    </div>
  )
}

export { ConfirmMorph, type ConfirmMorphProps }
