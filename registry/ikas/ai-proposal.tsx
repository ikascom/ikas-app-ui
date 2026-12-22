"use client"

import * as React from "react"
import { ArrowUpIcon, CheckIcon, PencilIcon, RotateCwIcon, SparklesIcon, SquareIcon, TriangleAlertIcon } from "lucide-react"

import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import { InputGroup, InputGroupAddon, InputGroupButton, InputGroupInput } from "@/components/ui/input-group"
import { Skeleton } from "@/components/ui/skeleton"
import { Textarea } from "@/components/ui/textarea"
import { Banner } from "@/components/ikas/banner"
import { EmptyState } from "@/components/ikas/empty-state"
import { MediaThumb } from "@/components/ikas/media-thumb"

/** One sentence of the suggestion. */
type AiProposalPart = {
  text: string
  /** Id of the reason this sentence answers. */
  because?: string
  /** Set when the store's own data does not back the sentence: what the merchant has to check. */
  unsure?: string
}

/** Records in the store that led to the suggestion. */
type AiProposalReason = {
  id: string
  /** What was found, with its count: "14 müşteri kumaşını sordu". */
  title: string
  /** Where and when: "Ürün soruları, son 30 gün". */
  source?: string
  /** Opens the records. */
  onOpen?: () => void
  /** Text of the button that opens them. */
  openLabel?: string
}

type AiProposalRequest = {
  /** What the merchant asked for, in their words. */
  request: string
  /** The version on screen, which is the one to change. */
  text: string
  /** Aborted when the merchant stops waiting or the component goes away. Pass it to `fetch`. */
  signal: AbortSignal
}

type AiProposalLabels = {
  /** Name of the whole card. */
  region: (title: string, field: string) => string
  current: string
  /** The same text once the suggestion is live. */
  previous: string
  /** Stands in for an empty `current`. */
  noCurrent: string
  suggestion: string
  versions: string
  /** Name of the first version. */
  firstVersion: string
  /** Name of a version the merchant wrote. */
  ownVersion: string
  edit: string
  editField: string
  cancelEdit: string
  finishEdit: string
  writing: string
  stop: string
  /** Read out when a new version arrives. */
  written: (version: string) => string
  drop: string
  keep: string
  /** Next to the disabled apply button while a sentence is flagged. */
  checkFirst: string
  /** Read out before a flagged sentence. */
  flagged: string
  /** Every sentence was dropped. */
  noText: string
  reasons: string
  /** Read out after a sentence that has a reason. */
  reason: (number: number) => string
  open: string
  request: string
  send: string
  dismiss: string
  apply: string
  applied: string
  undo: string
  retry: string
  refineError: string
  refineErrorDescription: string
  applyError: string
  applyErrorDescription: string
  undoError: string
  undoErrorDescription: string
  dismissError: string
  dismissErrorDescription: string
  errorTitle: string
  errorDescription: string
  emptyTitle: string
  emptyDescription: string
}

const defaultLabels: AiProposalLabels = {
  region: (title, field) => `${title}, ${field} önerisi`,
  current: "Şimdi",
  previous: "Önceki",
  noCurrent: "Henüz metin yok.",
  suggestion: "Öneri",
  versions: "Sürümler",
  firstVersion: "İlk öneri",
  ownVersion: "Sizin metniniz",
  edit: "Metni elle düzenle",
  editField: "Öneri metni",
  cancelEdit: "Vazgeç",
  finishEdit: "Tamam",
  writing: "Öneri yazılıyor",
  stop: "Durdur",
  written: (version) => `Yeni öneri hazır: ${version}`,
  drop: "Cümleyi çıkar",
  keep: "Doğru, kalsın",
  checkFirst: "Önce işaretli cümleye bakın",
  flagged: "Kontrol edin:",
  noText: "Öneride cümle kalmadı. Aşağıdan yeni bir metin isteyebilirsiniz.",
  reasons: "Neden önerildi",
  reason: (number) => `(neden ${number})`,
  open: "Kayıtları gör",
  request: "Ne değişsin?",
  send: "Değişikliği iste",
  dismiss: "Geç",
  apply: "Bu metni kullan",
  applied: "Yayında",
  undo: "Eski metne dön",
  retry: "Tekrar dene",
  refineError: "Yeni metin yazılamadı",
  refineErrorDescription: "İsteğiniz ve önceki metin duruyor. Birazdan tekrar deneyin.",
  applyError: "Metin kaydedilemedi",
  applyErrorDescription: "Mağazanızda eski metin duruyor. Bağlantınızı kontrol edip tekrar deneyin.",
  undoError: "Eski metne dönülemedi",
  undoErrorDescription: "Yeni metin yayında kalıyor. Tekrar deneyin.",
  dismissError: "Öneri kapatılamadı",
  dismissErrorDescription: "Bağlantınızı kontrol edip tekrar deneyin.",
  errorTitle: "Öneri yazılamadı",
  errorDescription: "Metniniz olduğu gibi duruyor. Birazdan tekrar deneyin.",
  emptyTitle: "Öneri yok",
  emptyDescription: "Bu alan için değiştirmeye değer bir şey bulunmadı.",
}

type Version = { name: string; parts: AiProposalPart[] }

const isSpace = (part: AiProposalPart | undefined) => part !== undefined && part.text.trim() === ""

/** Puts the spaces between sentences into the list, so the text is always the parts joined as they are. */
const withSpaces = (parts: AiProposalPart[]) => {
  const list: AiProposalPart[] = []
  for (const part of parts) {
    if (!part.text) continue
    const before = list[list.length - 1]
    if (before && !/\s$/.test(before.text) && !/^\s/.test(part.text)) list.push({ text: " " })
    list.push(part)
  }
  return list
}

const textOf = (parts: AiProposalPart[]) => parts.map((part) => part.text).join("")

/** The merchant's text, with the sentences they left alone still tied to their reason and their warning. */
function mark(text: string, parts: AiProposalPart[]) {
  const list: AiProposalPart[] = []
  let at = 0
  for (const part of parts) {
    if (!part.because && !part.unsure) continue
    const found = text.indexOf(part.text, at)
    if (found < 0) continue
    if (found > at) list.push({ text: text.slice(at, found) })
    list.push(part)
    at = found + part.text.length
  }
  if (at < text.length) list.push({ text: text.slice(at) })
  return list
}

/** Takes a sentence out together with the space on one side of it. */
function without(parts: AiProposalPart[], index: number) {
  const space = isSpace(parts[index - 1]) ? index - 1 : isSpace(parts[index + 1]) ? index + 1 : -1
  return parts.filter((_, at) => at !== index && at !== space)
}

const startWith = (suggestion: AiProposalPart[]) => ({ source: textOf(withSpaces(suggestion)), versions: [{ name: "", parts: withSpaces(suggestion) }] as Version[], at: 0 })

type Task = { kind: "refine"; request: string } | { kind: "apply" | "undo" | "dismiss" }

type AiProposalProps = Omit<React.ComponentProps<"section">, "title" | "children"> & {
  /** What the text is about, usually a product name. */
  title: string
  /** The field that would change, e.g. "Ürün açıklaması". */
  field: string
  /** Image URL of the record. */
  image?: string | null
  /** Icon or element shown when there is no image. */
  media?: React.ReactNode
  /** The text that is live now. */
  current: string
  /** The suggestion, sentence by sentence. A different text starts the card over. */
  suggestion: AiProposalPart[]
  /** Why it is suggested. The numbers in the text point at these. */
  reasons?: AiProposalReason[]
  /** Ready requests, shown as buttons. */
  requests?: string[]
  /** Writes a new version from the one on screen. The earlier ones are kept. A rejection is shown with a retry. Without it no change can be asked for. */
  onRefine?: (request: AiProposalRequest) => Promise<AiProposalPart[]>
  /** Writes the text to the store. Return the promise: the button waits for it, and a rejection is shown. */
  onApply: (text: string) => unknown
  /** Puts the text from before applying back. Return the promise, as with `onApply`. Without it there is no undo button. */
  onUndo?: (previous: string) => unknown
  /** The merchant does not want this suggestion. Take the card away. Without it there is no skip button. */
  onDismiss?: () => unknown
  /** The first suggestion is being written. */
  loading?: boolean
  /** The first suggestion could not be written. `true` uses the default text; a string or node replaces it. */
  error?: React.ReactNode
  /** Adds "Tekrar dene" to that error. Set `loading` while it runs. */
  onRetry?: () => void
  /** Replaces the Turkish texts. Pass only the ones you change. */
  labels?: Partial<AiProposalLabels>
}

/**
 * A suggested text the merchant can check. Sentences point at the store records behind them, and one
 * the store's data does not back has to be confirmed or dropped before the text can be used.
 */
function AiProposal({
  title,
  field,
  image,
  media,
  current,
  suggestion,
  reasons = [],
  requests = [],
  onRefine,
  onApply,
  onUndo,
  onDismiss,
  loading = false,
  error,
  onRetry,
  labels: labelsProp,
  className,
  ...props
}: AiProposalProps) {
  const labels = { ...defaultLabels, ...labelsProp }
  const id = React.useId()
  const [state, setState] = React.useState(() => startWith(suggestion))
  const [task, setTask] = React.useState<Task | null>(null)
  const [failure, setFailure] = React.useState<{ task: Task; message: string } | null>(null)
  const [note, setNote] = React.useState("")
  const [typed, setTyped] = React.useState<string | null>(null)
  const [pointed, setPointed] = React.useState<string | null>(null)
  /** The text that was live before applying; null while the suggestion is not applied. `current` may already be the new one. */
  const [replaced, setReplaced] = React.useState<string | null>(null)
  const [news, setNews] = React.useState("")
  const running = React.useRef<AbortController | null>(null)
  const rootRef = React.useRef<HTMLElement>(null)

  const source = textOf(withSpaces(suggestion))
  // The same text for another product is another suggestion.
  const subject = `${title}\n${field}\n${source}`
  const [seen, setSeen] = React.useState(subject)
  if (subject !== seen) {
    setSeen(subject)
    setState(startWith(suggestion))
    setTyped(null)
    setReplaced(null)
    setFailure(null)
    setTask(null)
    setNote("")
  }

  // An answer that arrives now belongs to the suggestion that was here before: it must not mark this one as live.
  React.useLayoutEffect(
    () => () => {
      running.current?.abort()
      running.current = null
    },
    [subject]
  )

  const { versions, at } = state
  const parts = versions[at].parts
  const doubt = parts.findIndex((part) => part.unsure)
  const editing = typed !== null
  const applied = replaced !== null
  const busy = task !== null
  const refining = task?.kind === "refine"
  const empty = source.trim() === ""
  const ready = !loading && !error && !empty
  const nameOf = (version: Version) => version.name || labels.firstVersion

  /** The clicked button is often gone after its action; the keyboard goes on from what took its place. */
  function focusOn(name: string) {
    requestAnimationFrame(() => rootRef.current?.querySelector<HTMLElement>(`[data-focus="${name}"]`)?.focus({ preventScroll: true }))
  }

  function add(name: string, next: AiProposalPart[]) {
    setState((before) => {
      if (before.source !== source) return before
      const same = before.versions.filter((version) => version.name === name || version.name.startsWith(`${name} · `)).length
      return { ...before, versions: [...before.versions, { name: same ? `${name} · ${same + 1}` : name, parts: next }], at: before.versions.length }
    })
    requestAnimationFrame(() => rootRef.current?.querySelector('[data-version][aria-pressed="true"]')?.scrollIntoView({ block: "nearest", inline: "nearest" }))
  }

  function settle(keep: boolean) {
    const next = keep ? parts.map((part, index) => (index === doubt ? { ...part, unsure: undefined } : part)) : without(parts, doubt)
    setState({ ...state, versions: versions.map((version, index) => (index === at ? { ...version, parts: next } : version)) })
    focusOn(next.some((part) => part.unsure) ? "doubt" : "text")
  }

  async function run(next: Task) {
    if (running.current) return
    const controller = new AbortController()
    running.current = controller
    setTask(next)
    setFailure(null)
    setNews("")
    // The pressed button may be a retry that goes away or a ready request that locks; the one that shows the wait stays.
    if (!(document.activeElement instanceof HTMLInputElement)) focusOn(next.kind === "refine" ? "send" : next.kind)
    try {
      if (next.kind === "refine") {
        const answer = withSpaces((await onRefine?.({ request: next.request, text: textOf(parts), signal: controller.signal })) ?? [])
        if (controller.signal.aborted) return
        if (!textOf(answer).trim()) throw new Error()
        add(next.request, answer)
        setNews(labels.written(next.request))
        // A request typed while a ready one ran is still wanted.
        setNote((written) => (written.trim() === next.request ? "" : written))
      } else if (next.kind === "apply") {
        const before = current
        await onApply(textOf(parts).trim())
        if (controller.signal.aborted) return
        setReplaced(before)
        focusOn("applied")
      } else if (next.kind === "undo") {
        await onUndo?.(replaced ?? current)
        if (controller.signal.aborted) return
        setReplaced(null)
        focusOn("apply")
      } else {
        await onDismiss?.()
      }
    } catch (reason) {
      if (controller.signal.aborted) return
      setFailure({ task: next, message: reason instanceof Error && reason.message ? reason.message : labels[`${next.kind}ErrorDescription`] })
    }
    running.current = null
    setTask(null)
  }

  function ask() {
    if (note.trim() && !busy && !editing) void run({ kind: "refine", request: note.trim() })
  }

  function stop() {
    running.current?.abort()
    running.current = null
    setTask(null)
  }

  function finishEdit() {
    const text = typed?.trim() ?? ""
    if (text && text !== textOf(parts).trim()) add(labels.ownVersion, mark(text, parts))
    setTyped(null)
    focusOn("edit")
  }

  const point = (reasonId: string | undefined) => ({
    onPointerEnter: () => setPointed(reasonId ?? null),
    onPointerLeave: () => setPointed(null),
  })

  return (
    <section
      ref={rootRef}
      data-slot="ai-proposal"
      aria-label={labels.region(title, field)}
      aria-busy={loading || busy || undefined}
      className={cn("@container flex min-w-0 flex-col rounded-xl bg-card shadow-card", className)}
      {...props}
    >
      <header className="flex items-center gap-3 px-4 pt-4 @md:px-5 @md:pt-5">
        <MediaThumb src={image}>{media}</MediaThumb>
        <div className="flex min-w-0 flex-1 flex-col">
          <h3 className="truncate text-[15px] font-semibold">{title}</h3>
          <span className="truncate text-[13px] text-muted-foreground">{field}</span>
        </div>
      </header>

      <div className="flex flex-col gap-5 px-4 py-5 @md:px-5">
        <div className="flex flex-col gap-1">
          <span className="text-[13px] text-muted-foreground">{applied ? labels.previous : labels.current}</span>
          <p className="text-sm break-words whitespace-pre-line text-muted-foreground">{(replaced ?? current).trim() || labels.noCurrent}</p>
        </div>

        {error && !loading ? (
          <EmptyState size="inline" status="danger" title={labels.errorTitle} description={error === true ? labels.errorDescription : error} onRetry={onRetry} retryLabel={labels.retry} />
        ) : !loading && empty ? (
          <EmptyState size="inline" media={<SparklesIcon />} title={labels.emptyTitle} description={labels.emptyDescription} />
        ) : (
          <div className="flex flex-col gap-2">
            <div className="flex min-h-7 items-center gap-1.5">
              <SparklesIcon aria-hidden className="size-4 shrink-0 text-icon" />
              {versions.length === 1 ? (
                <span className="text-[13px] text-muted-foreground">{labels.suggestion}</span>
              ) : (
                <div role="group" aria-label={labels.versions} className="-my-1 flex min-w-0 flex-1 gap-1 overflow-x-auto py-1 [scrollbar-width:none]">
                  {versions.map((version, index) => (
                    <Button
                      key={index}
                      type="button"
                      variant={index === at ? "soft" : "ghost"}
                      size="xs"
                      data-version=""
                      aria-pressed={index === at}
                      disabled={busy || editing || applied}
                      onClick={() => setState({ ...state, at: index })}
                      className="max-w-40 shrink-0"
                    >
                      <span className="truncate">{nameOf(version)}</span>
                    </Button>
                  ))}
                </div>
              )}
              {!editing && !applied && !loading && (
                <Button type="button" variant="ghost" size="icon-xs" className="ml-auto" data-focus="edit" aria-label={labels.edit} disabled={busy} onClick={() => setTyped(textOf(parts))}>
                  <PencilIcon data-anim="wiggle" />
                </Button>
              )}
            </div>

            {editing ? (
              <div className="flex flex-col gap-2">
                <Textarea
                  autoFocus
                  onFocus={(event) => event.target.setSelectionRange(event.target.value.length, event.target.value.length)}
                  aria-label={labels.editField}
                  value={typed}
                  onChange={(event) => setTyped(event.target.value)}
                  className="min-h-32 leading-6 md:text-[15px]"
                />
                <div className="flex justify-end gap-2">
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => {
                      setTyped(null)
                      focusOn("edit")
                    }}
                  >
                    {labels.cancelEdit}
                  </Button>
                  <Button type="button" variant="outline" size="sm" disabled={!typed.trim()} onClick={finishEdit}>
                    {labels.finishEdit}
                  </Button>
                </div>
              </div>
            ) : loading || refining ? (
              <div className="flex min-h-21 flex-col gap-3 pt-1.5">
                <Skeleton className="h-3.5" />
                <Skeleton className="h-3.5 w-11/12" />
                <Skeleton className="h-3.5 w-3/5" />
              </div>
            ) : (
              <p
                key={at}
                data-focus="text"
                tabIndex={-1}
                className="min-h-21 animate-in text-base leading-7 text-pretty break-words whitespace-pre-line duration-200 outline-none fade-in-0 motion-reduce:animate-none"
              >
                {parts.length === 0 && <span className="text-sm text-muted-foreground">{labels.noText}</span>}
                {parts.map((part, index) => {
                  const number = reasons.findIndex((reason) => reason.id === part.because) + 1
                  return (
                    <span
                      key={index}
                      {...point(part.because)}
                      className={cn(
                        "rounded-sm box-decoration-clone py-0.5 transition-colors duration-100",
                        part.because && pointed === part.because && "bg-info-subtle",
                        part.unsure && "bg-warning-subtle underline decoration-warning-subtle-foreground/60 decoration-dotted underline-offset-4"
                      )}
                    >
                      {part.unsure && <span className="sr-only">{labels.flagged} </span>}
                      {part.text}
                      {number > 0 && (
                        <>
                          <sup aria-hidden className="ml-0.5 text-[11px] font-medium text-info-subtle-foreground">
                            {number}
                          </sup>
                          <span className="sr-only"> {labels.reason(number)}</span>
                        </>
                      )}
                    </span>
                  )
                })}
              </p>
            )}

            {doubt >= 0 && !refining && !editing && !loading && (
              <div className="flex flex-wrap items-center gap-x-2 gap-y-1.5 rounded-lg bg-warning-subtle py-1.5 pr-1.5 pl-3 text-[13px] text-warning-subtle-foreground">
                <TriangleAlertIcon aria-hidden className="size-4 shrink-0" />
                <span id={`${id}-doubt`} className="min-w-0 flex-1 basis-48 py-0.5">
                  {parts[doubt].unsure}
                </span>
                <span className="ml-auto flex items-center gap-1">
                  <Button type="button" variant="ghost" size="xs" data-focus="doubt" aria-describedby={`${id}-doubt`} disabled={busy} onClick={() => settle(false)}>
                    {labels.drop}
                  </Button>
                  <Button type="button" variant="outline" size="xs" aria-describedby={`${id}-doubt`} disabled={busy} onClick={() => settle(true)}>
                    {labels.keep}
                  </Button>
                </span>
              </div>
            )}
          </div>
        )}

        {reasons.length > 0 && (
          <div className="flex flex-col gap-1">
            <h4 className="text-[13px] text-muted-foreground">{labels.reasons}</h4>
            <ol className="-mx-2 flex flex-col">
              {reasons.map((reason, index) => (
                <li
                  key={reason.id}
                  {...point(reason.id)}
                  onFocus={() => setPointed(reason.id)}
                  onBlur={() => setPointed(null)}
                  className={cn("flex items-center gap-3 rounded-lg px-2 py-1.5 transition-colors duration-100", pointed === reason.id && "bg-info-subtle")}
                >
                  <span aria-hidden className="w-3 text-center text-[13px] font-medium text-info-subtle-foreground tabular-nums">
                    {index + 1}
                  </span>
                  <span className="flex min-w-0 flex-1 flex-col">
                    <span className="text-sm">{reason.title}</span>
                    {reason.source && <span className={cn("text-[13px] text-muted-foreground", pointed === reason.id && "text-info-subtle-foreground")}>{reason.source}</span>}
                  </span>
                  {reason.onOpen && (
                    <Button type="button" variant="link" size="sm" className="min-h-6" aria-label={`${reason.openLabel ?? labels.open}: ${reason.title}`} onClick={reason.onOpen}>
                      {reason.openLabel ?? labels.open}
                    </Button>
                  )}
                </li>
              ))}
            </ol>
          </div>
        )}

        {failure && (
          <Banner
            status="danger"
            title={labels[`${failure.task.kind}Error`]}
            actions={
              <Button type="button" variant="outline" size="sm" disabled={editing} onClick={() => run(failure.task)}>
                <RotateCwIcon data-icon="inline-start" data-anim="spin" />
                {labels.retry}
              </Button>
            }
          >
            {failure.message}
          </Banner>
        )}
      </div>

      {/* Always in the page, so it is announced when it is filled in. */}
      <span role="status" className="sr-only">
        {loading || refining ? labels.writing : applied ? labels.applied : news}
      </span>

      {applied ? (
        <footer data-focus="applied" tabIndex={-1} className="flex min-h-16 items-center justify-between gap-3 border-t px-4 outline-none @md:px-5">
          <span className="flex items-center gap-2 text-sm font-medium">
            <CheckIcon aria-hidden className="size-4 text-success" />
            {labels.applied}
          </span>
          {onUndo && (
            <Button type="button" variant="outline" data-focus="undo" loading={task?.kind === "undo"} onClick={() => run({ kind: "undo" })}>
              {labels.undo}
            </Button>
          )}
        </footer>
      ) : (
        <footer className="flex flex-col gap-4 rounded-b-xl border-t bg-muted/40 px-4 py-4 @md:px-5">
          {onRefine && ready && (
            // Not a form: the card may sit inside the app's own, and forms cannot be nested.
            <div role="group" aria-label={labels.request} className="flex flex-col gap-2.5">
              <InputGroup>
                <InputGroupInput
                  aria-label={labels.request}
                  placeholder={labels.request}
                  autoComplete="off"
                  value={note}
                  readOnly={busy || editing}
                  onChange={(event) => setNote(event.target.value)}
                  onKeyDown={(event) => {
                    if (event.key !== "Enter" || event.nativeEvent.isComposing) return
                    event.preventDefault()
                    ask()
                  }}
                />
                <InputGroupAddon align="inline-end">
                  {/* One button for both, so the keyboard stays on it. The second half of a double click must not stop what the first one started. */}
                  <InputGroupButton
                    type="button"
                    size={refining ? "xs" : "icon-xs"}
                    data-focus="send"
                    aria-label={refining ? undefined : labels.send}
                    disabled={!refining && (busy || editing)}
                    onClick={(event) => (refining ? event.detail < 2 && stop() : ask())}
                  >
                    {refining ? (
                      <>
                        <SquareIcon className="fill-current" />
                        {labels.stop}
                      </>
                    ) : (
                      <ArrowUpIcon />
                    )}
                  </InputGroupButton>
                </InputGroupAddon>
              </InputGroup>
              {requests.length > 0 && (
                <div className="flex flex-wrap gap-2">
                  {requests.map((request) => (
                    <Button key={request} type="button" variant="outline" size="xs" disabled={busy || editing} onClick={() => run({ kind: "refine", request })}>
                      {request}
                    </Button>
                  ))}
                </div>
              )}
            </div>
          )}
          <div className="flex flex-wrap items-center justify-end gap-2">
            {doubt >= 0 && ready && <span className="mr-auto text-[13px] text-muted-foreground @max-md:w-full">{labels.checkFirst}</span>}
            {onDismiss && (
              <Button type="button" variant="ghost" data-focus="dismiss" loading={task?.kind === "dismiss"} disabled={busy && task?.kind !== "dismiss"} onClick={() => run({ kind: "dismiss" })}>
                {labels.dismiss}
              </Button>
            )}
            <Button
              type="button"
              data-focus="apply"
              loading={task?.kind === "apply"}
              disabled={!ready || editing || doubt >= 0 || parts.length === 0 || (busy && task?.kind !== "apply")}
              onClick={() => run({ kind: "apply" })}
            >
              {labels.apply}
            </Button>
          </div>
        </footer>
      )}
    </section>
  )
}

export { AiProposal, type AiProposalLabels, type AiProposalPart, type AiProposalProps, type AiProposalReason, type AiProposalRequest }
