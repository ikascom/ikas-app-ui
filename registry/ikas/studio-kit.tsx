"use client"

import * as React from "react"
import { Redo2Icon, Undo2Icon, UploadIcon } from "lucide-react"

import { isSafeLink } from "@/lib/campaign-content"
import { inkOn } from "@/lib/store-color"
import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import { Field, FieldDescription, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"
import { Banner } from "@/components/ikas/banner"

/* ---------- Undo and redo ---------- */

type HistoryState<T> = { past: T[]; present: T; future: T[]; tag: string | null; /** Goes up when another record arrives. */ session: number }
const HISTORY_LIMIT = 60

type StudioHistory<T> = {
  value: T
  canUndo: boolean
  canRedo: boolean
  /** Edits that share a `tag` (typing in one field, one slider) become one step. */
  set: (update: (value: T) => T, tag?: string) => void
  undo: () => void
  redo: () => void
  /** Ends the current step: the next edit starts a new one, whatever its tag. */
  seal: () => void
  /** The value right now, also inside a callback that started earlier. */
  latest: () => T
  /** Goes up when another record arrives from outside. */
  session: number
  /** For work that ends later: call it at the start, and what it returns gives the latest value while the same record is open, undefined after that. */
  track: () => () => T | undefined
}

type StudioHistoryOptions<T> = {
  /** Controlled value. A different one from outside (another record) empties the history. */
  value?: T
  /** Where an uncontrolled editor starts. */
  initial: T
  onValueChange?: (value: T) => void
}

/** Undo and redo for one plain-data value, controlled or not. */
function useStudioHistory<T>({ value, initial, onValueChange }: StudioHistoryOptions<T>): StudioHistory<T> {
  const [stored, setState] = React.useState<HistoryState<T>>({ past: [], present: value ?? initial, future: [], tag: null, session: 0 })
  let state = stored
  if (value !== undefined && value !== stored.present) {
    // The app may hand back a copy of what it was given; only a really different value is a new start.
    const copy = JSON.stringify(value) === JSON.stringify(stored.present)
    state = copy ? { ...stored, present: value } : { past: [], present: value, future: [], tag: null, session: stored.session + 1 }
    setState(state)
  }
  const current = React.useRef(state)
  // An upload that ends later must reach the handler of that moment; an old one would put old data back.
  const notify = React.useRef(onValueChange)
  const open = React.useRef(true)
  React.useLayoutEffect(() => {
    current.current = state
    notify.current = onValueChange
  })
  React.useLayoutEffect(() => {
    open.current = true
    return () => {
      open.current = false
    }
  }, [])

  function commit(change: Omit<HistoryState<T>, "session">) {
    const next = { ...change, session: current.current.session }
    const changed = next.present !== current.current.present
    current.current = next
    setState(next)
    if (changed) notify.current?.(next.present)
  }

  return {
    value: state.present,
    canUndo: state.past.length > 0,
    canRedo: state.future.length > 0,
    set: (update, tag) => {
      const { past, present, tag: last } = current.current
      const next = update(present)
      if (next === present) return
      const merge = tag !== undefined && tag === last
      commit({ past: merge ? past : [...past, present].slice(-HISTORY_LIMIT), present: next, future: [], tag: tag ?? null })
    },
    undo: () => {
      const { past, present, future } = current.current
      if (past.length) commit({ past: past.slice(0, -1), present: past[past.length - 1], future: [present, ...future], tag: null })
    },
    redo: () => {
      const { past, present, future } = current.current
      if (future.length) commit({ past: [...past, present], present: future[0], future: future.slice(1), tag: null })
    },
    seal: () => commit({ ...current.current, tag: null }),
    latest: () => current.current.present,
    session: state.session,
    track: () => {
      const { session } = current.current
      return () => (open.current && current.current.session === session ? current.current.present : undefined)
    },
  }
}

/** ⌘Z and ⌘⇧Z outside text fields; those keep the browser's own undo. True when the key was used. */
function undoWithKeys(event: React.KeyboardEvent, history: Pick<StudioHistory<unknown>, "undo" | "redo">) {
  const typing = (event.target as HTMLElement).closest("input:not([type=file]),textarea,[contenteditable=true]")
  if (typing || event.altKey || !(event.metaKey || event.ctrlKey) || event.key.toLowerCase() !== "z") return false
  event.preventDefault()
  if (event.shiftKey) history.redo()
  else history.undo()
  return true
}

/* ---------- Buttons ---------- */

type StudioButtonProps = Omit<React.ComponentProps<typeof Button>, "aria-label"> & {
  /** Accessible name, also shown as a tooltip. */
  label: string
  /** Shown in the tooltip, e.g. "⌘Z". Only for a real shortcut. */
  shortcut?: string
}

/**
 * Icon button with a tooltip. While `disabled` it does nothing but keeps the focus: "smaller" pressed down to the
 * smallest size must not throw a keyboard user back to the top of the page.
 */
function StudioButton({ label, shortcut, disabled, onClick, size = "icon-sm", variant = "ghost", className, ...props }: StudioButtonProps) {
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <Button
          type="button"
          variant={variant}
          size={size}
          aria-label={label}
          aria-disabled={disabled || undefined}
          onClick={(event) => {
            if (disabled) event.preventDefault()
            else onClick?.(event)
          }}
          className={cn("aria-disabled:cursor-default aria-disabled:opacity-40 aria-disabled:hover:bg-transparent aria-disabled:active:bg-transparent", className)}
          {...props}
        />
      </TooltipTrigger>
      <TooltipContent shortcut={shortcut}>{label}</TooltipContent>
    </Tooltip>
  )
}

type HistoryButtonsProps = {
  /** From `useStudioHistory`. */
  history: Pick<StudioHistory<unknown>, "canUndo" | "canRedo" | "undo" | "redo">
  undoLabel?: string
  redoLabel?: string
}

/** Undo and redo, side by side. */
function HistoryButtons({ history, undoLabel = "Geri al", redoLabel = "Yinele" }: HistoryButtonsProps) {
  return (
    <div className="flex shrink-0 items-center gap-0.5">
      <StudioButton label={undoLabel} shortcut="⌘Z" disabled={!history.canUndo} onClick={history.undo}>
        <Undo2Icon />
      </StudioButton>
      <StudioButton label={redoLabel} shortcut="⌘⇧Z" disabled={!history.canRedo} onClick={history.redo}>
        <Redo2Icon />
      </StudioButton>
    </div>
  )
}

/* ---------- Requests ---------- */

type StudioAction = {
  pending: boolean
  /** Null when nothing failed, "" when it failed without a message. */
  error: string | null
  /** Runs one request at a time; a second call while one is running is ignored. */
  run: (task: () => Promise<void>) => void
  retry: () => void
  dismiss: () => void
}

/** For the root of an editor: marks it as a studio, so closed messages can hand the focus back to it. */
const studioRoot = { "data-studio": "", tabIndex: -1 } as const

type ActionState = { pending: boolean; error: string | null; scope: unknown }
type ActionRun = { task: () => Promise<void>; scope: unknown }

/**
 * Saving, sending or uploading: one request at a time, its error kept until it is retried or closed. With `scope`
 * (e.g. `history.session`) a request belongs to that record: its spinner and error do not follow to the next one.
 */
function useStudioAction(scope?: unknown): StudioAction {
  const [state, setState] = React.useState<ActionState>({ pending: false, error: null, scope })
  const running = React.useRef<ActionRun | null>(null)
  const last = React.useRef<ActionRun | null>(null)
  const alive = React.useRef(true)
  const own = Object.is(state.scope, scope)
  React.useEffect(() => {
    alive.current = true
    return () => {
      alive.current = false
    }
  }, [])

  async function start(task: () => Promise<void>, again: boolean) {
    if (running.current && Object.is(running.current.scope, scope)) return
    const run: ActionRun = { task, scope }
    running.current = run
    last.current = run
    // While a retry runs the message stays, with the spinner on its own button.
    setState((state) => ({ pending: true, error: again ? state.error : null, scope }))
    let error: string | null = null
    try {
      await task()
    } catch (reason) {
      error = reason instanceof Error ? reason.message : ""
    }
    // A later request of another record has taken over.
    if (running.current !== run) return
    running.current = null
    if (alive.current) setState({ pending: false, error, scope: run.scope })
  }

  return {
    pending: own && state.pending,
    error: own ? state.error : null,
    run: (task) => void start(task, false),
    retry: () => {
      if (last.current && Object.is(last.current.scope, scope)) void start(last.current.task, true)
    },
    dismiss: () => setState((state) => ({ ...state, error: null })),
  }
}

type StudioErrorProps = {
  /** From `useStudioAction`. Nothing is drawn while its `error` is null. */
  action: StudioAction
  /** What did not happen, e.g. "Kampanya kaydedilemedi". */
  title: string
  /** Shown when the error came without a message. */
  fallback?: string
  retryLabel?: string
  className?: string
}

/** A failed request, with what to do about it. Announced when it appears. */
function StudioError(props: StudioErrorProps) {
  return props.action.error === null ? null : <ErrorBanner {...props} />
}

function ErrorBanner({ action, title, fallback = "Bağlantınızı kontrol edip tekrar deneyin.", retryLabel = "Tekrar dene", className }: StudioErrorProps) {
  const box = React.useRef<HTMLDivElement>(null)
  // Closed or solved by a button in here: the focus goes to the editor, not to the top of the page.
  React.useLayoutEffect(() => {
    const node = box.current
    return () => {
      if (node?.contains(document.activeElement)) node.closest<HTMLElement>("[data-studio]")?.focus()
    }
  }, [])
  return (
    <div ref={box} className={className}>
      <Banner
        status="danger"
        title={title}
        onDismiss={action.dismiss}
        actions={
          <Button type="button" size="sm" variant="outline" loading={action.pending} onClick={action.retry}>
            {retryLabel}
          </Button>
        }
      >
        {action.error || fallback}
      </Banner>
    </div>
  )
}

/* ---------- Size and focus ---------- */

const coarseQuery = "(pointer: coarse)"
const subscribeCoarse = (onChange: () => void) => {
  const media = window.matchMedia(coarseQuery)
  media.addEventListener("change", onChange)
  return () => media.removeEventListener("change", onChange)
}

/**
 * How much room the editor has. `narrow`: its own width is under `below` pixels, wherever it is placed.
 * `touch`: also true on a large touch screen; there text is typed in a normal field, because phones and tablets
 * zoom the page when a field under 16px gets the focus.
 */
function useStudioSize(root: React.RefObject<HTMLElement | null>, below = 640) {
  const [narrow, setNarrow] = React.useState(false)
  const coarse = React.useSyncExternalStore(subscribeCoarse, () => window.matchMedia(coarseQuery).matches, () => false)
  React.useLayoutEffect(() => {
    const node = root.current
    if (!node) return
    const measure = () => setNarrow(node.clientWidth < below)
    measure()
    const observer = new ResizeObserver(measure)
    observer.observe(node)
    return () => observer.disconnect()
  }, [root, below])
  return { narrow, touch: narrow || coarse }
}

/** Moves the focus after the next render, to the first match inside `root`. For controls that only exist after a change. */
function useFocusNext(root: React.RefObject<HTMLElement | null>) {
  const next = React.useRef<string | null>(null)
  const [, render] = React.useReducer((count: number) => count + 1, 0)
  React.useEffect(() => {
    if (!next.current) return
    const target = root.current?.querySelector<HTMLElement>(next.current)
    next.current = null
    target?.focus()
  })
  return (selector: string) => {
    next.current = selector
    render()
  }
}

/* ---------- Showing a design at another size ---------- */

type FitBoxProps = Omit<React.ComponentProps<"span">, "children"> & {
  /** The design at its real size. */
  children: React.ReactNode
  /** Space around it in pixels. */
  padding?: number
  /** Largest scale. Above 1 a small design may grow. */
  max?: number
}

/** A thumbnail of a real design: scales its content to fit the box, whatever it measures. Give the box a height. */
function FitBox({ children, padding = 16, max = 1, className, ...props }: FitBoxProps) {
  const frame = React.useRef<HTMLSpanElement>(null)
  const inner = React.useRef<HTMLSpanElement>(null)

  React.useLayoutEffect(() => {
    const [box, content] = [frame.current, inner.current]
    if (!box || !content) return
    const fit = () => {
      const scale = Math.min((box.clientWidth - padding * 2) / content.offsetWidth, (box.clientHeight - padding * 2) / content.offsetHeight, max)
      content.style.transform = `translate(-50%, -50%) scale(${Math.max(0, scale)})`
      content.style.visibility = "visible"
    }
    fit()
    const observer = new ResizeObserver(fit)
    observer.observe(box)
    observer.observe(content)
    return () => observer.disconnect()
  }, [padding, max])

  return (
    <span data-slot="fit-box" ref={frame} className={cn("relative block overflow-hidden", className)} {...props}>
      <span ref={inner} className="invisible absolute top-1/2 left-1/2 block w-max">
        {children}
      </span>
    </span>
  )
}

type ShrinkToFitProps = {
  /** The design at its real size. */
  children: React.ReactNode
  /** Classes for the outer element, e.g. its place in the parent. */
  className?: string
}

/** Shows its content at full size when the parent has room, and smaller when it has not. Layout follows, so it can sit in a corner. */
function ShrinkToFit({ children, className }: ShrinkToFitProps) {
  const outer = React.useRef<HTMLDivElement>(null)
  const inner = React.useRef<HTMLDivElement>(null)

  React.useLayoutEffect(() => {
    const [zoomed, content, box] = [outer.current, inner.current, outer.current?.parentElement]
    if (!zoomed || !content || !box) return
    let last = 1
    const fit = () => {
      const style = getComputedStyle(box)
      const width = box.clientWidth - parseFloat(style.paddingLeft) - parseFloat(style.paddingRight)
      const height = box.clientHeight - parseFloat(style.paddingTop) - parseFloat(style.paddingBottom)
      // offsetWidth and offsetHeight are in the content's own units, whatever zoom it is shown at.
      const next = Math.min(1, height / content.offsetHeight, width / content.offsetWidth)
      // Small differences come from rounding; following them would never settle.
      if (!Number.isFinite(next) || next <= 0 || Math.abs(next - last) < 0.005) return
      last = next
      zoomed.style.setProperty("zoom", String(next))
    }
    fit()
    const observer = new ResizeObserver(fit)
    observer.observe(box)
    observer.observe(content)
    return () => observer.disconnect()
  }, [])

  return (
    <div data-slot="shrink-to-fit" ref={outer} className={cn("shrink-0", className)}>
      <div ref={inner} className="w-max max-w-none">
        {children}
      </div>
    </div>
  )
}

/** Frame around a part of a design. On a dark ground it takes the text color of the design, where the selection blue would drown. */
function partFrame(on: boolean, background: string) {
  const dark = inkOn(background) === "white"
  return cn(
    "relative rounded-sm outline-2 outline-offset-4",
    on ? (dark ? "outline-current" : "outline-info") : cn("outline-transparent", dark ? "hover:outline-current/50 focus-visible:outline-current" : "hover:outline-info/40 focus-visible:outline-info")
  )
}

/* ---------- Fields ---------- */

type DesignTextProps = Omit<React.ComponentProps<"textarea">, "value" | "defaultValue" | "onChange" | "aria-label" | "rows" | "children"> & {
  value: string
  onValueChange: (value: string) => void
  /** What this text is. Accessible name, and the placeholder while it is empty. */
  label: string
}

/** `text` on one line: breaks at its ends go, the ones inside become a space. */
const oneLine = (text: string) => text.replace(/^\s*[\r\n]+\s*|\s*[\r\n]+\s*$/g, "").replace(/\s*[\r\n]+\s*/g, " ")

/**
 * Handlers that keep a textarea on one line. Breaks are stopped before they get in: taking one out afterwards would
 * throw the caret to the end of the text.
 */
const oneLineKeys = {
  onKeyDown: (event: React.KeyboardEvent<HTMLTextAreaElement>) => {
    // Enter that only picks a word from an input method is not a line break; Safari marks it with 229.
    if (event.key === "Enter" && !event.nativeEvent.isComposing && event.keyCode !== 229) event.preventDefault()
  },
  onPaste: (event: React.ClipboardEvent<HTMLTextAreaElement>) => {
    const text = event.clipboardData.getData("text/plain")
    if (event.defaultPrevented || !/[\r\n]/.test(text)) return
    event.preventDefault()
    const field = event.currentTarget
    const clean = oneLine(text)
    if (field.readOnly || field.disabled || !clean) return
    // The browser's own editing, so its undo works and `onChange` runs as if it were typed.
    if (document.execCommand("insertText", false, clean)) return
    field.setRangeText(clean, field.selectionStart, field.selectionEnd, "end")
    field.dispatchEvent(new Event("input", { bubbles: true }))
  },
}

/** Text typed on the design itself: takes font, size, color and alignment from around it and grows with its text. One line of text, no breaks. */
function DesignText({ value, onValueChange, label, className, onKeyDown, onPaste, ...props }: DesignTextProps) {
  return (
    // The hidden copy gives the field its size, so typing never scrolls or jumps.
    <span data-slot="design-text" className={cn("relative inline-grid w-full *:[grid-area:1/1]", className)}>
      <span aria-hidden className="invisible min-w-0 break-words whitespace-pre-wrap">
        {value || label}
        {"\u200b"}
      </span>
      <textarea
        aria-label={label}
        rows={1}
        value={value}
        placeholder={label}
        onChange={(event) => onValueChange(event.target.value.replace(/\s*\n\s*/g, " "))}
        onKeyDown={(event) => {
          onKeyDown?.(event)
          oneLineKeys.onKeyDown(event)
        }}
        onPaste={(event) => {
          onPaste?.(event)
          oneLineKeys.onPaste(event)
        }}
        // A little taller than the copy: tight headline leading would cut the tails of ğ and ş.
        className="absolute inset-x-0 top-0 h-[calc(100%+0.25em)] w-full resize-none overflow-hidden bg-transparent p-0 text-inherit outline-none [font:inherit] [letter-spacing:inherit] [text-align:inherit] placeholder:text-current placeholder:italic placeholder:opacity-100"
        {...props}
      />
    </span>
  )
}

type StudioLink = {
  /** What is saved: the address of the page, e.g. "/sepet". It must pass `isSafeLink`. */
  value: string
  /** What the merchant reads, e.g. "Sepet". */
  label: string
}

type LinkFieldProps = {
  value: string | undefined
  onValueChange: (value: string) => void
  /** Pages to choose from. Without them an address is typed. */
  links?: StudioLink[]
  label?: string
  placeholder?: string
  /** Shown while there is no address yet. */
  emptyMessage?: string
  /** Shown for an address `isSafeLink` refuses. */
  invalidMessage?: string
}

const linkStarts = ["https://", "http://", "mailto:", "tel:"]

/** Where a button goes: one of the store's pages, or an address. Says what is wrong with an address that cannot be used. */
function LinkField({
  value,
  onValueChange,
  links,
  label = "Nereye gitsin",
  placeholder = "Sayfa seçin",
  emptyMessage = "Butonun gideceği yer eksik.",
  invalidMessage = "Bu adres kullanılamaz. https:// ya da / ile başlayan bir adres yazın.",
}: LinkFieldProps) {
  const id = React.useId()
  // A saved address that is no longer on the list is still shown, not silently dropped.
  const options = links && value && !links.some((link) => link.value === value) ? [{ value, label: value }, ...links] : links
  const address = (value ?? "").trim().toLowerCase()
  // "htt" on the way to "https://" is unfinished, not wrong.
  const unfinished = linkStarts.some((start) => start.startsWith(address))
  const problem = isSafeLink(value) ? null : unfinished ? emptyMessage : invalidMessage
  const described = problem ? `${id}-problem` : undefined
  return (
    <Field>
      <FieldLabel htmlFor={id}>{label}</FieldLabel>
      {options ? (
        <Select value={value ?? ""} onValueChange={onValueChange}>
          <SelectTrigger id={id} aria-invalid={!!problem || undefined} aria-describedby={described} className="w-full">
            <SelectValue placeholder={placeholder} />
          </SelectTrigger>
          <SelectContent position="popper">
            {options.map((link) => (
              <SelectItem key={link.value} value={link.value}>
                {link.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      ) : (
        // Not type="url": inside a form the browser would refuse "/sepet".
        <Input id={id} inputMode="url" autoCapitalize="none" autoCorrect="off" spellCheck={false} placeholder="https://" value={value ?? ""} aria-invalid={!!problem || undefined} aria-describedby={described} onChange={(event) => onValueChange(event.target.value)} />
      )}
      {problem && (
        <p id={described} className="text-[13px] text-danger-subtle-foreground">
          {problem}
        </p>
      )}
    </Field>
  )
}

type ImageFieldLabels = {
  upload: string
  replace: string
  remove: string
  description: string
  /** Under the description, e.g. where it is read. */
  hint: string
}

const imageLabels: ImageFieldLabels = {
  upload: "Görsel yükleyin",
  replace: "Değiştirin",
  remove: "Görseli kaldırın",
  description: "Görsel açıklaması",
  hint: "Görseli göremeyen müşteriler bu yazıyı okur.",
}

type ImageFieldProps = {
  /** Address of the picture. */
  image: string | undefined
  /** Description of the picture. */
  alt: string
  onAltChange: (alt: string) => void
  /** Called with the picked file. Without it pictures cannot be changed here. */
  onPick?: (file: File) => void
  onRemove: () => void
  /** The picked file is being uploaded. */
  pending?: boolean
  /** Replaces the built-in Turkish texts. */
  labels?: Partial<ImageFieldLabels>
}

/** Picks, replaces and describes a picture. The upload itself is yours: `onPick` gives you the file. */
function ImageField({ image, alt, onAltChange, onPick, onRemove, pending = false, labels: labelsProp }: ImageFieldProps) {
  const labels = { ...imageLabels, ...labelsProp }
  const id = React.useId()
  const file = React.useRef<HTMLInputElement>(null)
  const picker = React.useRef<HTMLButtonElement>(null)
  return (
    <div data-slot="image-field" className="flex flex-col gap-4">
      {(onPick || image) && (
        <div className="flex flex-wrap gap-2">
          {onPick && (
            <Button ref={picker} type="button" variant="outline" size="sm" loading={pending} onClick={() => file.current?.click()}>
              <UploadIcon data-icon="inline-start" />
              {image ? labels.replace : labels.upload}
            </Button>
          )}
          {image && (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              disabled={pending}
              onClick={() => {
                onRemove()
                picker.current?.focus()
              }}
            >
              {labels.remove}
            </Button>
          )}
          {onPick && (
            <input
              ref={file}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={(event) => {
                const picked = event.target.files?.[0]
                if (picked) onPick(picked)
                // The same file must be pickable again after a failed upload.
                event.target.value = ""
              }}
            />
          )}
        </div>
      )}
      <Field>
        <FieldLabel htmlFor={id}>{labels.description}</FieldLabel>
        <Input id={id} value={alt} aria-describedby={`${id}-hint`} aria-invalid={!alt.trim() || undefined} onChange={(event) => onAltChange(event.target.value)} />
        <FieldDescription id={`${id}-hint`}>{labels.hint}</FieldDescription>
      </Field>
    </div>
  )
}

export {
  DesignText,
  FitBox,
  HistoryButtons,
  ImageField,
  LinkField,
  oneLineKeys,
  partFrame,
  ShrinkToFit,
  studioRoot,
  StudioButton,
  StudioError,
  undoWithKeys,
  useFocusNext,
  useStudioAction,
  useStudioHistory,
  useStudioSize,
  type DesignTextProps,
  type FitBoxProps,
  type HistoryButtonsProps,
  type ImageFieldLabels,
  type ImageFieldProps,
  type LinkFieldProps,
  type ShrinkToFitProps,
  type StudioAction,
  type StudioButtonProps,
  type StudioErrorProps,
  type StudioHistory,
  type StudioHistoryOptions,
  type StudioLink,
}
