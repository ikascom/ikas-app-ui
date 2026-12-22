"use client"

import * as React from "react"
import { PlusIcon, TriangleAlertIcon, Undo2Icon, XIcon } from "lucide-react"

import { cn } from "@/lib/utils"
import { foldText, formatCount } from "@/lib/store-format"
import { Button } from "@/components/ui/button"
import { EmptyState } from "@/components/ikas/empty-state"
import { SegmentedControl } from "@/components/ikas/segmented-control"

/** A size chart. `values[row][column]` belongs to `sizes[row]` and `measures[column]`. */
type MeasureTable = {
  /** Rows, smallest first. */
  sizes: string[]
  /** Columns, e.g. "Göğüs". */
  measures: string[]
  /** Always in centimetres, whatever unit is on screen. An empty cell is null. */
  values: (number | null)[][]
}

type MeasureUnit = "cm" | "in"

type MeasureGridLabels = {
  hint: string
  unit: string
  cm: string
  inch: string
  /** Header of the first column. */
  size: string
  /** Name of a size's own input. `row` counts from 1. */
  sizeName: (row: number) => string
  /** Name of a cell. */
  cell: (size: string, measure: string) => string
  addSize: string
  removeSize: (size: string) => string
  /** Name of an added size when the next one can't be guessed. */
  newSize: (number: number) => string
  /** A value below the same measure of the size before it. */
  smaller: (size: string, measure: string) => string
  /** Added to the first problem while there are more. */
  more: (count: number) => string
  unnamed: string
  duplicate: (size: string) => string
  blank: (count: number) => string
  complete: string
  /** After a block is pasted. `unread` cells held no measure, `outside` ones did not fit the table. Both kept what was there. */
  pasted: (count: number, unread: number, outside: number) => string
  removed: (size: string) => string
  undo: string
  emptyTitle: string
  emptyDescription: string
}

const defaultLabels: MeasureGridLabels = {
  hint: "Tablodan kopyaladığınız bloğu ilk hücreye yapıştırabilirsiniz.",
  unit: "Birim",
  cm: "cm",
  inch: "inç",
  size: "Beden",
  sizeName: (row) => `${row}. bedenin adı`,
  cell: (size, measure) => `${size}, ${measure}`,
  addSize: "Beden ekle",
  removeSize: (size) => `${size} bedenini kaldır`,
  newSize: (number) => `Beden ${number}`,
  smaller: (size, measure) => `${size} bedeninin ${measure.toLocaleLowerCase("tr")} ölçüsü bir küçüğünden az`,
  more: (count) => `, ${formatCount(count)} uyarı daha`,
  unnamed: "Adı boş bir beden var",
  duplicate: (size) => `${size} bedeni iki kez yazılmış`,
  blank: (count) => `${formatCount(count)} hücre boş, mağazada çizgi olarak görünür`,
  complete: "Tablo tamam",
  pasted: (count, unread, outside) =>
    [`${formatCount(count)} hücre yapıştırıldı`, unread > 0 && `${formatCount(unread)} hücrede ölçü bulunamadı`, outside > 0 && `${formatCount(outside)} hücre tabloya sığmadı`].filter(Boolean).join(", "),
  removed: (size) => `${size} bedeni kaldırıldı`,
  undo: "Geri al",
  emptyTitle: "Henüz beden yok",
  emptyDescription: "Bedenleri ekleyip ölçüleri hücre hücre yazın.",
}

const INCH = 2.54
/** Four decimals hold any inch value with two decimals exactly, so 40,25 inç comes back as 40,25. */
const toCm = (value: number, unit: MeasureUnit) => Math.round((unit === "cm" ? value : value * INCH) * 1e4) / 1e4

/** One decimal on screen, two when that is exactly what was typed. Only the text is rounded, never the stored value. */
function showMeasure(cm: number | null, unit: MeasureUnit) {
  if (cm === null) return ""
  const value = unit === "cm" ? cm : cm / INCH
  const exact = Math.abs(value * 100 - Math.round(value * 100)) < 1e-4
  return value.toLocaleString("tr-TR", { maximumFractionDigits: exact ? 2 : 1, useGrouping: false })
}

/** What a cell may hold while it is typed in: digits and one decimal sign. */
const isTyping = (text: string) => /^\s*\d*[.,]?\d*\s*$/.test(text)

/** Centimetres, null for an empty cell or a dash, undefined when the text is no measure ("104-108", "Göğüs"). */
function readMeasure(text: string, unit: MeasureUnit): number | null | undefined {
  const clean = text.trim().replace(/\s*(cm|in|inç|inch|"|”)$/i, "")
  if (/^[-–—]?$/.test(clean)) return null
  if (!/^\d+([.,]\d*)?$|^[.,]\d+$/.test(clean)) return undefined
  const value = Number(clean.replace(",", "."))
  return value > 0 ? toCm(value, unit) : null
}

const letterSizes = ["XXS", "XS", "S", "M", "L", "XL", "XXL", "3XL", "4XL", "5XL"]

/** The size that comes after the last one: XL after L, 42 after 38 and 40. Null when there is no telling. */
function guessNextSize(sizes: string[]) {
  const last = sizes[sizes.length - 1] ?? ""
  const before = sizes[sizes.length - 2] ?? ""
  let next: string | undefined
  if (letterSizes.includes(last)) next = letterSizes[letterSizes.indexOf(last) + 1]
  else if (/^\d+$/.test(last)) next = String(Number(last) + (/^\d+$/.test(before) && Number(last) > Number(before) ? Number(last) - Number(before) : 1))
  return next && !sizes.includes(next) ? next : null
}

/**
 * A block copied from a spreadsheet, without the headers that came along: a first row or column that holds names,
 * not measures. Sizes such as 36 and 38 look like measures, so they are also known by what the table says.
 */
function readBlock(text: string, unit: MeasureUnit, { sizes, measures }: MeasureTable, row: number) {
  const same = (a = "", b = "") => foldText(a.trim()) === foldText(b.trim())
  let raw = text.replace(/\r\n?/g, "\n").replace(/\n+$/, "").split("\n").map((line) => line.split("\t"))
  const names = (cells: string[]) => cells.some((cell) => readMeasure(cell, unit) === undefined) && cells.every((cell) => typeof readMeasure(cell, unit) !== "number")
  let corner: string | undefined
  if (raw.length > 1 && names(raw[0])) {
    corner = raw[0][0]
    raw = raw.slice(1)
  }
  if (raw[0].length > 1) {
    const first = raw.map((line) => line[0])
    const areSizes = first.every((cell, index) => sizes[row + index] !== undefined && same(cell, sizes[row + index]))
    const cornerIsNoMeasure = corner !== undefined && !measures.some((measure) => same(measure, corner))
    if (names(first) || areSizes || cornerIsNoMeasure) raw = raw.map((line) => line.slice(1))
  }
  return raw.map((line) => line.map((cell) => readMeasure(cell, unit)))
}

type MeasureGridProps = Omit<React.ComponentProps<"div">, "children" | "defaultValue"> & {
  /** Sizes, measures and values in centimetres. */
  value: MeasureTable
  /** Called on every edit with the whole table. */
  onValueChange: (value: MeasureTable) => void
  /** Unit shown first. The merchant can switch; the stored values stay in centimetres. */
  defaultUnit?: MeasureUnit
  /** Turn off when the sizes come from the product's variants: names can't be edited, rows can't be added or removed. */
  editableSizes?: boolean
  /** Replaces the built-in Turkish texts. */
  labels?: Partial<MeasureGridLabels>
}

/** A size chart typed like a spreadsheet: arrows and Enter move, a block copied from a spreadsheet lands in place. */
function MeasureGrid({ value, onValueChange, defaultUnit = "cm", editableSizes = true, labels: labelsProp, className, ...props }: MeasureGridProps) {
  const labels = { ...defaultLabels, ...labelsProp }
  const { sizes, measures } = value
  const id = React.useId()
  const [unit, setUnit] = React.useState<MeasureUnit>(defaultUnit)
  // The cell being typed in keeps its raw text, so "10," is not rounded away.
  const [draft, setDraft] = React.useState<{ row: number; column: number; text: string } | null>(null)
  const [change, setChange] = React.useState<{ text: string; before: MeasureTable; after: MeasureTable } | null>(null)
  // Any later edit replaces the value, and with it the chance to undo.
  // Compared by content: a form library may hand back a copy.
  const notice = change && (change.after === value || JSON.stringify(change.after) === JSON.stringify(value)) ? change : null
  const root = React.useRef<HTMLDivElement>(null)
  const focusNext = React.useRef<string | null>(null)

  React.useEffect(() => {
    if (!focusNext.current) return
    root.current?.querySelector<HTMLElement>(`[data-focus="${focusNext.current}"]`)?.focus()
    focusNext.current = null
  }, [value])

  /** Every size has a full row, also when the app passes a short one. */
  const values = sizes.map((_, row) => measures.map((_, column) => value.values[row]?.[column] ?? null))

  const isSmaller = (row: number, column: number) => {
    const here = values[row][column]
    if (here === null) return false
    for (let above = row - 1; above >= 0; above--) {
      const before = values[above][column]
      if (before !== null) return here < before
    }
    return false
  }
  const nameProblem = (row: number) => {
    const name = foldText(sizes[row].trim())
    if (!name) return labels.unnamed
    return sizes.slice(0, row).some((other) => foldText(other.trim()) === name) ? labels.duplicate(sizes[row].trim()) : null
  }
  const problems = [
    ...sizes.flatMap((_, row) => nameProblem(row) ?? []),
    ...values.flatMap((cells, row) => cells.flatMap((_, column) => (isSmaller(row, column) ? [labels.smaller(sizes[row], measures[column])] : []))),
  ]
  const blank = values.reduce((sum, cells) => sum + cells.filter((cell) => cell === null).length, 0)

  function write(cells: { row: number; column: number; cm: number | null }[]) {
    const next = values.map((line) => [...line])
    for (const { row, column, cm } of cells) next[row][column] = cm
    const after = { ...value, values: next }
    onValueChange(after)
    return after
  }

  function onKeyDown(event: React.KeyboardEvent<HTMLInputElement>, row: number, column: number) {
    if (event.nativeEvent.isComposing || event.shiftKey || event.altKey || event.ctrlKey || event.metaKey) return
    const { selectionStart: start, selectionEnd: end, value: text } = event.currentTarget
    const whole = start === 0 && end === text.length
    const target =
      event.key === "ArrowUp" ? [row - 1, column]
      : event.key === "ArrowDown" || event.key === "Enter" ? [row + 1, column]
      : event.key === "ArrowLeft" && (whole || end === 0) ? [row, column - 1]
      : event.key === "ArrowRight" && (whole || start === text.length) ? [row, column + 1]
      : null
    // Enter in a grid moves down; it must not send the form around it.
    if (event.key === "Enter") event.preventDefault()
    const cell = target && root.current?.querySelector<HTMLInputElement>(`input[data-cell="${target[0]}:${target[1]}"]`)
    if (!cell) return
    event.preventDefault()
    cell.focus()
    cell.select()
  }

  function onPaste(event: React.ClipboardEvent, row: number, column: number) {
    const text = event.clipboardData.getData("text")
    // A plain number goes in like typing, at the caret.
    if (isTyping(text)) return
    event.preventDefault()
    const cells = readBlock(text, unit, value, row).flatMap((line, down) => line.map((cm, right) => ({ row: row + down, column: column + right, cm })))
    const inside = cells.filter((cell) => cell.row < sizes.length && cell.column < measures.length)
    const read = inside.flatMap((cell) => (cell.cm === undefined ? [] : [{ ...cell, cm: cell.cm }]))
    setDraft(null)
    const after = read.length > 0 ? write(read) : value
    setChange({ text: labels.pasted(read.length, inside.length - read.length, cells.length - inside.length), before: value, after })
  }

  function addSize() {
    let number = sizes.length + 1
    while (sizes.includes(labels.newSize(number))) number++
    focusNext.current = `cell-${sizes.length}`
    onValueChange({ ...value, sizes: [...sizes, guessNextSize(sizes) ?? labels.newSize(number)], values: [...values, measures.map(() => null)] })
  }

  function removeSize(row: number) {
    const keep = (_: unknown, index: number) => index !== row
    const after = { ...value, sizes: sizes.filter(keep), values: values.filter(keep) }
    focusNext.current = sizes.length > 1 ? `remove-${Math.min(row, sizes.length - 2)}` : "add"
    setDraft(null)
    setChange({ text: labels.removed(sizes[row]), before: value, after })
    onValueChange(after)
  }

  function undo() {
    if (!notice) return
    focusNext.current = "cell-0"
    onValueChange(notice.before)
  }

  const cellClass =
    "h-10 w-full min-w-0 bg-transparent px-3 outline-none placeholder:text-muted-foreground hover:bg-muted/60 focus:bg-card focus:shadow-[inset_0_0_0_2px_var(--ring)]"

  return (
    <div ref={root} data-slot="measure-grid" className={cn("@container flex w-full min-w-0 flex-col gap-4", className)} {...props}>
      <div className="flex items-center justify-between gap-4">
        <p id={`${id}-hint`} className="text-[13px] text-muted-foreground">
          {labels.hint}
        </p>
        <SegmentedControl
          size="sm"
          mode="radio"
          className="shrink-0"
          aria-label={labels.unit}
          value={unit}
          onValueChange={setUnit}
          options={[
            { value: "cm", label: labels.cm },
            { value: "in", label: labels.inch },
          ]}
        />
      </div>

      {sizes.length === 0 ? (
        <EmptyState size="inline" title={labels.emptyTitle} description={labels.emptyDescription} className="rounded-lg border" />
      ) : (
        // Wide charts scroll in here; the padding keeps a focused cell out from under the size column.
        <div className="scroll-pl-20 overflow-x-auto overscroll-x-contain rounded-lg border [scrollbar-width:thin]">
          <table aria-describedby={`${id}-hint`} className="w-full table-fixed border-separate border-spacing-0 text-sm" style={{ minWidth: `${5 + measures.length * 5.5 + (editableSizes ? 2.5 : 0)}rem` }}>
            <thead>
              <tr className="bg-muted text-left text-[13px]">
                <th scope="col" className="sticky left-0 z-10 w-20 bg-muted px-3 py-2 font-medium text-muted-foreground">
                  {labels.size}
                </th>
                {measures.map((measure, column) => (
                  <th key={column} scope="col" className="border-l px-3 py-2 font-medium break-words">
                    {measure}
                  </th>
                ))}
                {editableSizes && <td className="w-10 border-l" />}
              </tr>
            </thead>
            <tbody>
              {sizes.map((size, row) => {
                const problem = nameProblem(row)
                return (
                  <tr key={row}>
                    <th scope="row" className={cn("sticky left-0 z-10 border-t bg-card text-left font-medium", editableSizes ? "p-0" : "px-3")}>
                      {editableSizes ? (
                        <input
                          data-cell={`${row}:-1`}
                          aria-label={labels.sizeName(row + 1)}
                          aria-invalid={problem ? true : undefined}
                          aria-describedby={problem ? `${id}-status` : undefined}
                          value={size}
                          onChange={(event) => onValueChange({ ...value, sizes: sizes.map((name, index) => (index === row ? event.target.value : name)) })}
                          onKeyDown={(event) => onKeyDown(event, row, -1)}
                          className={cn(cellClass, "font-medium", problem && "bg-warning-subtle text-warning-subtle-foreground")}
                        />
                      ) : (
                        size
                      )}
                    </th>
                    {measures.map((measure, column) => {
                      const typing = draft?.row === row && draft.column === column
                      const wrong = isSmaller(row, column)
                      const reason = `${id}-${row}-${column}`
                      return (
                        <td key={column} className="relative border-t border-l p-0">
                          <input
                            data-cell={`${row}:${column}`}
                            data-focus={column === 0 ? `cell-${row}` : undefined}
                            aria-label={labels.cell(size, measure)}
                            aria-invalid={wrong || undefined}
                            aria-describedby={wrong ? reason : undefined}
                            inputMode="decimal"
                            autoComplete="off"
                            placeholder="–"
                            value={typing ? draft.text : showMeasure(values[row][column], unit)}
                            onFocus={(event) => event.currentTarget.select()}
                            onChange={(event) => {
                              const text = event.target.value
                              if (!isTyping(text)) return
                              setDraft({ row, column, text })
                              write([{ row, column, cm: readMeasure(text, unit) ?? null }])
                            }}
                            onBlur={() => setDraft(null)}
                            onKeyDown={(event) => onKeyDown(event, row, column)}
                            onPaste={(event) => onPaste(event, row, column)}
                            className={cn(cellClass, "tabular-nums", wrong && "bg-warning-subtle pr-7 text-warning-subtle-foreground")}
                          />
                          {wrong && (
                            <>
                              <TriangleAlertIcon aria-hidden className="pointer-events-none absolute top-1/2 right-2.5 size-3.5 -translate-y-1/2 text-warning-subtle-foreground" />
                              <span id={reason} className="sr-only">
                                {labels.smaller(size, measure)}
                              </span>
                            </>
                          )}
                        </td>
                      )
                    })}
                    {editableSizes && (
                      <td className="border-t border-l text-center">
                        <Button type="button" variant="ghost" size="icon-xs" data-focus={`remove-${row}`} aria-label={labels.removeSize(size || labels.newSize(row + 1))} onClick={() => removeSize(row)}>
                          <XIcon />
                        </Button>
                      </td>
                    )}
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      )}

      <div className="flex min-h-8 flex-wrap items-center justify-between gap-x-4 gap-y-2">
        {editableSizes && (
          <Button type="button" variant="outline" size="sm" data-focus="add" onClick={addSize}>
            <PlusIcon data-icon="inline-start" />
            {labels.addSize}
          </Button>
        )}
        <div className="flex flex-1 flex-col items-end gap-1 text-right text-[13px] text-muted-foreground @max-md:basis-full @max-md:items-start @max-md:text-left">
          <div className="flex items-center gap-2">
            <p role="status">{notice?.text}</p>
            {notice && notice.before !== notice.after && (
              <Button type="button" variant="ghost" size="xs" onClick={undo}>
                <Undo2Icon data-icon="inline-start" />
                {labels.undo}
              </Button>
            )}
          </div>
          {sizes.length > 0 && (
            <p id={`${id}-status`} role="status" className={cn("flex items-start gap-1.5", problems.length > 0 && "text-warning-subtle-foreground")}>
              {problems.length > 0 && <TriangleAlertIcon aria-hidden className="mt-0.5 size-3.5 shrink-0" />}
              <span>{problems.length > 0 ? `${problems[0]}${problems.length > 1 ? labels.more(problems.length - 1) : ""}` : blank > 0 ? labels.blank(blank) : labels.complete}</span>
            </p>
          )}
        </div>
      </div>
    </div>
  )
}

export { MeasureGrid, type MeasureGridLabels, type MeasureGridProps, type MeasureTable, type MeasureUnit }
