"use client"

import * as React from "react"
import { ArrowDownIcon, ArrowUpIcon, CheckIcon, ChevronDownIcon, ChevronRightIcon, CopyIcon, FileTextIcon, SearchIcon, TriangleAlertIcon } from "lucide-react"

import { parseCsv } from "@/lib/parse-csv"
import { cn } from "@/lib/utils"
import { foldText, formatCount } from "@/lib/store-format"
import { Button } from "@/components/ui/button"
import { InputGroup, InputGroupAddon, InputGroupButton, InputGroupInput } from "@/components/ui/input-group"
import { Skeleton } from "@/components/ui/skeleton"
import { EmptyState } from "@/components/ikas/empty-state"
import { SegmentedControl } from "@/components/ikas/segmented-control"

/** A cell the merchant should look at: `rows[row][column]`. Row 0 is the header; its issues are marked on the column name. */
type DataIssue = {
  row: number
  column: number
  /** What is wrong, in a few words. */
  text: string
}

type DataSheet = {
  /** Shown on the sheet switch when there are several. */
  name: string
  /** All cells as text. The first row holds the column names. */
  rows: string[][]
  issues?: DataIssue[]
  /** Rows in the file without the header, when `rows` holds only the first part. The viewer says that the rest is missing. */
  totalRows?: number
}

/** Ready-made rows (.xlsx is read by your app), CSV text or XML text. */
type DataFile =
  | { kind: "sheet"; name: string; sheets: DataSheet[] }
  | { kind: "csv"; name: string; text: string; issues?: DataIssue[] }
  | { kind: "xml"; name: string; text: string }

type DataViewerLabels = {
  /** File name while there is no file yet. */
  file: string
  noFileTitle: string
  noFileDescription: string
  reading: string
  rows: (rows: number, columns: number) => string
  /** Same line for the records found in an XML file. */
  records: (records: number, columns: number) => string
  /** XML without repeating records. */
  noRecords: string
  unreadable: string
  search: string
  matches: (count: number) => string
  nextMatch: string
  view: string
  table: string
  tree: string
  text: string
  sheets: string
  emptyCell: string
  /** Address of a cell in an XML record. */
  record: (number: number) => string
  /** Name of a column without a header. */
  unnamedColumn: (letter: string) => string
  nextIssue: (count: number) => string
  /** Issue added to a CSV cell that has no column name. */
  extraCell: string
  copyCell: string
  copyPath: string
  copied: string
  copyFailed: string
  path: string
  pickNode: string
  children: (count: number) => string
  /** Above the table when only the first rows are here. */
  partial: (shown: number, total: number) => string
  /** A quote in the CSV that never closes. */
  unclosedQuote: (line: number) => string
  /** Text read with the wrong encoding. */
  encoding: string
  /** `line` is null when the browser does not say. */
  brokenXml: (line: number | null) => string
  /** After a line that is too long to show in full. */
  cutLine: string
  emptyTitle: string
  emptyDescription: string
  headerOnly: string
  errorTitle: string
  retry: string
}

const defaultLabels: DataViewerLabels = {
  file: "Dosya",
  noFileTitle: "Henüz dosya seçilmedi",
  noFileDescription: "İçine bakmak istediğiniz dosyayı açın.",
  reading: "Dosya okunuyor",
  rows: (rows, columns) => `${formatCount(rows)} satır, ${formatCount(columns)} sütun`,
  records: (records, columns) => `${formatCount(records)} kayıt, ${formatCount(columns)} sütun`,
  noRecords: "Tekrar eden kayıt yok",
  unreadable: "Dosya okunamadı",
  search: "Dosyada ara",
  matches: (count) => (count === 0 ? "Eşleşme yok" : `${formatCount(count)} eşleşme`),
  nextMatch: "Sonraki eşleşme",
  view: "Görünüm",
  table: "Tablo",
  tree: "Ağaç",
  text: "Metin",
  sheets: "Sayfalar",
  emptyCell: "Boş hücre",
  record: (number) => `${formatCount(number)}. kayıt`,
  unnamedColumn: (letter) => `${letter} sütunu, başlıksız`,
  nextIssue: (count) => `${formatCount(count)} sorunlu hücre, sıradaki`,
  extraCell: "Bu hücrenin sütun başlığı yok",
  copyCell: "Hücreyi kopyala",
  copyPath: "Yolu kopyala",
  copied: "Kopyalandı",
  copyFailed: "Kopyalanamadı, metni elle seçin",
  path: "Yol",
  pickNode: "Bir alan seçin",
  children: (count) => `${formatCount(count)} öğe`,
  partial: (shown, total) => `İlk ${formatCount(shown)} satır gösteriliyor. Dosyada ${formatCount(total)} satır var.`,
  unclosedQuote: (line) => `${formatCount(line)}. satırda açılan tırnak kapanmıyor. Sonraki satırlar tek hücrede toplandı.`,
  encoding: "Bazı harfler okunamadı. Dosyayı UTF-8 olarak kaydedip yeniden seçin.",
  brokenXml: (line) => `${line === null ? "XML bozuk." : `${formatCount(line)}. satırda XML bozuluyor.`} Çoğu zaman kapanmamış bir etiket ya da “&” işaretidir.`,
  cutLine: "… satırın kalanı gösterilmiyor",
  emptyTitle: "Bu dosya boş",
  emptyDescription: "İçinde satır olan başka bir dosya seçin.",
  headerOnly: "Dosyada yalnız sütun adları var, satır yok.",
  errorTitle: "Dosya açılamadı",
  retry: "Tekrar dene",
}

/* --------------------------------------------------------------- windowing */

const ROW = 32
const NODE = 28
const LINE = 20
/** Rows drawn above and below the visible ones. */
const OVERSCAN = 16
/** Browsers stop laying out boxes at some height; far above any file a merchant opens. */
const MAX_ROWS = 300_000

/** Draws only the rows around the visible ones, so a file with 100.000 rows scrolls like one with 100. */
function useWindow(count: number, size: number, height: number, initial = 0) {
  const [first, setFirst] = React.useState(initial)
  const start = Math.max(0, Math.min(first, count - 1) - OVERSCAN)
  const end = Math.min(count, first + Math.ceil(height / size) + OVERSCAN * 2)
  // In steps, so most scroll events change nothing.
  const onScroll = (event: React.UIEvent<HTMLElement>) => setFirst(Math.floor(event.currentTarget.scrollTop / size / 8) * 8)
  return { start, end, onScroll }
}

/** Scrolls the box itself, never the page around it. `sticky` is what covers its top edge. */
function scrollToRow(box: HTMLElement, place: number, size: number, sticky = 0) {
  const top = place * size
  const room = box.clientHeight - sticky
  if (top < box.scrollTop) box.scrollTop = top
  else if (top + size > box.scrollTop + room) box.scrollTop = top + size - room
}

/* ------------------------------------------------------------------- grid */

/** `row` is the row in the file, whatever the order on screen. */
type Cell = { row: number; column: number }
type Sort = { column: number; down: boolean }
/** Lets the search box drive the view under it. */
type Finder = { next: (back: boolean) => void }

const letter = (index: number): string => (index < 26 ? "" : letter(Math.floor(index / 26) - 1)) + String.fromCharCode(65 + (index % 26))

/** "1.299,90", "1,299.90", "1299.9" and "₺1.299" are numbers; "24S0" and "12.03.2026" are not. */
function readNumber(text: string): number | null {
  const clean = text.replace(/^[\s₺$€]+|(?:\s*(?:₺|\$|€|TL|TRY))?\s*$/g, "")
  if (/^-?\d+$/.test(clean)) return Number(clean)
  // Three digits after every sign: thousands, unless it starts with 0 as in 0,125.
  if (/^-?[1-9]\d{0,2}(?:\.\d{3})+(?:,\d+)?$/.test(clean)) return Number(clean.replace(/\./g, "").replace(",", "."))
  if (/^-?[1-9]\d{0,2}(?:,\d{3})+(?:\.\d+)?$/.test(clean)) return Number(clean.replace(/,/g, ""))
  return /^-?\d+[.,]\d+$/.test(clean) ? Number(clean.replace(",", ".")) : null
}

/** What a column is sorted by: numbers and dates by value, everything else as text. */
function sortKey(text: string): number | string {
  const date = /^(\d{1,2})[./-](\d{1,2})[./-](\d{4})(?:\s+(\d{1,2}):(\d{2}))?/.exec(text)
  if (date) return Number(date[3]) * 1e8 + Number(date[2]) * 1e6 + Number(date[1]) * 1e4 + Number(date[4] ?? 0) * 100 + Number(date[5] ?? 0)
  return readNumber(text) ?? text
}

type Column = { name: string; numeric: boolean; width: number }

function readColumns(rows: string[][]): Column[] {
  let count = 0
  for (const row of rows) count = Math.max(count, row.length)
  return Array.from({ length: count }, (_, column) => {
    const name = rows[0]?.[column]?.trim() ?? ""
    let longest = 0
    let filled = 0
    let numbers = 0
    // Enough to judge a column by; the rest is cut with an ellipsis and read in full above the table.
    for (let row = 1; row < rows.length && row < 1000; row++) {
      const text = rows[row][column]?.trim()
      if (!text) continue
      longest = Math.max(longest, text.length)
      if (row > 50) continue
      filled++
      if (readNumber(text) !== null) numbers++
    }
    // A few bad cells do not turn a price column into text. The width is fixed, or columns would jump while scrolling.
    return { name, numeric: filled > 0 && numbers / filled > 0.8, width: Math.round(Math.min(288, Math.max(96, longest * 7.2 + 44, name.length * 7.6 + 76))) }
  })
}

type GridRowProps = {
  line: number
  label: string
  cells: string[]
  columns: Column[]
  /** Column of the selected cell, when it is in this row. */
  selected: number | null
  issues?: Map<number, string>
  find: string
  id: string
  /** Place on screen, for screen readers: only part of the rows is in the page. */
  place: number
}

const GridRow = React.memo(function GridRow({ line, label, cells, columns, selected, issues, find, id, place }: GridRowProps) {
  return (
    <tr aria-rowindex={place + 2}>
      <th scope="row" className={cn("sticky left-0 z-10 h-8 border-r border-b px-2 text-right font-normal text-muted-foreground tabular-nums", selected !== null ? "bg-accent" : "bg-muted")}>
        {label}
      </th>
      {columns.map((column, index) => {
        const text = cells[index] ?? ""
        const on = selected === index
        const bad = issues?.has(index)
        const hit = find !== "" && foldText(text).includes(find)
        return (
          <td
            key={index}
            id={on ? `${id}-cell` : undefined}
            data-at={`${line}-${index}`}
            role="gridcell"
            aria-colindex={index + 2}
            aria-selected={on}
            aria-invalid={bad || undefined}
            aria-describedby={on && bad ? `${id}-issue` : undefined}
            className={cn(
              "h-8 cursor-default truncate border-r border-b px-3",
              column.numeric && "text-right tabular-nums",
              hit && "bg-info-subtle text-info-subtle-foreground",
              bad && "bg-warning-subtle text-warning-subtle-foreground",
              hit && bad && "underline decoration-2 underline-offset-2",
              on && "shadow-[inset_0_0_0_2px_var(--foreground)]"
            )}
          >
            {bad && <TriangleAlertIcon aria-hidden className="mr-1.5 mb-0.5 inline size-3.5" />}
            {text}
          </td>
        )
      })}
    </tr>
  )
})

type SheetGridProps = {
  name: string
  sheet: DataSheet
  columns: Column[]
  /** Rows come from an XML file: they are counted as records and have no letters. */
  records: boolean
  find: string
  hits: Cell[]
  height: number
  labels: DataViewerLabels
  ref: React.Ref<Finder>
}

/**
 * Reads like a spreadsheet: addresses, one selected cell, arrows to move, a click on a name to sort. It never writes,
 * and sorting only changes the view: a row keeps the number it has in the file, so it can be found there.
 */
function SheetGrid({ name, sheet, columns, records, find, hits, height, labels, ref }: SheetGridProps) {
  const id = React.useId()
  const { rows, issues } = sheet
  const [at, setAt] = React.useState<Cell>({ row: 1, column: 0 })
  const [sort, setSort] = React.useState<Sort | null>(null)
  const box = React.useRef<HTMLDivElement>(null)
  const grid = React.useRef<HTMLTableElement>(null)
  const byRow = React.useMemo(() => {
    const map = new Map<number, Map<number, string>>()
    for (const issue of issues ?? []) {
      const row = map.get(issue.row) ?? new Map<number, string>()
      row.set(issue.column, row.has(issue.column) ? `${row.get(issue.column)}. ${issue.text}` : issue.text)
      map.set(issue.row, row)
    }
    return map
  }, [issues])

  /** Rows of the file in the order they are shown. Empty cells go last both ways: they are what is missing, not the smallest. */
  const order = React.useMemo(() => {
    const lines = Array.from({ length: Math.min(MAX_ROWS, Math.max(0, rows.length - 1)) }, (_, index) => index + 1)
    if (!sort) return lines
    const keys = rows.map((row) => sortKey((row[sort.column] ?? "").trim()))
    const compare = new Intl.Collator("tr", { numeric: true, sensitivity: "base" }).compare
    return lines.sort((a, b) => {
      const [x, y] = [keys[a], keys[b]]
      if (x === "" || y === "") return Number(x === "") - Number(y === "")
      // Numbers before anything that should have been one.
      const by = typeof x === "number" ? (typeof y === "number" ? x - y : -1) : typeof y === "number" ? 1 : compare(x, y)
      return sort.down ? -by : by
    })
  }, [rows, sort])
  /** Row of the file → place on screen. */
  const places = React.useMemo(() => {
    const map = new Map<number, number>()
    order.forEach((line, place) => map.set(line, place))
    return map
  }, [order])
  const { start, end, onScroll } = useWindow(order.length, ROW, height)

  function go(place: number, column: number) {
    if (order.length === 0) return
    const row = Math.max(0, Math.min(order.length - 1, place))
    const cell = Math.max(0, Math.min(columns.length - 1, column))
    setAt({ row: order[row], column: cell })
    const node = box.current
    const head = grid.current?.querySelectorAll<HTMLElement>("thead th")
    if (!node || !head) return
    scrollToRow(node, row, ROW, ROW)
    const [left, width, covered] = [head[cell + 1].offsetLeft, head[cell + 1].offsetWidth, head[0].offsetWidth]
    if (left < node.scrollLeft + covered) node.scrollLeft = left - covered
    else if (left + width > node.scrollLeft + node.clientWidth) node.scrollLeft = left + width - node.clientWidth
  }

  /** The nearest cell after the selected one in the order on screen, around the end if there is none. */
  function goNext(cells: Cell[], back = false) {
    const index = (cell: Cell) => (places.get(cell.row) ?? -1) * columns.length + cell.column
    const here = index(at)
    let near: number | null = null
    let edge: number | null = null
    const before = (a: number, b: number | null) => b === null || (back ? a > b : a < b)
    for (const cell of cells) {
      if (!places.has(cell.row) || cell.column >= columns.length) continue
      const there = index(cell)
      if (before(there, edge)) edge = there
      if ((back ? there < here : there > here) && before(there, near)) near = there
    }
    const target = near ?? edge
    if (target !== null) go(Math.floor(target / columns.length), target % columns.length)
  }
  React.useImperativeHandle(ref, () => ({ next: (back) => goNext(hits, back) }))

  function onKeyDown(event: React.KeyboardEvent) {
    // The sort buttons in the header keep their own keys.
    if (event.target !== event.currentTarget || event.altKey) return
    const command = event.ctrlKey || event.metaKey
    const place = places.get(at.row) ?? 0
    if (command && event.key.toLowerCase() === "c") {
      if (!window.getSelection()?.toString()) void navigator.clipboard?.writeText(rows[at.row]?.[at.column] ?? "").catch(() => {})
      return
    }
    const page = Math.max(1, Math.floor(((box.current?.clientHeight ?? height) - ROW) / ROW) - 1)
    const last = order.length - 1
    const target: [number, number] | null =
      event.key === "ArrowUp" ? [command ? 0 : place - 1, at.column]
      : event.key === "ArrowDown" ? [command ? last : place + 1, at.column]
      : event.key === "ArrowLeft" ? [place, command ? 0 : at.column - 1]
      : event.key === "ArrowRight" ? [place, command ? columns.length - 1 : at.column + 1]
      : event.key === "PageUp" ? [place - page, at.column]
      : event.key === "PageDown" ? [place + page, at.column]
      : event.key === "Home" ? [command ? 0 : place, 0]
      : event.key === "End" ? [command ? last : place, columns.length - 1]
      : null
    if (!target) return
    event.preventDefault()
    go(target[0], target[1])
  }

  /** First up, then down, then back to the file's own order. */
  const sortBy = (column: number) => setSort((now) => (now?.column !== column ? { column, down: false } : now.down ? null : { column, down: true }))

  const value = rows[at.row]?.[at.column] ?? ""
  const headerIssues = byRow.get(0)
  const issue = byRow.get(at.row)?.get(at.column) ?? headerIssues?.get(at.column)
  const bodyIssues = (issues ?? []).filter((item) => item.row > 0)
  const issueCount = Array.from(byRow.values()).reduce((sum, row) => sum + row.size, 0) - (headerIssues?.size ?? 0)
  const selectedPlace = places.get(at.row) ?? -1
  const numberWidth = Math.max(48, String(rows.length).length * 9 + 18)
  const spacer = (count: number) =>
    count > 0 && (
      <tr aria-hidden style={{ height: count * ROW }}>
        <td colSpan={columns.length + 1} className="p-0" />
      </tr>
    )

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      {order.length > 0 && (
        <div className="flex min-h-11 shrink-0 flex-wrap items-center gap-x-3 gap-y-1 border-b py-1.5 pr-3 pl-4 text-sm">
          <span className="min-w-10 shrink-0 text-muted-foreground tabular-nums">{records ? labels.record(at.row) : `${letter(at.column)}${at.row + 1}`}</span>
          <span className="flex min-w-0 flex-1 items-center gap-1 @max-md:min-w-40">
            <span className="max-h-20 min-w-0 overflow-y-auto break-words whitespace-pre-wrap">{value.trim() ? value : <span className="text-muted-foreground">{labels.emptyCell}</span>}</span>
            {value.trim() && <CopyButton key={`${at.row}-${at.column}`} value={value} label={labels.copyCell} labels={labels} />}
          </span>
          {issue && (
            <span id={`${id}-issue`} className="text-[13px] text-warning-subtle-foreground @max-xl:order-last @max-xl:basis-full">
              {issue}
            </span>
          )}
          {issueCount > 0 && (
            <Button
              type="button"
              variant="soft"
              color="amber"
              size="xs"
              onClick={() => {
                goNext(bodyIssues)
                grid.current?.focus({ preventScroll: true })
              }}
            >
              <TriangleAlertIcon data-icon="inline-start" />
              {labels.nextIssue(issueCount)}
            </Button>
          )}
        </div>
      )}
      <div ref={box} onScroll={onScroll} className="relative min-h-0 flex-1 overflow-auto overscroll-contain [scrollbar-width:thin]">
        <table
          ref={grid}
          role="grid"
          aria-label={sheet.name || name}
          aria-readonly
          aria-rowcount={order.length + 1}
          aria-colcount={columns.length + 1}
          // The focus stays on the table: the selected row leaves the page while scrolling, and would take the focus with it.
          aria-activedescendant={selectedPlace >= start && selectedPlace < end ? `${id}-cell` : undefined}
          tabIndex={0}
          onKeyDown={onKeyDown}
          className="group/grid min-w-full table-fixed border-separate border-spacing-0 text-[13px] outline-none"
          style={{ width: columns.reduce((sum, column) => sum + column.width, numberWidth) }}
        >
          <colgroup>
            <col style={{ width: numberWidth }} />
            {columns.map((column, index) => (
              <col key={index} style={{ width: column.width }} />
            ))}
          </colgroup>
          <thead className="sticky top-0 z-20">
            <tr aria-rowindex={1}>
              <th aria-hidden className="sticky left-0 z-10 h-8 border-r border-b bg-muted p-0" />
              {columns.map((column, index) => {
                const sorted = sort?.column === index
                return (
                  <th
                    key={index}
                    scope="col"
                    aria-colindex={index + 2}
                    aria-sort={sorted ? (sort.down ? "descending" : "ascending") : "none"}
                    className={cn("h-8 border-r border-b p-0 font-medium whitespace-nowrap", headerIssues?.has(index) ? "bg-warning-subtle text-warning-subtle-foreground" : at.column === index ? "bg-accent" : "bg-muted")}
                  >
                    <button
                      type="button"
                      aria-label={column.name ? undefined : labels.unnamedColumn(letter(index))}
                      onClick={() => sortBy(index)}
                      className="group/sort flex h-full w-full items-center gap-2 px-3 outline-none focus-visible:shadow-[inset_0_0_0_2px_var(--ring)]"
                    >
                      {!records && (
                        <span aria-hidden className="font-normal text-muted-foreground">
                          {letter(index)}
                        </span>
                      )}
                      {headerIssues?.has(index) && (
                        <>
                          <TriangleAlertIcon aria-hidden className="size-3.5 shrink-0" />
                          <span className="sr-only">{headerIssues.get(index)}</span>
                        </>
                      )}
                      <span className={cn("min-w-0 flex-1 truncate", column.numeric ? "text-right" : "text-left")}>{column.name}</span>
                      {/* Always takes its place, so a name never moves when its column is sorted. */}
                      <span aria-hidden className={cn("[&_svg]:size-3.5", !sorted && "opacity-0 group-hover/sort:opacity-40 group-focus-visible/sort:opacity-40")}>
                        {sorted && sort.down ? <ArrowDownIcon /> : <ArrowUpIcon />}
                      </span>
                    </button>
                  </th>
                )
              })}
            </tr>
          </thead>
          <tbody
            onClick={(event) => {
              const place = (event.target as HTMLElement).closest<HTMLElement>("[data-at]")?.dataset.at
              if (!place) return
              const [row, column] = place.split("-").map(Number)
              setAt({ row, column })
              grid.current?.focus({ preventScroll: true })
            }}
          >
            {spacer(start)}
            {order.slice(start, end).map((line, index) => (
              <GridRow
                key={line}
                line={line}
                label={String(records ? line : line + 1)}
                cells={rows[line]}
                columns={columns}
                selected={at.row === line ? at.column : null}
                issues={byRow.get(line)}
                find={find}
                id={id}
                place={start + index}
              />
            ))}
            {spacer(order.length - end)}
          </tbody>
        </table>
        {order.length === 0 && <p className="sticky left-0 px-4 py-6 text-sm text-muted-foreground">{labels.headerOnly}</p>}
      </div>
    </div>
  )
}

/* -------------------------------------------------------------------- xml */

const textOf = (node: Element) => (node.children.length === 0 ? (node.textContent ?? "").trim() : "")

/** `siparis[2]/urun[1]/ad`: numbered only where there is more than one of the same name. */
function pathOf(node: Element): string {
  const parent = node.parentElement
  if (!parent) return node.tagName
  const same = Array.from(parent.children).filter((item) => item.tagName === node.tagName)
  return `${pathOf(parent)}/${node.tagName}${same.length > 1 ? `[${same.indexOf(node) + 1}]` : ""}`
}

/** The list inside the file: the elements of one name that repeat most in one parent. Most feeds are one long list in a wrapper. */
function recordsOf(root: Element): DataSheet | null {
  let best: Element[] = []
  for (const node of [root, ...Array.from(root.getElementsByTagName("*"))]) {
    if (node.children.length <= best.length) continue
    const groups = new Map<string, Element[]>()
    for (const child of Array.from(node.children)) {
      const group = groups.get(child.tagName)
      if (group) group.push(child)
      else groups.set(child.tagName, [child])
    }
    groups.forEach((group) => {
      if (group.length > best.length && group.some((item) => item.children.length > 0 || item.attributes.length > 1)) best = group
    })
  }
  if (best.length < 2) return null

  const columns = new Map<string, number>()
  const records = best.map((node) => {
    const cells: string[] = []
    const add = (name: string, value: string) => {
      const column = columns.get(name) ?? columns.size
      columns.set(name, column)
      // The same field twice in one record: keep both.
      cells[column] = cells[column] ? `${cells[column]}, ${value}` : value
    }
    for (const attribute of Array.from(node.attributes)) add(`@${attribute.name}`, attribute.value)
    for (const child of Array.from(node.children)) add(child.tagName, child.children.length > 0 ? Array.from(child.children, textOf).filter(Boolean).join(", ") : textOf(child))
    return cells
  })
  return { name: best[0].tagName, rows: [Array.from(columns.keys()), ...records.map((cells) => Array.from({ length: columns.size }, (_, column) => cells[column] ?? ""))] }
}

type XmlFile = { root: Element; records: DataSheet | null; error: null } | { root: null; records: null; error: { line: number | null } }

function readXml(text: string): XmlFile {
  const parsed = new DOMParser().parseFromString(text, "application/xml")
  const error = parsed.getElementsByTagName("parsererror")[0]
  if (!error) return { root: parsed.documentElement, records: recordsOf(parsed.documentElement), error: null }
  const line = /line(?: number)? (\d+)/i.exec(error.textContent ?? "")?.[1]
  return { root: null, records: null, error: { line: line ? Number(line) : null } }
}

/** Elements whose name, own text or attributes hold the search text, in file order. */
function findNodes(root: Element, find: string) {
  return [root, ...Array.from(root.getElementsByTagName("*"))].filter(
    (node) => foldText(node.tagName).includes(find) || foldText(textOf(node)).includes(find) || Array.from(node.attributes).some((attribute) => foldText(attribute.value).includes(find))
  )
}

type TreeProps = { name: string; root: Element; find: string; hits: Element[]; height: number; labels: DataViewerLabels; ref: React.Ref<Finder> }

/** Every element of the file, folded. The path of the selected one is what a field mapping needs. */
function XmlTree({ name, root, find, hits, height, labels, ref }: TreeProps) {
  const id = React.useId()
  const box = React.useRef<HTMLDivElement>(null)
  const [selected, setSelected] = React.useState<Element | null>(null)
  /** Branches the merchant opened or closed. The rest follows the default: two levels, and whatever holds a match. */
  const [chosen, setChosen] = React.useState<ReadonlyMap<Element, boolean>>(new Map())
  const [searched, setSearched] = React.useState(find)
  if (searched !== find) {
    // A new search may open what was closed before.
    setSearched(find)
    setChosen(new Map(Array.from(chosen).filter(([, open]) => open)))
  }

  const { matched, around } = React.useMemo(() => {
    const around = new Set<Element>()
    for (const hit of hits) for (let node = hit.parentElement; node && !around.has(node); node = node.parentElement) around.add(node)
    return { matched: new Set(hits), around }
  }, [hits])

  const visible = React.useMemo(() => {
    const list: { key: string; node: Element; level: number; open: boolean; place: number; siblings: number }[] = []
    const add = (key: string, node: Element, level: number, place: number, siblings: number) => {
      const open = node.children.length > 0 && (chosen.get(node) ?? (level < 3 || around.has(node)))
      list.push({ key, node, level, open, place, siblings })
      if (open) for (let index = 0; index < node.children.length; index++) add(`${key}.${index}`, node.children[index], level + 1, index + 1, node.children.length)
    }
    add("0", root, 1, 1, 1)
    return list
  }, [root, chosen, around])
  const { start, end, onScroll } = useWindow(visible.length, NODE, height)
  const at = visible.findIndex((item) => item.node === selected)

  const toggle = (node: Element, open: boolean) => setChosen(new Map(chosen).set(node, open))
  function go(place: number) {
    const next = visible[Math.max(0, Math.min(visible.length - 1, place))]
    setSelected(next.node)
    if (box.current) scrollToRow(box.current, visible.indexOf(next), NODE, 8)
  }

  function next(back: boolean) {
    // In view order. A match inside a branch closed by hand counts as soon as that branch is opened again.
    const places = visible.flatMap((item, place) => (matched.has(item.node) ? [place] : []))
    if (places.length === 0) return
    const target = back ? (places.filter((place) => place < at).pop() ?? places[places.length - 1]) : (places.find((place) => place > at) ?? places[0])
    go(target)
  }
  React.useImperativeHandle(ref, () => ({ next }))

  function onKeyDown(event: React.KeyboardEvent) {
    if (event.altKey || event.ctrlKey || event.metaKey) return
    const item = visible[at]
    const page = Math.max(1, Math.floor((box.current?.clientHeight ?? height) / NODE) - 1)
    if (event.key === "ArrowDown") go(at + 1)
    else if (event.key === "ArrowUp") go(at - 1)
    else if (event.key === "PageDown") go(at + page)
    else if (event.key === "PageUp") go(at - page)
    else if (event.key === "Home") go(0)
    else if (event.key === "End") go(visible.length - 1)
    else if (!item) return
    else if (event.key === "ArrowRight") {
      if (item.open) go(at + 1)
      else if (item.node.children.length > 0) toggle(item.node, true)
    } else if (event.key === "ArrowLeft") {
      if (item.open) toggle(item.node, false)
      else if (item.level > 1) go(visible.findIndex((other) => other.node === item.node.parentElement))
    } else if (event.key === "Enter" || event.key === " ") toggle(item.node, !item.open)
    else return
    event.preventDefault()
  }

  return (
    <>
      <div
        ref={box}
        role="tree"
        aria-label={name}
        aria-activedescendant={at >= start && at < end ? `${id}-node` : undefined}
        tabIndex={0}
        onScroll={onScroll}
        onKeyDown={onKeyDown}
        className="min-h-0 flex-1 overflow-x-hidden overflow-y-auto overscroll-contain px-3 py-1 outline-none [scrollbar-width:thin] focus-visible:shadow-[inset_0_0_0_2px_var(--ring)]"
      >
        <div role="none" style={{ height: start * NODE }} />
        {visible.slice(start, end).map(({ key, node, level, open, place, siblings }) => {
          const on = node === selected
          const text = textOf(node)
          const hit = find !== "" && matched.has(node)
          return (
            <div
              key={key}
              id={on ? `${id}-node` : undefined}
              role="treeitem"
              aria-level={level}
              aria-posinset={place}
              aria-setsize={siblings}
              aria-expanded={node.children.length > 0 ? open : undefined}
              aria-selected={on}
              onClick={() => setSelected(node)}
              onDoubleClick={() => node.children.length > 0 && toggle(node, !open)}
              className={cn("flex h-7 cursor-default items-center gap-1 rounded-md pr-2 text-[13px]", on ? "bg-muted shadow-[inset_0_0_0_1px_var(--border-strong)]" : !hit && "hover:bg-muted/60", hit && "bg-info-subtle text-info-subtle-foreground")}
              style={{ paddingLeft: Math.min(level - 1, 12) * 18 }}
            >
              {node.children.length > 0 ? (
                // Mouse and touch only: the arrow keys open and close the selected element.
                <span
                  aria-hidden
                  onClick={(event) => {
                    event.stopPropagation()
                    toggle(node, !open)
                  }}
                  className="flex size-7 shrink-0 items-center justify-center text-icon"
                >
                  <ChevronRightIcon className={cn("size-3.5 transition-[rotate] duration-150 motion-reduce:transition-none", open && "rotate-90")} />
                </span>
              ) : (
                <span className="size-7 shrink-0" />
              )}
              <span className="min-w-0 truncate">
                <span className="font-medium">{node.tagName}</span>
                <span className={cn("ml-2.5", !hit && "text-muted-foreground")}>
                  {[...Array.from(node.attributes, (attribute) => `${attribute.name}: ${attribute.value}`), text.slice(0, 300), !open && node.children.length > 0 && labels.children(node.children.length)].filter(Boolean).join(" · ")}
                </span>
              </span>
            </div>
          )
        })}
        <div role="none" style={{ height: Math.max(0, visible.length - end) * NODE }} />
      </div>
      <div className="flex min-h-11 shrink-0 items-center gap-2 border-t py-1.5 pr-3 pl-4 text-[13px]">
        <span className="text-muted-foreground">{labels.path}</span>
        <code className={cn("min-w-0 flex-1 font-mono text-xs break-all", !selected && "text-muted-foreground")}>{selected ? pathOf(selected) : labels.pickNode}</code>
        {selected && <CopyButton key={pathOf(selected)} value={pathOf(selected)} label={labels.copyPath} labels={labels} />}
      </div>
    </>
  )
}

/** One line can hold a whole feed; more than this helps nobody and slows the page down. */
const MAX_LINE = 2000

/** The file as it is, scrolled to the broken line if there is one. */
function PlainText({ name, text, mark, height, labels }: { name: string; text: string; mark: number | null; height: number; labels: DataViewerLabels }) {
  const { lines, longest } = React.useMemo(() => {
    const lines = text.trimEnd().split(/\r\n|\r|\n/)
    return { lines, longest: lines.reduce((most, line) => Math.max(most, Math.min(line.length, MAX_LINE + 40)), 0) }
  }, [text])
  const first = mark === null ? 0 : Math.max(0, mark - 4)
  const { start, end, onScroll } = useWindow(lines.length, LINE, height, first)
  const box = React.useRef<HTMLDivElement>(null)
  React.useLayoutEffect(() => {
    if (box.current) box.current.scrollTop = first * LINE
  }, [first])

  return (
    <div
      ref={box}
      role="region"
      aria-label={name}
      tabIndex={0}
      onScroll={onScroll}
      className="min-h-0 flex-1 overflow-auto overscroll-contain font-mono text-xs leading-5 outline-none [scrollbar-width:thin] focus-visible:shadow-[inset_0_0_0_2px_var(--ring)]"
    >
      <div style={{ minWidth: `calc(${longest}ch + 5rem)`, paddingTop: start * LINE, paddingBottom: Math.max(0, lines.length - end) * LINE }}>
        {lines.slice(start, end).map((line, index) => {
          const number = start + index + 1
          return (
            <div key={number} className={cn("flex h-5", number === mark && "bg-warning-subtle text-warning-subtle-foreground")}>
              <span aria-hidden className={cn("w-14 shrink-0 pr-4 text-right select-none", number !== mark && "text-muted-foreground")}>
                {number}
              </span>
              <span className="whitespace-pre">{line.slice(0, MAX_LINE)}</span>
              {line.length > MAX_LINE && <span className="text-muted-foreground">{labels.cutLine}</span>}
            </div>
          )
        })}
      </div>
    </div>
  )
}

/* ----------------------------------------------------------------- viewer */

/** Copies and says so on the button itself; a refused clipboard is said too. */
function CopyButton({ value, label, labels }: { value: string; label: string; labels: DataViewerLabels }) {
  const [state, setState] = React.useState<"idle" | "copied" | "failed">("idle")
  React.useEffect(() => {
    if (state === "idle") return
    const timer = setTimeout(() => setState("idle"), state === "copied" ? 1500 : 4000)
    return () => clearTimeout(timer)
  }, [state])

  async function copy() {
    try {
      await navigator.clipboard.writeText(value)
      setState("copied")
    } catch {
      setState("failed")
    }
  }

  return (
    <span className="flex shrink-0 items-center gap-1.5">
      <Button type="button" variant="ghost" size="icon-xs" aria-label={label} onClick={copy}>
        {state === "copied" ? <CheckIcon /> : <CopyIcon />}
      </Button>
      <span role="status" className={cn("text-[13px]", state === "failed" ? "text-danger-subtle-foreground" : "sr-only")}>
        {state === "copied" ? labels.copied : state === "failed" ? labels.copyFailed : ""}
      </span>
    </span>
  )
}

function Strip({ warning = false, children }: { warning?: boolean; children: React.ReactNode }) {
  return (
    <p className={cn("flex shrink-0 items-start gap-2 border-b px-4 py-2.5 text-[13px]", warning ? "bg-warning-subtle text-warning-subtle-foreground" : "bg-muted text-muted-foreground")}>
      {warning && <TriangleAlertIcon aria-hidden className="mt-0.5 size-4 shrink-0" />}
      {children}
    </p>
  )
}

function Head({ name, status, busy, children }: { name: string; status: React.ReactNode; busy?: boolean; children?: React.ReactNode }) {
  return (
    <div className="flex min-h-14 shrink-0 flex-wrap items-center gap-x-3 gap-y-2 border-b px-4 py-2">
      <div className="flex max-w-full min-w-0 flex-col">
        <h3 className="truncate text-sm font-semibold">{name}</h3>
        <p role="status" aria-busy={busy} className="text-[13px] text-muted-foreground tabular-nums">
          {status}
        </p>
      </div>
      <div className="ml-auto flex flex-wrap items-center justify-end gap-2 @max-xl:ml-0 @max-xl:w-full @max-xl:justify-start">{children}</div>
    </div>
  )
}

const LoadingRows = () => (
  <div aria-hidden className="flex min-h-0 flex-1 flex-col gap-4 overflow-hidden p-4">
    {["w-3/5", "w-4/5", "w-2/3", "w-3/4", "w-1/2", "w-4/5", "w-3/5", "w-2/3"].map((width, index) => (
      <div key={index} className="flex gap-4">
        <Skeleton className="h-4 w-8 shrink-0" />
        <Skeleton className={cn("h-4", width)} />
      </div>
    ))}
  </div>
)

const never = () => () => {}

type OpenFileProps = { file: DataFile; actions?: React.ReactNode; height: number; labels: DataViewerLabels }

function OpenFile({ file, actions, height, labels }: OpenFileProps) {
  const [query, setQuery] = React.useState("")
  const [sheetAt, setSheetAt] = React.useState(0)
  const [chosenView, setView] = React.useState<"table" | "tree" | "text">("table")
  const finder = React.useRef<Finder>(null)
  const text = file.kind === "sheet" ? "" : file.text
  const blank = file.kind !== "sheet" && text.trim() === ""
  const csvIssues = file.kind === "csv" ? file.issues : undefined

  const csv = React.useMemo(() => {
    if (file.kind !== "csv") return null
    const { rows, unclosedQuote } = parseCsv(text)
    // Cells past the last header are where a stray separator shows.
    const extra = rows.flatMap((row, index) => (index > 0 && row.length > rows[0].length && row.slice(rows[0].length).some((cell) => cell.trim()) ? [{ row: index, column: rows[0].length, text: labels.extraCell }] : []))
    return { sheet: { name: "", rows, issues: [...(csvIssues ?? []), ...extra] }, unclosedQuote }
  }, [file.kind, text, csvIssues, labels.extraCell])
  // The XML parser belongs to the browser, so the server (and the first client render) draws the frame only.
  const inBrowser = React.useSyncExternalStore(never, () => true, () => false)
  const xml = React.useMemo(() => (file.kind === "xml" && inBrowser && !blank ? readXml(text) : null), [file.kind, inBrowser, blank, text])

  const sheet: DataSheet | null | undefined = file.kind === "sheet" ? file.sheets[sheetAt] : file.kind === "csv" ? csv?.sheet : xml?.records
  const columns = React.useMemo(() => (sheet ? readColumns(sheet.rows) : []), [sheet])
  const view = file.kind !== "xml" ? "table" : xml?.error ? "text" : chosenView === "table" && !sheet ? "tree" : chosenView
  const reading = file.kind === "xml" && !blank && !xml
  const empty = file.kind === "xml" ? blank : columns.length === 0

  const find = foldText(React.useDeferredValue(query).trim())
  const searching = find !== ""
  /** Every row folded once, cells kept apart by a sign no file holds; folding again on each key would be slow. */
  const folded = React.useMemo(() => (searching && view === "table" && sheet ? sheet.rows.map((row) => foldText(row.join("\0"))) : null), [searching, view, sheet])
  const cellHits = React.useMemo(() => {
    const hits: Cell[] = []
    if (find)
      folded?.forEach((row, index) => {
        if (index > 0 && row.includes(find)) row.split("\0").forEach((cell, column) => cell.includes(find) && hits.push({ row: index, column }))
      })
    return hits
  }, [folded, find])
  const nodeHits = React.useMemo(() => (find && view === "tree" && xml?.root ? findNodes(xml.root, find) : []), [find, view, xml])
  const hitCount = view === "table" ? cellHits.length : nodeHits.length

  const rowCount = sheet ? Math.max(0, sheet.rows.length - 1) : 0
  const shownRows = Math.min(rowCount, MAX_ROWS)
  const total = Math.max(rowCount, sheet?.totalRows ?? 0)
  const status =
    reading ? labels.reading
    : xml?.error ? labels.unreadable
    : empty ? labels.rows(0, 0)
    : !sheet ? labels.noRecords
    : file.kind === "xml" ? labels.records(total, columns.length)
    : labels.rows(total, columns.length)

  return (
    <>
      <Head name={file.name} status={status} busy={reading || undefined}>
        {file.kind === "xml" && xml?.root && (
          <SegmentedControl
            size="sm"
            mode="radio"
            aria-label={labels.view}
            value={view}
            onValueChange={setView}
            options={[...(sheet ? [{ value: "table" as const, label: labels.table }] : []), { value: "tree" as const, label: labels.tree }, { value: "text" as const, label: labels.text }]}
          />
        )}
        {view !== "text" && !empty && !reading && (
          <InputGroup className="h-8 w-56 @max-xl:min-w-40 @max-xl:flex-1">
            <InputGroupAddon>
              <SearchIcon />
            </InputGroupAddon>
            <InputGroupInput
              aria-label={labels.search}
              placeholder={labels.search}
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              onKeyDown={(event) => {
                if (event.key !== "Enter" || event.nativeEvent.isComposing) return
                event.preventDefault()
                finder.current?.next(event.shiftKey)
              }}
            />
            <InputGroupAddon align="inline-end" className={cn(!find && "hidden")}>
              <span role="status" className="text-xs font-normal whitespace-nowrap tabular-nums">
                {find && labels.matches(hitCount)}
              </span>
              {hitCount > 0 && (
                <InputGroupButton size="icon-xs" aria-label={labels.nextMatch} onClick={() => finder.current?.next(false)}>
                  <ChevronDownIcon />
                </InputGroupButton>
              )}
            </InputGroupAddon>
          </InputGroup>
        )}
        {actions}
      </Head>

      {xml?.error && <Strip warning>{labels.brokenXml(xml.error.line)}</Strip>}
      {typeof csv?.unclosedQuote === "number" && <Strip warning>{labels.unclosedQuote(csv.unclosedQuote)}</Strip>}
      {text.includes("\ufffd") && <Strip warning>{labels.encoding}</Strip>}
      {sheet && view === "table" && total > shownRows && <Strip>{labels.partial(shownRows, total)}</Strip>}

      {reading && <LoadingRows />}
      {empty && <EmptyState media={<FileTextIcon />} title={labels.emptyTitle} description={labels.emptyDescription} className="flex-1 justify-center" />}
      {view === "table" && sheet && !empty && (
        <SheetGrid key={sheetAt} ref={finder} name={file.name} sheet={sheet} columns={columns} records={file.kind === "xml"} find={find} hits={cellHits} height={height} labels={labels} />
      )}
      {view === "tree" && xml?.root && <XmlTree ref={finder} name={file.name} root={xml.root} find={find} hits={nodeHits} height={height} labels={labels} />}
      {view === "text" && xml && <PlainText name={file.name} text={text} mark={xml.error?.line ?? null} height={height} labels={labels} />}

      {file.kind === "sheet" && file.sheets.length > 1 && (
        <div className="flex shrink-0 border-t px-3 py-1.5">
          <SegmentedControl
            size="sm"
            mode="radio"
            aria-label={labels.sheets}
            value={String(sheetAt)}
            onValueChange={(next) => setSheetAt(Number(next))}
            options={file.sheets.map((item, index) => ({ value: String(index), label: item.name }))}
          />
        </div>
      )}
    </>
  )
}

type DataViewerProps = Omit<React.ComponentProps<"div">, "children"> & {
  /** The file to look into. A new one starts from its first cell. */
  file?: DataFile | null
  /** Placeholder while your app reads or downloads the file. */
  loading?: boolean
  /** The file could not be read. `true` shows only the title; a string or node becomes its description. `loading` wins while set. */
  error?: React.ReactNode
  /** Adds "Tekrar dene" to the error state. */
  onRetry?: () => void
  /** Right end of the bar, e.g. a "Başka dosya aç" button. */
  actions?: React.ReactNode
  /** Height of the whole viewer in pixels. The content scrolls inside. */
  height?: number
  /** Replaces the built-in Turkish texts. */
  labels?: Partial<DataViewerLabels>
}

/**
 * Looks into a file before importing it. A spreadsheet stays a spreadsheet; an XML feed opens as the table hidden in
 * it, with the tree and the plain text one click away for whoever has to map its fields. Nothing is changed or uploaded.
 */
function DataViewer({ file, loading = false, error, onRetry, actions, height = 560, labels: labelsProp, className, style, ...props }: DataViewerProps) {
  const labels = { ...defaultLabels, ...labelsProp }
  // A new file starts over (selection, search, sort) even when it has the same name.
  // Told apart by what is in it, so rows built inline on every render are still the same file.
  const content = !file ? "" : file.kind === "sheet" ? JSON.stringify(file.sheets.map(({ name, rows }) => [name, rows.length, rows[0], rows[1], rows[rows.length - 1]])) : file.text
  const [seen, setSeen] = React.useState({ content, turn: 0 })
  if (seen.content !== content) setSeen({ content, turn: seen.turn + 1 })
  const failed = !loading && Boolean(error)

  return (
    <div data-slot="data-viewer" className={cn("@container flex w-full min-w-0 flex-col overflow-hidden rounded-xl bg-card shadow-card", className)} style={{ height, ...style }} aria-busy={loading || undefined} {...props}>
      {file && !loading && !failed ? (
        <OpenFile key={seen.turn} file={file} actions={actions} height={height} labels={labels} />
      ) : (
        <>
          <Head name={file?.name ?? labels.file} status={loading ? labels.reading : failed ? labels.unreadable : null}>
            {actions}
          </Head>
          {loading ? (
            <LoadingRows />
          ) : failed ? (
            <EmptyState status="danger" title={labels.errorTitle} description={error === true ? undefined : error} onRetry={onRetry} retryLabel={labels.retry} className="flex-1 justify-center" />
          ) : (
            <EmptyState media={<FileTextIcon />} title={labels.noFileTitle} description={labels.noFileDescription} className="flex-1 justify-center" />
          )}
        </>
      )}
    </div>
  )
}

export { DataViewer, type DataFile, type DataIssue, type DataSheet, type DataViewerLabels, type DataViewerProps }
