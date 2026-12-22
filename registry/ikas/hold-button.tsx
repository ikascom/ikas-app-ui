"use client"

import * as React from "react"
import { CircleAlertIcon } from "lucide-react"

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
import { AnimatedCheckIcon } from "@/components/ikas/animated-check"

/** Drives the timer and the fill, so they cannot drift apart. */
const HOLD_MS = 1200
const RELEASE_MS = 180
/** Shorter presses are taps: cancelling them is not worth announcing. */
const TAP_MS = 300
const DONE_MS = 1400

type HoldButtonLabels = {
  /** On the button while it is pressed. */
  holding: string
  /** Read by screen readers after letting go early. */
  cancelled: string
  /** Read by screen readers with the button: how to hold, and what happens if they cannot. */
  hint: string
  /** The safe button of the fallback dialog. */
  cancel: string
  /** Shown when `onConfirm` rejects without a message. */
  error: string
}

const defaultLabels: HoldButtonLabels = {
  holding: "Basılı tutun",
  cancelled: "Vazgeçildi",
  hint: "Onaylamak için 1,2 saniye basılı tutun. Bırakırsanız vazgeçilir. Basılı tutamıyorsanız etkinleştirin, onay penceresi açılır.",
  cancel: "Vazgeç",
  error: "İşlem tamamlanamadı.",
}

type HoldButtonProps = Omit<React.ComponentProps<"div">, "children"> & {
  /** The action: "Tüm veriyi sil". Also the accessible name, whatever the button shows. */
  label: string
  /** Icon before the label. */
  icon?: React.ReactNode
  /** Shown while the action runs: "Siliniyor". */
  pendingLabel: string
  /** Shown once it is done: "Silindi". */
  doneLabel: string
  /** What is lost. Shown in the fallback dialog for people who cannot hold a press. */
  consequence: string
  /** Runs the action after a full press. Reject with an Error to show its message under the button. */
  onConfirm: () => Promise<unknown>
  /** Comes back after the result has been read. Leave off when the thing it acted on is gone. */
  repeatable?: boolean
  disabled?: boolean
  /** Replaces the built-in texts. */
  labels?: Partial<HoldButtonLabels>
}

type Hold = { by: "pointer" | "key"; key?: string; pointerId?: number; timer: number; since: number; inside: boolean; spent: boolean }

/**
 * Confirms only after an unbroken 1.2 second press; letting go backs out. For what cannot be undone.
 * Interaction after https://microinteractions.dev/hold-confirm/ (Juan Di Nella, MIT). Its timings belong together.
 */
function HoldButton({ label, icon, pendingLabel, doneLabel, consequence, onConfirm, repeatable = false, disabled = false, labels, className, ...props }: HoldButtonProps) {
  const text = { ...defaultLabels, ...labels }
  const id = React.useId()
  const reduce = usePrefersReducedMotion()
  const [phase, setPhase] = React.useState<"idle" | "holding" | "pending" | "done">("idle")
  const [asking, setAsking] = React.useState(false)
  const [notice, setNotice] = React.useState("")
  const [error, setError] = React.useState("")
  const button = React.useRef<HTMLButtonElement>(null)
  const fill = React.useRef<HTMLSpanElement>(null)
  const hold = React.useRef<Hold | null>(null)
  const alive = React.useRef(true)
  const running = React.useRef(false)
  const busy = phase === "pending" || phase === "done"

  function paint(state: "filling" | "draining" | "full", instant = false) {
    const node = fill.current
    if (!node) return
    if (state === "full") {
      node.style.transition = "none"
      node.style.clipPath = "inset(0 0 0 0)"
      return
    }
    if (state === "filling") {
      // Commit the empty state first: a new hold starts from zero, even while the last one drains.
      node.style.transition = "none"
      node.style.clipPath = "inset(0 100% 0 0)"
      void node.offsetWidth
      node.style.transition = `clip-path ${HOLD_MS}ms linear`
      node.style.clipPath = "inset(0 0 0 0)"
      return
    }
    node.style.transition = instant ? "none" : `clip-path ${RELEASE_MS}ms var(--ease-out)`
    node.style.clipPath = "inset(0 100% 0 0)"
  }

  async function commit() {
    // The dialog can still be clicked while it closes.
    if (running.current || disabled) return
    running.current = true
    setPhase("pending")
    setNotice(pendingLabel)
    // Only now: a message that left while the press was on would move the button from under the finger.
    setError("")
    try {
      await onConfirm()
      if (!alive.current) return
      setPhase("done")
      setNotice(doneLabel)
    } catch (reason) {
      if (!alive.current) return
      paint("draining", reduce)
      setPhase("idle")
      setNotice("")
      setError((reason instanceof Error && reason.message) || text.error)
    } finally {
      running.current = false
    }
  }

  // The press takes 1.2 seconds: what runs at its end is the action as it is then.
  const latest = React.useRef(commit)
  React.useLayoutEffect(() => {
    latest.current = commit
  })

  function arm(current: Hold) {
    current.since = performance.now()
    current.inside = true
    current.timer = window.setTimeout(() => {
      current.spent = true
      void latest.current()
    }, HOLD_MS)
    paint("filling")
    setPhase("holding")
    setNotice("")
  }

  function disarm(instant = false) {
    const current = hold.current
    if (!current || current.spent) return
    window.clearTimeout(current.timer)
    if (!current.inside) return
    current.inside = false
    paint("draining", instant || reduce)
    setPhase("idle")
    if (performance.now() - current.since > TAP_MS) setNotice(text.cancelled)
  }

  function release(instant = false) {
    disarm(instant)
    hold.current = null
  }

  // Anything that takes attention off the button ends the press.
  const stop = React.useEffectEvent(() => release())
  React.useEffect(() => {
    if (phase !== "holding") return
    const events = new AbortController()
    const { signal } = events
    window.addEventListener("blur", () => stop(), { signal })
    document.addEventListener("visibilitychange", () => document.hidden && stop(), { signal })
    document.addEventListener("scroll", (event) => (event.target as Node).contains(button.current) && stop(), { capture: true, signal })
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
  }, [phase])
  React.useEffect(() => {
    if (disabled) stop()
  }, [disabled])

  React.useEffect(() => {
    alive.current = true
    return () => {
      alive.current = false
      window.clearTimeout(hold.current?.timer)
    }
  }, [])

  const restore = React.useEffectEvent(() => {
    paint("draining", reduce)
    setPhase("idle")
    setNotice("")
  })
  React.useEffect(() => {
    if (phase !== "done" || !repeatable) return
    const timer = window.setTimeout(() => restore(), DONE_MS)
    return () => window.clearTimeout(timer)
  }, [phase, repeatable])

  const faces = { idle: label, holding: text.holding, pending: pendingLabel, done: doneLabel }
  // Every label is laid out on the same spot, so the button keeps the width of the longest one.
  const stack = (painted: boolean) => (
    <span aria-hidden className="grid h-full place-items-center px-3.5 *:[grid-area:1/1]">
      {(Object.keys(faces) as (keyof typeof faces)[]).map((key) => (
        <span
          key={key}
          className={cn(
            "flex items-center gap-2 transition-[opacity,translate] duration-160 ease-(--ease-out) motion-reduce:transition-none [&_svg]:size-4",
            key !== phase && "opacity-0",
            key !== phase && key === "done" && "-translate-y-[3px]"
          )}
        >
          {key === "idle" && icon}
          {key === "done" && phase === "done" && painted && <AnimatedCheckIcon />}
          {faces[key]}
        </span>
      ))}
    </span>
  )

  return (
    <div data-slot="hold-button" data-phase={phase} className={cn("inline-flex max-w-full flex-col items-end gap-1.5", className)} {...props}>
      <button
        ref={button}
        type="button"
        disabled={disabled}
        aria-label={label}
        aria-describedby={error ? `${id}-error ${id}-hint` : `${id}-hint`}
        aria-disabled={busy || undefined}
        onPointerDown={(event) => {
          if (busy || hold.current || event.button !== 0 || event.ctrlKey || event.metaKey || event.altKey) return
          event.currentTarget.setPointerCapture(event.pointerId)
          hold.current = { by: "pointer", pointerId: event.pointerId, timer: 0, since: 0, inside: true, spent: false }
          arm(hold.current)
        }}
        onPointerMove={(event) => {
          const current = hold.current
          if (!current || current.pointerId !== event.pointerId || current.spent) return
          const box = event.currentTarget.getBoundingClientRect()
          const [w, h] = [event.width / 2, event.height / 2]
          const inside = event.clientX >= box.left - w && event.clientX <= box.right + w && event.clientY >= box.top - h && event.clientY <= box.bottom + h
          if (!inside) disarm()
          else if (!current.inside) arm(current)
        }}
        onLostPointerCapture={() => hold.current?.by === "pointer" && release()}
        // A long touch would open the browser's menu halfway through the press.
        onContextMenu={(event) => hold.current && event.preventDefault()}
        onKeyDown={(event) => {
          if (event.key !== " " && event.key !== "Enter") return
          event.preventDefault()
          if (event.repeat || busy || hold.current || event.ctrlKey || event.metaKey || event.altKey) return
          hold.current = { by: "key", key: event.key, timer: 0, since: 0, inside: true, spent: false }
          arm(hold.current)
        }}
        onKeyUp={(event) => {
          if (event.key === " ") event.preventDefault()
          const current = hold.current
          if (current?.by !== "key" || current.key !== event.key) return
          // A tap on the key is how someone who cannot hold it asks for the other way.
          const tapped = !current.spent && performance.now() - current.since < TAP_MS
          release(true)
          if (tapped) setAsking(true)
        }}
        onBlur={() => release()}
        // No press behind it: assistive technology. Holding is impossible there, so ask instead.
        onClick={(event) => event.detail === 0 && !busy && setAsking(true)}
        className="group/hold relative isolate inline-grid h-9 touch-pan-y rounded-lg text-sm font-medium whitespace-nowrap text-danger-subtle-foreground outline-none select-none [-webkit-tap-highlight-color:transparent] [-webkit-touch-callout:none] focus-visible:ring-3 focus-visible:ring-ring/40 disabled:pointer-events-none disabled:opacity-50 aria-disabled:cursor-default"
      >
        <span
          aria-hidden
          className={cn(
            "absolute inset-0 -z-10 rounded-lg bg-card shadow-raised transition-[scale] duration-140 ease-(--ease-out) motion-reduce:scale-100! forced-colors:border",
            phase === "holding" && "scale-[0.98]"
          )}
        />
        {stack(false)}
        <span
          ref={fill}
          data-hold-progress
          aria-hidden
          className="absolute inset-0 overflow-hidden rounded-lg bg-destructive text-destructive-foreground forced-colors:bg-[Highlight] forced-colors:text-[HighlightText]"
          style={{ clipPath: "inset(0 100% 0 0)" }}
        >
          {stack(true)}
        </span>
      </button>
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
            <AlertDialogAction
              disabled={disabled || busy}
              color="red"
              onClick={() => {
                paint("full")
                void commit()
              }}
            >
              {label}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}

export { HoldButton, type HoldButtonLabels, type HoldButtonProps }
