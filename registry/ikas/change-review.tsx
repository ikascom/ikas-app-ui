"use client"

import * as React from "react"
import { ArrowRightIcon, CheckIcon, ListChecksIcon, OctagonAlertIcon, PencilIcon, TriangleAlertIcon, Undo2Icon } from "lucide-react"

import { cn } from "@/lib/utils"
import { formatCount, formatMoney as defaultFormatMoney } from "@/lib/store-format"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import { Textarea } from "@/components/ui/textarea"
import { Banner } from "@/components/ikas/banner"
import { EmptyState } from "@/components/ikas/empty-state"
import { MediaThumb } from "@/components/ikas/media-thumb"
import { ProgressBar } from "@/components/ikas/progress-bar"
import { SegmentedControl } from "@/components/ikas/segmented-control"

type ChangeBase = {
  /** Unique in the list. One product can have several changes. */
  id: string
  /** The record that changes, usually a product name. */
  title: string
  /** What changes, e.g. "Satış fiyatı". */
  field: string
  /** Image URL of the record. */
  image?: string | null
  /** Icon or element shown when there is no image. */
  media?: React.ReactNode
  /** Why the merchant should look twice. Changes with a warning start unticked. */
  warning?: string
}

/** One new value for one field of one record. A price is null when there is none. */
type Change = ChangeBase & ({ kind: "money"; before: number | null; after: number | null } | { kind: "text"; before: string; after: string })

/** A change that could not be written. `message` is shown under it, so say what to fix. */
type ChangeFailure = { id: string; message?: string }

type ChangeReviewLabels = {
  filter: string
  filterAll: string
  filterWarned: string
  filterFailed: string
  /** Shown instead of the filter when no change needs attention. */
  count: (count: number) => string
  selectAll: string
  selectNone: string
  /** Name of a change's checkbox. */
  pick: (title: string, field: string) => string
  edit: (title: string, field: string) => string
  finishEdit: string
  /** Read out before the values. */
  before: string
  after: string
  /** Stands in for a price that is null. */
  noValue: string
  applied: string
  /** Under a change that failed without a message. */
  failed: string
  /** `undoable` is false when there is no `onUndo`. */
  selected: (picked: number, total: number, undoable: boolean) => string
  /** The apply button. */
  apply: (count: number) => string
  applying: string
  retry: (count: number) => string
  /** After applying. `failed` is 0 when all of them went through. */
  result: (applied: number, failed: number) => string
  undo: string
  applyError: string
  applyErrorDescription: string
  undoError: string
  undoErrorDescription: string
  emptyTitle: string
  emptyDescription: string
}

const defaultLabels: ChangeReviewLabels = {
  filter: "Değişiklikleri süz",
  filterAll: "Tümü",
  filterWarned: "Dikkat isteyen",
  filterFailed: "Uygulanamayan",
  count: (count) => `${formatCount(count)} değişiklik`,
  selectAll: "Tümünü seç",
  selectNone: "Seçimi kaldır",
  pick: (title, field) => `${title}: ${field} değişikliğini uygula`,
  edit: (title, field) => `${title}: ${field}, yeni metni düzenle`,
  finishEdit: "Düzenlemeyi bitir",
  before: "Eski değer",
  after: "Yeni değer",
  noValue: "Yok",
  applied: "Uygulandı",
  failed: "Bu değişiklik uygulanamadı.",
  selected: (picked, total, undoable) => `${formatCount(picked)} / ${formatCount(total)} seçili.${undoable ? " Uyguladıktan sonra geri alabilirsiniz." : ""}`,
  apply: (count) => (count === 0 ? "Değişiklik seçin" : `${formatCount(count)} değişikliği uygula`),
  applying: "Uygulanıyor",
  retry: (count) => `${formatCount(count)} değişikliği tekrar dene`,
  result: (applied, failed) => {
    if (failed === 0) return `${formatCount(applied)} değişiklik uygulandı`
    return applied === 0 ? `${formatCount(failed)} değişiklik uygulanamadı` : `${formatCount(applied)} uygulandı, ${formatCount(failed)} uygulanamadı`
  },
  undo: "Geri al",
  applyError: "Değişiklikler uygulanamadı",
  applyErrorDescription: "Bağlantınızı kontrol edip tekrar deneyin.",
  undoError: "Geri alınamadı",
  undoErrorDescription: "Yeni değerler duruyor. Tekrar deneyin.",
  emptyTitle: "İncelenecek değişiklik yok",
  emptyDescription: "Yeni bir değişiklik hazırlandığında burada görünür.",
}

/** Above this many word pairs the comparison is not worth its cost; the texts show as replaced. */
const MAX_PAIRS = 1_000_000

type DiffPart = { type: "same" | "removed" | "added"; text: string }

/** Word-level diff (longest common subsequence). Fine for titles and descriptions, not for whole pages. */
function diffWords(before: string, after: string) {
  const [a, b] = [before.split(/\s+/).filter(Boolean), after.split(/\s+/).filter(Boolean)]
  const parts: DiffPart[] = []
  const push = (type: DiffPart["type"], word: string) => {
    const last = parts[parts.length - 1]
    if (last?.type === type) last.text += ` ${word}`
    else parts.push({ type, text: word })
  }
  if (a.length * b.length > MAX_PAIRS) {
    a.forEach((word) => push("removed", word))
    b.forEach((word) => push("added", word))
    return parts
  }

  const table = Array.from({ length: a.length + 1 }, () => new Array<number>(b.length + 1).fill(0))
  for (let i = a.length - 1; i >= 0; i--)
    for (let j = b.length - 1; j >= 0; j--) table[i][j] = a[i] === b[j] ? table[i + 1][j + 1] + 1 : Math.max(table[i + 1][j], table[i][j + 1])

  let [i, j] = [0, 0]
  while (i < a.length || j < b.length) {
    if (i < a.length && j < b.length && a[i] === b[j]) {
      push("same", a[i])
      i++
      j++
    } else if (i < a.length && (j === b.length || table[i + 1][j] >= table[i][j + 1])) push("removed", a[i++])
    else push("added", b[j++])
  }
  return parts
}

type TextDiffProps = Omit<React.ComponentProps<"p">, "children"> & {
  /** The old text. */
  before: string
  /** The new text. */
  after: string
  /** Read out before a removed part. */
  removedLabel?: string
  /** Read out before an added part. */
  addedLabel?: string
  /** Shown when only spaces or line breaks differ, which no word can show. */
  spacingLabel?: string
}

/** Two versions of a text in one paragraph: removed words struck through, added words marked. */
function TextDiff({ before, after, removedLabel = "Çıkarılan:", addedLabel = "Eklenen:", spacingLabel = "Yalnız boşluklar ve satır sonları değişti.", className, ...props }: TextDiffProps) {
  const parts = React.useMemo(() => diffWords(before, after), [before, after])
  return (
    <p data-slot="text-diff" className={cn("text-[13px] leading-5.5 break-words", className)} {...props}>
      {parts.map((part, index) => (
        <React.Fragment key={index}>
          {part.type === "same" && part.text}
          {part.type === "removed" && (
            <del className="rounded-sm bg-danger-subtle px-0.5 text-danger-subtle-foreground">
              <span className="sr-only">{removedLabel} </span>
              {part.text}
            </del>
          )}
          {part.type === "added" && (
            <ins className="rounded-sm bg-success-subtle px-0.5 text-success-subtle-foreground decoration-success/50 underline-offset-3">
              <span className="sr-only">{addedLabel} </span>
              {part.text}
            </ins>
          )}{" "}
        </React.Fragment>
      ))}
      {before !== after && parts.every((part) => part.type === "same") && <em className="text-muted-foreground not-italic">{spacingLabel}</em>}
    </p>
  )
}

type ChangeReviewProps = Omit<React.ComponentProps<"div">, "children"> & {
  /** What would change. For a new set of changes give the component a new `key`. */
  changes: Change[]
  /**
   * Writes the ticked changes, with the texts as the merchant edited them. Report progress as the number
   * of finished changes. Resolve with the ones that failed: they show their message and can be tried
   * again, the rest counts as applied. A rejection means the outcome is unknown: the same changes are
   * offered again, so writing one twice must be safe.
   */
  onApply: (changes: Change[], onProgress: (done: number) => void) => Promise<ChangeFailure[] | void>
  /**
   * Puts back the `before` values of the applied changes. Return the promise: the button waits for it and
   * a rejection is shown. Without this prop there is no undo button and no text that promises one.
   */
  onUndo?: (applied: Change[]) => unknown
  /** Writes prices. Turkish lira by default. */
  formatMoney?: (value: number) => string
  /** Replaces the Turkish texts. Pass only the ones you change. */
  labels?: Partial<ChangeReviewLabels>
}

type Filter = "all" | "warned" | "failed"

/** Nothing is written until the merchant has seen it: old and new per item, then apply, then a way back. */
function ChangeReview({ changes, onApply, onUndo, formatMoney = defaultFormatMoney, labels: labelsProp, className, ref, ...props }: ChangeReviewProps) {
  const labels = { ...defaultLabels, ...labelsProp }
  const id = React.useId()
  const [texts, setTexts] = React.useState<Record<string, string>>({})
  const [editing, setEditing] = React.useState<string | null>(null)
  const [picked, setPicked] = React.useState(() => changes.filter((change) => !change.warning).map((change) => change.id))
  const [filter, setFilter] = React.useState<Filter>("all")
  const [phase, setPhase] = React.useState<"review" | "applying" | "undoing">("review")
  /** Finished changes of the running batch; null until the app reports a number. */
  const [progress, setProgress] = React.useState<{ done: number | null; total: number }>({ done: null, total: 0 })
  /** Applied changes as they were written, so undo gets exactly those. */
  const [applied, setApplied] = React.useState<Record<string, Change>>({})
  const [failures, setFailures] = React.useState<Record<string, string>>({})
  const [error, setError] = React.useState<{ during: "apply" | "undo"; description: string } | null>(null)
  const run = React.useRef(0)
  const busy = React.useRef(false)
  const rootRef = React.useRef<HTMLDivElement>(null)
  React.useImperativeHandle(ref, () => rootRef.current as HTMLDivElement)
  const footerRef = React.useRef<HTMLDivElement>(null)

  const current = changes.map((change) => (change.kind === "text" && texts[change.id] !== undefined ? { ...change, after: texts[change.id] } : change))
  const open = current.filter((change) => !applied[change.id])
  const pending = open.filter((change) => picked.includes(change.id))
  const failed = open.filter((change) => failures[change.id] !== undefined)
  const warned = current.filter((change) => change.warning)
  const appliedCount = current.length - open.length
  const locked = phase !== "review"
  const result = phase === "review" && (appliedCount > 0 || failed.length > 0) ? labels.result(appliedCount, failed.length) : ""
  const retrying = error?.during === "apply" || pending.every((change) => failures[change.id] !== undefined)

  // A filter whose last row is gone falls back to the whole list.
  const lists: Record<Filter, Change[]> = { all: current, warned, failed }
  const activeFilter = lists[filter].length > 0 ? filter : "all"
  const allPicked = open.length > 0 && pending.length === open.length

  function fail(during: "apply" | "undo", reason: unknown, description: string) {
    setError({ during, description: reason instanceof Error && reason.message ? reason.message : description })
  }

  async function apply() {
    if (busy.current || pending.length === 0) return
    busy.current = true
    const batch = pending
    const batchRun = ++run.current
    setEditing(null)
    setError(null)
    setFailures({})
    setProgress({ done: null, total: batch.length })
    setPhase("applying")
    // The button goes away with the click; keep the keyboard next to what replaces it.
    footerRef.current?.focus({ preventScroll: true })
    try {
      const rejected = (await onApply(batch, (done) => run.current === batchRun && setProgress({ done, total: batch.length }))) ?? []
      const messages: Record<string, string> = {}
      for (const failure of rejected) if (batch.some((change) => change.id === failure.id)) messages[failure.id] = failure.message || labels.failed
      const written = batch.filter((change) => messages[change.id] === undefined)
      setFailures(messages)
      setApplied((before) => ({ ...before, ...Object.fromEntries(written.map((change) => [change.id, change])) }))
    } catch (reason) {
      fail("apply", reason, labels.applyErrorDescription)
    }
    // Late progress reports of this batch no longer count.
    run.current++
    busy.current = false
    setPhase("review")
  }

  async function undo() {
    if (busy.current) return
    busy.current = true
    setError(null)
    setPhase("undoing")
    footerRef.current?.focus({ preventScroll: true })
    try {
      await onUndo?.(Object.values(applied))
      setApplied({})
      setFailures({})
    } catch (reason) {
      fail("undo", reason, labels.undoErrorDescription)
    }
    busy.current = false
    setPhase("review")
  }

  function finishEdit(changeId: string) {
    setEditing(null)
    // The edit button comes back with the next render.
    requestAnimationFrame(() => rootRef.current?.querySelector<HTMLElement>(`[data-edit="${CSS.escape(changeId)}"]`)?.focus())
  }

  if (changes.length === 0)
    return (
      <div data-slot="change-review" className={cn("rounded-lg border", className)} {...props}>
        <EmptyState size="section" media={<ListChecksIcon />} title={labels.emptyTitle} description={labels.emptyDescription} />
      </div>
    )

  return (
    <div ref={rootRef} data-slot="change-review" className={cn("@container flex min-w-0 flex-col", className)} {...props}>
      <div className="flex min-h-8 flex-wrap items-center justify-between gap-2 pb-3">
        {warned.length > 0 || failed.length > 0 ? (
          <SegmentedControl
            size="sm"
            mode="radio"
            aria-label={labels.filter}
            value={activeFilter}
            onValueChange={setFilter}
            options={[
              { value: "all", label: labels.filterAll, badge: current.length },
              ...(warned.length > 0 ? [{ value: "warned" as const, label: labels.filterWarned, badge: warned.length }] : []),
              ...(failed.length > 0 ? [{ value: "failed" as const, label: labels.filterFailed, badge: failed.length }] : []),
            ]}
          />
        ) : (
          <span className="text-sm font-medium">{labels.count(current.length)}</span>
        )}
        <Button
          type="button"
          variant="ghost"
          size="sm"
          className="ml-auto @max-sm:px-2"
          disabled={locked || open.length === 0}
          onClick={() => setPicked(allPicked ? [] : open.map((change) => change.id))}
        >
          {allPicked ? labels.selectNone : labels.selectAll}
        </Button>
      </div>

      <ul aria-busy={locked || undefined} className="divide-y rounded-lg border">
        {lists[activeFilter].map((change) => {
          const written = applied[change.id] !== undefined
          const on = written || picked.includes(change.id)
          const failure = failures[change.id]
          const noteId = `${id}-${change.id}-note`
          const note = failure !== undefined || change.warning !== undefined
          return (
            <li key={change.id} className="flex items-start gap-3 px-3 py-3">
              <Checkbox
                aria-label={labels.pick(change.title, change.field)}
                aria-describedby={note ? noteId : undefined}
                aria-invalid={failure !== undefined || undefined}
                className="mt-2.5"
                checked={on}
                disabled={locked || written}
                onCheckedChange={() => setPicked(on ? picked.filter((pickedId) => pickedId !== change.id) : [...picked, change.id])}
              />
              <MediaThumb src={change.image}>{change.media}</MediaThumb>
              <div className="flex min-w-0 flex-1 flex-col gap-1">
                <div className="flex min-h-5 items-center justify-between gap-x-3 @max-sm:flex-col @max-sm:items-start">
                  <span className="max-w-full min-w-0 truncate text-sm font-medium">{change.title}</span>
                  <span className="flex shrink-0 items-center gap-2 text-[13px] text-muted-foreground">
                    {written && (
                      <Badge size="sm" status="success">
                        {labels.applied}
                      </Badge>
                    )}
                    {change.field}
                  </span>
                </div>
                {change.kind === "money" ? (
                  <MoneyChange before={change.before} after={change.after} muted={!on} warned={Boolean(change.warning)} formatMoney={formatMoney} labels={labels} />
                ) : editing === change.id ? (
                  <div className="flex flex-col items-end gap-2">
                    <Textarea
                      autoFocus
                      onFocus={(event) => event.target.setSelectionRange(event.target.value.length, event.target.value.length)}
                      aria-label={labels.edit(change.title, change.field)}
                      value={change.after}
                      onChange={(event) => setTexts({ ...texts, [change.id]: event.target.value })}
                      rows={3}
                    />
                    <Button type="button" size="xs" variant="outline" onClick={() => finishEdit(change.id)}>
                      {labels.finishEdit}
                    </Button>
                  </div>
                ) : (
                  <div className="flex items-start gap-2">
                    <TextDiff className="min-w-0 flex-1" before={change.before} after={change.after} />
                    {!written && (
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon-xs"
                        disabled={locked}
                        aria-label={labels.edit(change.title, change.field)}
                        data-edit={change.id}
                        onClick={() => setEditing(change.id)}
                      >
                        <PencilIcon data-anim="wiggle" />
                      </Button>
                    )}
                  </div>
                )}
                {note && (
                  <div id={noteId} className="flex flex-col gap-1 text-[13px] [&_svg]:mt-0.75 [&_svg]:size-3.5 [&_svg]:shrink-0">
                    {change.warning && (
                      <p className="flex items-start gap-1.5 text-warning-subtle-foreground">
                        <TriangleAlertIcon aria-hidden />
                        {change.warning}
                      </p>
                    )}
                    {failure !== undefined && (
                      <p className="flex items-start gap-1.5 text-danger-subtle-foreground">
                        <OctagonAlertIcon aria-hidden />
                        {failure}
                      </p>
                    )}
                  </div>
                )}
              </div>
            </li>
          )
        })}
      </ul>

      {error && (
        <Banner status="danger" title={error.during === "apply" ? labels.applyError : labels.undoError} className="mt-3">
          {error.description}
        </Banner>
      )}

      {/* Always in the page, so the result is announced when it is filled in. */}
      <span role="status" className="sr-only">
        {result}
      </span>
      <div
        ref={footerRef}
        tabIndex={-1}
        className="flex min-h-14 items-center justify-between gap-x-4 gap-y-3 pt-3 outline-none @max-md:flex-col @max-md:items-stretch"
      >
        {phase === "applying" ? (
          <ProgressBar
            className="w-full"
            label={labels.applying}
            value={progress.done ?? 0}
            max={progress.total}
            indeterminate={progress.done === null}
            valueFormat={(value, max) => `${Math.round(value)} / ${max}`}
          />
        ) : (
          <>
            {appliedCount > 0 || failed.length > 0 ? (
              <span className="flex items-center gap-2 text-sm font-medium">
                {failed.length > 0 ? <OctagonAlertIcon aria-hidden className="size-4 shrink-0 text-danger" /> : <CheckIcon aria-hidden className="size-4 shrink-0 text-success" />}
                {labels.result(appliedCount, failed.length)}
              </span>
            ) : (
              <span aria-live="polite" className="text-[13px] text-muted-foreground">
                {labels.selected(pending.length, changes.length, Boolean(onUndo))}
              </span>
            )}
            <div className="flex shrink-0 items-center gap-2 @max-md:flex-wrap @max-md:justify-end">
              {appliedCount > 0 && onUndo && (
                <Button type="button" variant="outline" loading={phase === "undoing"} onClick={undo}>
                  <Undo2Icon data-icon="inline-start" />
                  {labels.undo}
                </Button>
              )}
              {(appliedCount === 0 || pending.length > 0) && (
                <Button type="button" disabled={locked || pending.length === 0} onClick={apply}>
                  {pending.length > 0 && retrying ? labels.retry(pending.length) : labels.apply(pending.length)}
                </Button>
              )}
            </div>
          </>
        )}
      </div>
    </div>
  )
}

type MoneyChangeProps = {
  before: number | null
  after: number | null
  /** Not ticked: the new value steps back. */
  muted: boolean
  warned: boolean
  formatMoney: (value: number) => string
  labels: ChangeReviewLabels
}

function MoneyChange({ before, after, muted, warned, formatMoney, labels }: MoneyChangeProps) {
  const write = (value: number | null) => (value === null ? labels.noValue : formatMoney(value))
  // No percentage from nothing, to nothing, or for the same price.
  const change = before && after !== null && after !== before ? (after / before - 1) * 100 : null
  return (
    <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm tabular-nums">
      <span className={cn("text-muted-foreground", before !== null && "line-through")}>
        <span className="sr-only">{labels.before} </span>
        {write(before)}
      </span>
      <ArrowRightIcon aria-hidden className="size-3.5 text-icon" />
      <span className={cn("font-medium", muted && "text-muted-foreground")}>
        <span className="sr-only">{labels.after} </span>
        {write(after)}
      </span>
      {change !== null && (
        <Badge size="sm" status={warned ? "warning" : "neutral"}>
          {change > 0 ? "+" : "−"}%{new Intl.NumberFormat("tr-TR", { maximumFractionDigits: Math.abs(change) < 1 ? 1 : 0 }).format(Math.abs(change))}
        </Badge>
      )}
    </div>
  )
}

export { ChangeReview, TextDiff, type Change, type ChangeFailure, type ChangeReviewLabels, type ChangeReviewProps, type TextDiffProps }
