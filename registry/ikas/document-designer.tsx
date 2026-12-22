"use client"

import * as React from "react"
import { ChevronLeftIcon, ChevronRightIcon, DownloadIcon, FileCodeIcon, FileSpreadsheetIcon, FileTextIcon, LockIcon, PlusIcon, ReceiptTextIcon, TriangleAlertIcon, XIcon, type LucideIcon } from "lucide-react"
import { RadioGroup as RadioGroupPrimitive } from "radix-ui"

import { documentFileNames } from "@/lib/document-file-names"
import { formatCount, formatMoney as defaultFormatMoney } from "@/lib/store-format"
import { fillParts, type TextVariable, type VariableValues } from "@/lib/template-text"
import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog"
import { Field, FieldLabel, FieldTitle } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { Skeleton } from "@/components/ui/skeleton"
import { Switch } from "@/components/ui/switch"
import { Banner } from "@/components/ikas/banner"
import { EmptyState } from "@/components/ikas/empty-state"
import { SegmentedControl } from "@/components/ikas/segmented-control"
import { VariableField, insertVariable } from "@/components/ikas/variable-field"

/* Data ------------------------------------------------------------------- */

/** Order receipt, packing slip or shipping label. */
type DocumentKind = "receipt" | "packing" | "label"
type DocumentPart = "store" | "address" | "sku" | "price" | "check" | "note"

/** A line left empty on paper and filled in with a pen: who packed it, a signature. */
type DocumentBlank = { id: string; label: string; on: boolean }

/** What the merchant designs. Store this as it is. */
type DocumentDesign = {
  kind: DocumentKind
  /** Parts that are printed. One a document cannot have is ignored: a packing slip never shows prices. */
  parts: Record<DocumentPart, boolean>
  /** The merchant's own words, with variables written as `{id}`. */
  note: string
  blanks: DocumentBlank[]
}

type DocumentLine = {
  title: string
  /** The variant, e.g. "Siyah / M". */
  option?: string
  sku?: string
  quantity: number
  /** Price of one. */
  price: number
}

type DocumentOrder = {
  id: string
  /** Name in the sample picker, e.g. "3 ürünlü sipariş". */
  label: string
  /** Order number as customers know it. */
  number: string
  /** Order date, ready to read. */
  date: string
  /** Who gets the parcel. */
  name: string
  address: string[]
  phone?: string
  carrier?: string
  lines: DocumentLine[]
  /** Between the lines and the total: shipping, a discount as a negative amount. Without them the total is only the lines. */
  extras?: { label: string; amount: number }[]
  /** What the note's variables become. A missing one is named before anything is printed. */
  values: VariableValues
}

type DocumentStore = { name: string; address: string }

type PaperLabels = {
  kinds: Record<DocumentKind, string>
  product: string
  sku: string
  quantity: string
  amount: string
  total: string
  /** Instead of the total when no prices are printed. */
  pieces: (count: number) => string
  /** At the end of a page that is not the last. */
  continues: string
  /** Printed on every receipt and packing slip, so nobody takes one for an invoice. */
  legal: string
  recipient: string
  sampleBarcode: string
  /** Stands in for a variable without a value while the note is being written. */
  missingValue: (label: string) => string
}

const defaultPaperLabels: PaperLabels = {
  kinds: { receipt: "Sipariş fişi", packing: "Sevk fişi", label: "Kargo etiketi" },
  product: "Ürün",
  sku: "Stok kodu",
  quantity: "Adet",
  amount: "Tutar",
  total: "Toplam",
  pieces: (count) => `${formatCount(count)} parça`,
  continues: "Sonraki sayfada devam eder",
  legal: "Bilgi amaçlıdır, mali değeri yoktur.",
  recipient: "Alıcı",
  sampleBarcode: "ÖRNEK BARKOD",
  missingValue: (label) => `${label} yok`,
}

/**
 * Everything on paper is measured in `em`, and one `em` is a fixed share of the paper's width. So the preview on a
 * phone, the one on a wide screen and the printed sheet are the same drawing.
 */
const papers: Record<DocumentKind, { size: string; /** Millimetres. */ width: number; height: number; /** Paper width in `em`. */ em: number; parts: DocumentPart[]; /** Lines the note can take. */ note: number }> = {
  receipt: { size: "A4", width: 210, height: 297, em: 42, parts: ["store", "address", "sku", "price", "note"], note: 8 },
  packing: { size: "A4", width: 210, height: 297, em: 42, parts: ["store", "address", "sku", "check", "note"], note: 8 },
  label: { size: "100 × 150 mm", width: 100, height: 150, em: 37.2, parts: ["store", "note"], note: 3 },
}
const allKinds = Object.keys(papers) as DocumentKind[]
const MAX_BLANKS = 9

const shows = (design: DocumentDesign, part: DocumentPart) => design.parts[part] && papers[design.kind].parts.includes(part)
/** Kuruş do not add up exactly in floating point. */
const round = (amount: number) => Math.round(amount * 100) / 100

/* Pages ------------------------------------------------------------------ */

/** Average width of a letter in `em`, on the wide side: an estimate that is too long leaves white paper, one too short cuts a line. */
const LETTER = 0.54
/** Height of a line of text. */
const LINE = 1.45

/** Lines a text takes when it wraps at `width` em. */
function linesOf(text: string, width: number) {
  const fits = Math.max(1, Math.floor(width / LETTER))
  let lines = 1
  let used = 0
  for (const word of text.split(/\s+/)) {
    const next = used === 0 ? word.length : used + 1 + word.length
    if (next <= fits) used = next
    else {
      lines += (used === 0 ? 0 : 1) + Math.ceil(word.length / fits) - 1
      used = word.length % fits || Math.min(word.length, fits)
    }
  }
  return lines
}

const noteText = (design: DocumentDesign, order: DocumentOrder, variables: TextVariable[]) =>
  fillParts(design.note, variables, order.values)
    .map((part) => (part.missing ? "" : part.text))
    .join("")

function noteLines(design: DocumentDesign, order: DocumentOrder, variables: TextVariable[]) {
  if (!shows(design, "note") || !design.note.trim()) return 0
  const width = design.kind === "label" ? 19 : 32
  return noteText(design, order, variables)
    .split("\n")
    .reduce((sum, line) => sum + linesOf(line, width), 0)
}

const columns = (design: DocumentDesign) => {
  const [check, sku, price] = [shows(design, "check"), shows(design, "sku"), shows(design, "price")]
  return { check, sku, price, title: 35.6 - 3.2 - 0.8 - (check ? 2.2 : 0) - (sku ? 7 : 0) - (price ? 7 : 0) }
}

/**
 * Cuts the order's lines into pages. Heights are estimated from the text instead of measured, so a server without a
 * browser gets the same pages. A page keeps room for its footer, and the last one for the total, the blanks and the note.
 */
function paginate(design: DocumentDesign, order: DocumentOrder, store: DocumentStore, variables: TextVariable[], labels: PaperLabels): DocumentLine[][] {
  if (design.kind === "label") return [[]]
  const { sku, title, price } = columns(design)
  const { width, height, em } = papers[design.kind]
  const gap = 2
  // Padding, the two header lines, the table head, and a little air for rounded borders.
  const room = (em * height) / width - 6.4 - 2 * LINE - gap - 2.3 - gap - 1
  const address = shows(design, "address") ? (linesOf(order.name, 35.6) + order.address.reduce((sum, line) => sum + linesOf(line, 35.6), 0)) * LINE + gap : 0
  const legal = linesOf(`${store.name}, ${store.address} ${labels.legal}`, 35.6) * LINE
  const more = LINE + gap + legal
  const blanks = Math.ceil(design.blanks.filter((blank) => blank.on).slice(0, MAX_BLANKS).length / 3)
  const extras = price ? (order.extras?.length ?? 0) * (LINE + 0.3) : 0
  const note = Math.min(noteLines(design, order, variables), papers[design.kind].note)
  const end = extras + 1.2 * LINE + gap + (blanks ? blanks * 5.6 : 0) + (note ? note * 1.1 * LINE + 0.4 : 0) + legal
  const heightOf = (line: DocumentLine) => Math.max(Math.min(linesOf(`${line.title} ${line.option ?? ""}`, title), 3), sku ? Math.min(Math.ceil((line.sku ?? "").length / 9), 4) : 1, 1) * LINE + 0.95

  const pages: DocumentLine[][] = []
  let rest = order.lines
  for (;;) {
    const space = room - (pages.length === 0 ? address : 0)
    if (rest.reduce((sum, line) => sum + heightOf(line), 0) + end <= space || rest.length === 0) {
      pages.push(rest)
      return pages
    }
    let count = 0
    for (let used = more; count < rest.length && used + heightOf(rest[count]) <= space; count++) used += heightOf(rest[count])
    // Every line fits but the total does not: one line goes along, so the last page is not a total alone.
    if (count === rest.length) count = Math.max(1, count - 1)
    count = Math.max(1, count)
    pages.push(rest.slice(0, count))
    rest = rest.slice(count)
  }
}

/* Paper ------------------------------------------------------------------ */

type PaperProps = {
  design: DocumentDesign
  order: DocumentOrder
  store: DocumentStore
  variables: TextVariable[]
  formatMoney: (value: number) => string
  renderBarcode?: (order: DocumentOrder) => React.ReactNode
  labels: PaperLabels
  lines: DocumentLine[]
  page: number
  pages: number
  /** Marks what comes from the order, while the note is being written. */
  marking?: boolean
}

function Paper({ className, ...props }: PaperProps & { className?: string }) {
  const { width, height, em } = papers[props.design.kind]
  return (
    <div data-slot="document-paper" className={cn("light w-full [container-type:inline-size]", className)}>
      <div className="flex flex-col overflow-hidden bg-card text-left text-foreground" style={{ aspectRatio: `${width} / ${height}`, fontSize: `calc(100cqw / ${em})`, lineHeight: LINE }}>
        {props.design.kind === "label" ? <ShippingLabel {...props} /> : <Slip {...props} />}
      </div>
    </div>
  )
}

const rule = "border-foreground/20"

function Slip({ design, order, store, variables, formatMoney, labels, lines, page, pages, marking }: PaperProps) {
  const { check, sku, price } = columns(design)
  const last = page === pages - 1
  const blanks = design.blanks.filter((blank) => blank.on).slice(0, MAX_BLANKS)
  const total = round(order.lines.reduce((sum, line) => sum + line.price * line.quantity, 0) + (order.extras ?? []).reduce((sum, extra) => sum + extra.amount, 0))

  return (
    <div className="flex h-full flex-col gap-[2em] p-[3.2em]">
      <div className="flex items-start justify-between gap-[2.4em]">
        <span className="min-w-0 truncate text-[1.5em] leading-tight font-bold tracking-tight">{shows(design, "store") ? store.name : labels.kinds[design.kind]}</span>
        <span className="shrink-0 text-right">
          <span className="block font-semibold">{order.number}</span>
          {order.date}
          {pages > 1 && ` · ${page + 1} / ${pages}`}
        </span>
      </div>
      {page === 0 && shows(design, "address") && (
        <div className="break-words">
          <span className="block font-semibold">{order.name}</span>
          {order.address.map((line, index) => (
            <span key={index} className="block">
              {line}
            </span>
          ))}
        </div>
      )}
      {(lines.length > 0 || page === 0) && (
        <table className="w-full table-fixed border-collapse">
          <thead>
            <tr className={cn("border-b text-left *:pb-[0.6em] *:font-medium", rule)}>
              {check && (
                <th className="w-[2.2em]">
                  <span className="sr-only">✓</span>
                </th>
              )}
              <th>{labels.product}</th>
              {sku && <th className="w-[7em]">{labels.sku}</th>}
              <th className="w-[3.2em] text-right">{labels.quantity}</th>
              {price && <th className="w-[7em] text-right">{labels.amount}</th>}
            </tr>
          </thead>
          <tbody className="tabular-nums">
            {lines.map((line, index) => (
              <tr key={index} className={cn("border-b align-top *:py-[0.4em]", rule)}>
                {check && (
                  <td>
                    <span className="mt-[0.2em] block size-[1em] rounded-[0.2em] border border-foreground/60" />
                  </td>
                )}
                <td className="pr-[0.8em]">
                  <span className="line-clamp-3 break-words">
                    <span className="font-medium">{line.title}</span> {line.option}
                  </span>
                </td>
                {sku && (
                  <td className="pr-[0.6em]">
                    <span className="line-clamp-4 break-all">{line.sku}</span>
                  </td>
                )}
                <td className="text-right">{formatCount(line.quantity)}</td>
                {price && <td className="text-right whitespace-nowrap">{formatMoney(round(line.price * line.quantity))}</td>}
              </tr>
            ))}
          </tbody>
        </table>
      )}
      {last ? (
        <div className="tabular-nums">
          {price &&
            order.extras?.map((extra, index) => (
              <div key={index} className="flex justify-between gap-[1em] pb-[0.3em]">
                <span className="truncate">{extra.label}</span>
                <span>{formatMoney(extra.amount)}</span>
              </div>
            ))}
          <div className="flex justify-between gap-[1em] text-[1.2em] font-semibold">
            <span>{price ? labels.total : labels.pieces(order.lines.reduce((sum, line) => sum + line.quantity, 0))}</span>
            {price && <span>{formatMoney(total)}</span>}
          </div>
        </div>
      ) : (
        <span className="text-right">{labels.continues}</span>
      )}
      <div className="mt-auto flex flex-col gap-[0.4em]">
        {last && blanks.length > 0 && (
          <div className="mb-[1.2em] grid grid-cols-3 gap-x-[2em] gap-y-[1.6em]">
            {blanks.map((blank) => (
              <span key={blank.id} className="flex min-w-0 flex-col">
                <span className="h-[2em] border-b border-foreground/50" />
                <span className="truncate pt-[0.4em]">{blank.label}</span>
              </span>
            ))}
          </div>
        )}
        {last && <Note design={design} order={order} variables={variables} labels={labels} marking={marking} className="line-clamp-8 text-[1.1em]" />}
        <span className="break-words text-muted-foreground">
          {store.name}, {store.address} {labels.legal}
        </span>
      </div>
    </div>
  )
}

/** The merchant's own words. While they are being written, what comes from the order is marked. */
function Note({ design, order, variables, labels, marking, className }: Pick<PaperProps, "design" | "order" | "variables" | "labels" | "marking"> & { className: string }) {
  if (!shows(design, "note") || !design.note.trim()) return null
  return (
    <span className={cn("break-words whitespace-pre-line", className)}>
      {fillParts(design.note, variables, order.values).map((part, index) => {
        if (part.missing)
          return marking ? (
            <mark key={index} className="rounded-[0.3em] bg-warning-subtle px-[0.2em] text-warning-subtle-foreground">
              {labels.missingValue(part.text)}
            </mark>
          ) : null
        return part.variable && !part.unknown ? (
          <span key={index} className={cn("rounded-[0.3em] transition-colors duration-150 motion-reduce:transition-none", marking && "bg-info-subtle text-info-subtle-foreground")}>
            {part.text}
          </span>
        ) : (
          <React.Fragment key={index}>{part.text}</React.Fragment>
        )
      })}
    </span>
  )
}

function ShippingLabel({ design, order, store, variables, renderBarcode, labels, marking }: PaperProps) {
  // The address must never be cut. A long one gets smaller letters.
  const long = order.address.reduce((sum, line) => sum + linesOf(line, 21), 0) + linesOf(order.name, 15) > 6
  return (
    <div className="flex h-full flex-col">
      <div className="flex shrink-0 items-center justify-between gap-[1em] border-b-[0.2em] border-foreground px-[2.4em] py-[1.4em]">
        <span className="min-w-0 truncate text-[1.8em] leading-tight font-bold">{order.carrier}</span>
        <span className="text-[1.3em] font-semibold">1 / 1</span>
      </div>
      <div className="flex shrink-0 flex-col gap-[0.4em] border-b-[0.2em] border-foreground px-[2.4em] py-[1.8em] break-words">
        <span className="text-[1.2em]">{labels.recipient}</span>
        <span className={cn("leading-tight font-bold", long ? "text-[1.6em]" : "text-[2em]")}>{order.name}</span>
        {order.address.map((line, index) => (
          <span key={index} className={cn("leading-snug", long ? "text-[1.2em]" : "text-[1.5em]")}>
            {line}
          </span>
        ))}
        {order.phone && <span className="text-[1.3em] font-semibold tabular-nums">{order.phone}</span>}
      </div>
      <div className="flex min-h-0 flex-1 flex-col items-center justify-center gap-[0.8em] overflow-hidden px-[2.4em] py-[1em]">
        {renderBarcode ? (
          renderBarcode(order)
        ) : (
          <>
            <SampleBars />
            <span className="font-mono text-[1.2em]">{labels.sampleBarcode}</span>
          </>
        )}
      </div>
      <div className="flex shrink-0 items-end justify-between gap-[1.6em] border-t-[0.2em] border-foreground px-[2.4em] py-[1.4em]">
        <span className="flex min-w-0 flex-col">
          {shows(design, "store") && <span className="truncate text-[1.2em] font-semibold">{store.name}</span>}
          <Note design={design} order={order} variables={variables} labels={labels} marking={marking} className="line-clamp-3 text-[1.2em]" />
        </span>
        <span className="text-[1.2em] font-semibold whitespace-nowrap">{order.number}</span>
      </div>
    </div>
  )
}

const barWidths = [3, 1, 1, 2, 3, 1, 2, 2, 1, 1, 3, 2, 1, 3, 1, 1, 2, 1, 3, 2, 2, 1, 1, 3, 1, 2, 3, 1, 1, 2, 2, 3, 1, 1, 3, 1, 2, 1, 2, 3]

/** Only a picture that no scanner reads. A real label gets its barcode from the carrier. */
function SampleBars() {
  return (
    <span aria-hidden className="flex h-[8em] min-h-0 shrink justify-center">
      {barWidths.map((width, index) => (
        <span key={index} className={index % 2 ? undefined : "bg-foreground"} style={{ width: `${width * 0.36}em` }} />
      ))}
    </span>
  )
}

type DocumentPagesProps = Omit<React.ComponentProps<"div">, "children"> & {
  /** The saved design. */
  design: DocumentDesign
  /** The order to print. */
  order: DocumentOrder
  store: DocumentStore
  /** The same variables the designer was given. */
  variables: TextVariable[]
  /** Writes prices. Turkish lira by default. */
  formatMoney?: (value: number) => string
  /** The carrier's barcode image for a shipping label. Without it a sample is drawn, marked as one. */
  renderBarcode?: (order: DocumentOrder) => React.ReactNode
  /** Replaces the Turkish texts on paper. Pass only the ones you change. */
  labels?: Partial<PaperLabels>
}

/**
 * Every page of one order, as the designer previews it, each as wide as its parent. For the page your server turns
 * into a PDF or the browser prints: give the parent the paper's width, 210mm or 100mm.
 */
function DocumentPages({ design, order, store, variables, formatMoney = defaultFormatMoney, renderBarcode, labels: labelsProp, className, ...props }: DocumentPagesProps) {
  const labels = { ...defaultPaperLabels, ...labelsProp }
  const pages = paginate(design, order, store, variables, labels)
  return (
    <div data-slot="document-pages" className={cn("flex w-full flex-col print:block", className)} {...props}>
      {pages.map((lines, page) => (
        <Paper key={page} {...{ design, order, store, variables, formatMoney, renderBarcode, labels, lines, page }} pages={pages.length} className="break-inside-avoid not-last:break-after-page" />
      ))}
    </div>
  )
}

/* Designer --------------------------------------------------------------- */

type DocumentDesignerLabels = PaperLabels & {
  kind: string
  settings: string
  preview: string
  /** Name of the narrow layout's switch between settings and preview. */
  view: string
  parts: string
  partNames: Record<DocumentPart, string>
  note: string
  blanks: string
  blankName: string
  blankPlaceholder: string
  addBlank: string
  removeBlank: (name: string) => string
  /** A variable some sample orders have no value for. */
  gap: (variable: string, orders: string[]) => string
  /** The note is longer than the paper has room for. */
  noteTooLong: (lines: number) => string
  lockedLabel: string
  lockedSlip: string
  sample: string
  page: (page: number, pages: number) => string
  previousPage: string
  nextPage: string
  retry: string
  errorTitle: string
  errorDescription: string
  emptyTitle: string
  emptyDescription: string
}

const defaultLabels: Omit<DocumentDesignerLabels, keyof PaperLabels> = {
  kind: "Belge",
  settings: "Ayarlar",
  preview: "Önizleme",
  view: "Görünüm",
  parts: "Belgede görünsün",
  partNames: { store: "Mağaza adı", address: "Teslimat adresi", sku: "Stok kodu", price: "Fiyatlar", check: "Toplama kutucuğu", note: "Alt not" },
  note: "Alt not",
  blanks: "Elle doldurulacak alanlar",
  blankName: "Yeni alanın adı",
  blankPlaceholder: "Örneğin raf no",
  addBlank: "Alanı ekle",
  removeBlank: (name) => `${name} alanını kaldır`,
  gap: (variable, orders) => `${variable} ${orders.slice(0, 3).join(", ")}${orders.length > 3 ? ` ve ${orders.length - 3} siparişte daha` : " siparişinde"} yok, yeri boş kalır.`,
  noteTooLong: (lines) => `Not kâğıda sığmıyor, ilk ${lines} satırı basılır.`,
  lockedLabel: "Barkod ve alıcı bilgisi kargo firmasının ölçüsündedir, yeri değişmez.",
  lockedSlip: "“Mali değeri yoktur” satırı her belgede durur. Fatura e-fatura hizmetinizden kesilir.",
  sample: "Örnek sipariş",
  page: (page, pages) => `Sayfa ${page} / ${pages}`,
  previousPage: "Önceki sayfa",
  nextPage: "Sonraki sayfa",
  retry: "Tekrar dene",
  errorTitle: "Örnek siparişler yüklenemedi",
  errorDescription: "Ayarlarınız duruyor. Bağlantınızı kontrol edip tekrar deneyin.",
  emptyTitle: "Önizleme için sipariş yok",
  emptyDescription: "Belgeyi şimdiden düzenleyebilirsiniz. İlk siparişiniz gelince burada görünür.",
}

type DocumentDesignerProps = Omit<React.ComponentProps<"div">, "children"> & {
  value: DocumentDesign
  onValueChange: (value: DocumentDesign) => void
  /** Two to four real orders to try it with. Include a long one: that is where layouts break. */
  orders: DocumentOrder[]
  /** Printed at the top and in the last line. */
  store: DocumentStore
  /** Variables the note can use, in button order. */
  variables: TextVariable[]
  /** Documents your app can print. */
  kinds?: DocumentKind[]
  /** Right end of the toolbar, e.g. `DocumentExport`. */
  actions?: React.ReactNode
  /** The sample orders are on their way. */
  loading?: boolean
  /** The sample orders could not be loaded. `true` uses the default text; a string or node replaces it. */
  error?: React.ReactNode
  /** Adds "Tekrar dene" to that error. Set `loading` while it runs. */
  onRetry?: () => void
  /** Writes prices. Turkish lira by default. */
  formatMoney?: (value: number) => string
  /** The carrier's barcode image for a shipping label. Without it a sample is drawn, marked as one. */
  renderBarcode?: (order: DocumentOrder) => React.ReactNode
  /** Replaces the Turkish texts, on paper too. Pass only the ones you change. */
  labels?: Partial<DocumentDesignerLabels>
}

/**
 * Receipt, packing slip and shipping label on paper with its real proportions and a real order on it. Parts are
 * switched on and off, not dragged: a slip has to print right every time.
 */
function DocumentDesigner({
  value,
  onValueChange,
  orders,
  store,
  variables,
  kinds = allKinds,
  actions,
  loading = false,
  error,
  onRetry,
  formatMoney = defaultFormatMoney,
  renderBarcode,
  labels: labelsProp,
  className,
  ...props
}: DocumentDesignerProps) {
  const labels = { ...defaultPaperLabels, ...defaultLabels, ...labelsProp }
  const id = React.useId()
  const panel = React.useRef<HTMLDivElement>(null)
  const [view, setView] = React.useState<"settings" | "preview">("settings")
  const [orderId, setOrderId] = React.useState<string>()
  const [page, setPage] = React.useState(0)
  const [marking, setMarking] = React.useState(false)
  const [blank, setBlank] = React.useState("")

  const paper = papers[value.kind]
  const order = orders.find((item) => item.id === orderId) ?? (orders[0] as DocumentOrder | undefined)
  const pages = order ? paginate(value, order, store, variables, labels) : []
  const at = Math.min(page, pages.length - 1)
  const noted = shows(value, "note")
  // Every order is checked and not only the one on screen: the gap shows up on the one nobody looked at.
  const gaps = noted
    ? variables.flatMap((variable) => {
        const short = orders.filter((item) => fillParts(value.note, [variable], item.values).some((part) => part.missing))
        return short.length > 0 ? [labels.gap(variable.label, short.map((item) => item.number))] : []
      })
    : []
  const warnings = [...gaps, ...(orders.some((item) => noteLines(value, item, variables) > paper.note) ? [labels.noteTooLong(paper.note)] : [])]

  function addBlank() {
    const label = blank.trim()
    if (!label || value.blanks.length >= MAX_BLANKS) return
    onValueChange({ ...value, blanks: [...value.blanks, { id: `yeni-${Math.random().toString(36).slice(2, 10)}`, label, on: true }] })
    setBlank("")
  }

  function removeBlank(index: number) {
    const blanks = value.blanks.filter((_, other) => other !== index)
    onValueChange({ ...value, blanks })
    // The pressed button is gone; go on from the one that took its place.
    requestAnimationFrame(() => (panel.current?.querySelectorAll<HTMLElement>("[data-remove-blank]")[Math.min(index, blanks.length - 1)] ?? document.getElementById(`${id}-blank`))?.focus())
  }

  return (
    <div data-slot="document-designer" className={cn("@container w-full min-w-0 overflow-hidden rounded-xl bg-card shadow-card", className)} {...props}>
      <div className="flex min-h-14 flex-wrap items-center justify-between gap-x-3 gap-y-2 border-b px-4 py-2.5">
        {kinds.length > 1 ? (
          <SegmentedControl
            mode="radio"
            aria-label={labels.kind}
            value={value.kind}
            onValueChange={(kind) => {
              setPage(0)
              onValueChange({ ...value, kind })
            }}
            options={kinds.map((kind) => ({ value: kind, label: labels.kinds[kind] }))}
          />
        ) : (
          <h2 className="text-sm font-medium">{labels.kinds[value.kind]}</h2>
        )}
        {actions}
      </div>
      <div className="flex border-b px-4 py-2.5 @3xl:hidden">
        <SegmentedControl
          size="sm"
          aria-label={labels.view}
          value={view}
          onValueChange={setView}
          options={[
            { value: "settings", label: labels.settings },
            { value: "preview", label: labels.preview },
          ]}
        />
      </div>
      <div className="grid @3xl:h-[46rem] @3xl:grid-cols-[18rem_minmax(0,1fr)]">
        <div ref={panel} role="group" aria-label={labels.settings} className={cn("flex min-h-0 min-w-0 flex-col gap-6 overflow-y-auto overscroll-contain p-5 @3xl:border-r", view !== "settings" && "@max-3xl:hidden")}>
          <div role="group" aria-labelledby={`${id}-parts`} className="flex flex-col gap-1">
            <h3 id={`${id}-parts`} className="pb-1 text-sm font-medium">
              {labels.parts}
            </h3>
            {paper.parts.map((part) => (
              <label key={part} htmlFor={`${id}-${part}`} className="flex h-9 items-center justify-between gap-4 text-sm">
                {labels.partNames[part]}
                <Switch id={`${id}-${part}`} checked={value.parts[part]} onCheckedChange={(on) => onValueChange({ ...value, parts: { ...value.parts, [part]: on } })} />
              </label>
            ))}
          </div>
          {noted && (
            <Field>
              <FieldLabel htmlFor={`${id}-text`}>{labels.note}</FieldLabel>
              <VariableField
                id={`${id}-text`}
                value={value.note}
                variables={variables}
                onValueChange={(note) => onValueChange({ ...value, note })}
                onFocus={() => setMarking(true)}
                onBlur={() => setMarking(false)}
                aria-describedby={warnings.length > 0 ? `${id}-warnings` : undefined}
              />
              <div id={`${id}-warnings`} role="status" className="flex flex-col gap-1 text-[13px] text-warning-subtle-foreground empty:hidden">
                {warnings.map((warning) => (
                  <p key={warning} className="flex items-start gap-1.5">
                    <TriangleAlertIcon aria-hidden className="mt-0.5 size-3.5 shrink-0" />
                    <span className="min-w-0 break-words">{warning}</span>
                  </p>
                ))}
              </div>
            </Field>
          )}
          {value.kind !== "label" && (
            <Field aria-labelledby={`${id}-blanks`}>
              <FieldTitle id={`${id}-blanks`}>{labels.blanks}</FieldTitle>
              {value.blanks.length > 0 && (
                <ul className="flex flex-col">
                  {value.blanks.map((item, index) => (
                    <li key={item.id} className="flex h-9 items-center gap-2.5">
                      <Checkbox id={`${id}-${item.id}`} checked={item.on} onCheckedChange={(on) => onValueChange({ ...value, blanks: value.blanks.map((other) => (other.id === item.id ? { ...other, on: on === true } : other)) })} />
                      <label htmlFor={`${id}-${item.id}`} className="min-w-0 flex-1 truncate text-sm">
                        {item.label}
                      </label>
                      <Button type="button" variant="ghost" size="icon-xs" data-remove-blank="" aria-label={labels.removeBlank(item.label)} className="text-icon" onClick={() => removeBlank(index)}>
                        <XIcon />
                      </Button>
                    </li>
                  ))}
                </ul>
              )}
              {value.blanks.length < MAX_BLANKS && (
                <div className="flex gap-1.5">
                  <Input
                    id={`${id}-blank`}
                    aria-label={labels.blankName}
                    placeholder={labels.blankPlaceholder}
                    maxLength={40}
                    value={blank}
                    onChange={(event) => setBlank(event.target.value)}
                    onKeyDown={(event) => {
                      if (event.key !== "Enter" || event.nativeEvent.isComposing) return
                      event.preventDefault()
                      addBlank()
                    }}
                  />
                  <Button type="button" variant="outline" size="icon" aria-label={labels.addBlank} onClick={addBlank}>
                    <PlusIcon />
                  </Button>
                </div>
              )}
            </Field>
          )}
          <p className="mt-auto flex items-start gap-2 text-[13px] text-muted-foreground">
            <LockIcon aria-hidden className="mt-0.5 size-3.5 shrink-0" />
            {value.kind === "label" ? labels.lockedLabel : labels.lockedSlip}
          </p>
        </div>

        <div role="group" aria-label={labels.preview} aria-busy={loading || undefined} className={cn("flex min-h-0 min-w-0 flex-col items-center gap-4 overflow-y-auto bg-foreground/[0.04] p-4 @md:p-6", view !== "preview" && "@max-3xl:hidden")}>
          {loading ? (
            <Skeleton className="my-auto w-full max-w-105 rounded-none" style={{ aspectRatio: `${paper.width} / ${paper.height}` }} />
          ) : error ? (
            <EmptyState className="my-auto" status="danger" title={labels.errorTitle} description={error === true ? labels.errorDescription : error} onRetry={onRetry} retryLabel={labels.retry} />
          ) : !order ? (
            <EmptyState className="my-auto" media={<ReceiptTextIcon />} title={labels.emptyTitle} description={labels.emptyDescription} />
          ) : (
            <>
              <div className="flex w-full flex-wrap items-center justify-between gap-x-3 gap-y-2">
                <SegmentedControl
                  size="sm"
                  mode="radio"
                  aria-label={labels.sample}
                  value={order.id}
                  onValueChange={(next) => {
                    setPage(0)
                    setOrderId(next)
                  }}
                  options={orders.map((item) => ({ value: item.id, label: item.label }))}
                />
                <span className="flex min-h-7 items-center gap-1 text-[13px] text-muted-foreground tabular-nums">
                  {pages.length > 1 && (
                    <Button type="button" variant="ghost" size="icon-xs" aria-label={labels.previousPage} disabled={at === 0} onClick={() => setPage(at - 1)}>
                      <ChevronLeftIcon />
                    </Button>
                  )}
                  <span role="status">{pages.length > 1 ? labels.page(at + 1, pages.length) : paper.size}</span>
                  {pages.length > 1 && (
                    <Button type="button" variant="ghost" size="icon-xs" aria-label={labels.nextPage} disabled={at === pages.length - 1} onClick={() => setPage(at + 1)}>
                      <ChevronRightIcon />
                    </Button>
                  )}
                </span>
              </div>
              <Paper
                design={value}
                order={order}
                store={store}
                variables={variables}
                formatMoney={formatMoney}
                renderBarcode={renderBarcode}
                labels={labels}
                lines={pages[at]}
                page={at}
                pages={pages.length}
                marking={marking}
                className={cn("shrink-0 shadow-overlay", value.kind === "label" ? "max-w-93" : "max-w-105")}
              />
            </>
          )}
        </div>
      </div>
    </div>
  )
}

/* Export ----------------------------------------------------------------- */

type DocumentExportFormat = "pdf" | "csv" | "xml"

type DocumentExportScope = {
  id: string
  label: string
  /** Orders in it. */
  count: number
  /** The order's values, for the file name of a scope with one order. Without it `values` of the dialog is used. */
  values?: VariableValues
}

type DocumentExportRequest = {
  format: DocumentExportFormat
  /** Id of the chosen scope. */
  scope: string
  /** One file per order, in a zip. */
  split: boolean
  /** Name of the file the merchant downloads; ends with .zip when `split`. */
  fileName: string
  /** Name of each file when `split`, still with its variables. Fill it with `documentFileNames`. */
  nameTemplate: string
}

type DocumentExportLabels = {
  trigger: string
  title: string
  description: string
  format: string
  formats: Record<DocumentExportFormat, { label: string; use: string }>
  scope: string
  files: string
  oneFile: string
  splitFiles: string
  fileName: string
  /** File name without its ending when many orders go into one file or one zip. */
  bundle: (count: number) => string
  orders: (count: number) => string
  /** After the first file's name, for a zip. */
  moreFiles: (count: number) => string
  nothing: string
  download: (format: string) => string
  retry: string
  error: string
  errorDescription: string
}

const defaultExportLabels: DocumentExportLabels = {
  trigger: "Dışa aktar",
  title: "Belgeleri dışa aktar",
  description: "Dosyayı ne için kullanacağınızı seçin.",
  format: "Dosya türü",
  formats: {
    pdf: { label: "PDF", use: "Yazdırmak, müşteriye göndermek" },
    csv: { label: "CSV", use: "Excel'de açıp hesaplamak" },
    xml: { label: "XML", use: "Muhasebe ya da depo programına vermek" },
  },
  scope: "Hangi siparişler",
  files: "Dosya",
  oneFile: "Hepsi tek dosyada",
  splitFiles: "Her sipariş ayrı",
  fileName: "Dosya adı",
  bundle: (count) => `${count}-siparis`,
  orders: (count) => `${formatCount(count)} sipariş`,
  moreFiles: (count) => `ve ${formatCount(count)} dosya daha, zip içinde`,
  nothing: "Bu seçimde sipariş yok.",
  download: (format) => `${format} indir`,
  retry: "Tekrar dene",
  error: "Dosya hazırlanamadı",
  errorDescription: "Seçimleriniz duruyor. Bağlantınızı kontrol edip tekrar deneyin.",
}

const formatIcons: Record<DocumentExportFormat, LucideIcon> = { pdf: FileTextIcon, csv: FileSpreadsheetIcon, xml: FileCodeIcon }
const allFormats = Object.keys(formatIcons) as DocumentExportFormat[]

type DocumentExportProps = {
  /** Sets of orders to choose from, two to four. The first one starts selected. */
  scopes: DocumentExportScope[]
  /** Pieces a file name can be built from. */
  variables: TextVariable[]
  /** One order's values for those pieces, to show the resulting name. */
  values: VariableValues
  /** Makes and downloads the file: the kit has no PDF or zip library. Return the promise: the button waits for it, and a rejection is shown with a retry. */
  onExport: (request: DocumentExportRequest) => unknown
  /** Formats your app can make. */
  formats?: DocumentExportFormat[]
  /** File name the field starts with. */
  defaultNameTemplate?: string
  /** Turns the trigger button off, e.g. while the design is not saved. */
  disabled?: boolean
  /** Replaces the Turkish texts. Pass only the ones you change. */
  labels?: Partial<DocumentExportLabels>
}

/** A button and its dialog. Asks what the file is for: the use decides the format, and the file's own name shows the result. */
function DocumentExport({ scopes, variables, values, onExport, formats = allFormats, defaultNameTemplate = "{no}-{belge}", disabled, labels: labelsProp }: DocumentExportProps) {
  const labels = { ...defaultExportLabels, ...labelsProp }
  const id = React.useId()
  const nameField = React.useRef<HTMLInputElement>(null)
  const running = React.useRef(false)
  const mounted = React.useRef(true)
  const [open, setOpen] = React.useState(false)
  const [picked, setPicked] = React.useState<DocumentExportFormat>()
  const [scopeId, setScopeId] = React.useState<string>()
  const [split, setSplit] = React.useState(false)
  const [template, setTemplate] = React.useState(defaultNameTemplate)
  const [busy, setBusy] = React.useState(false)
  const [failure, setFailure] = React.useState<string | null>(null)
  React.useEffect(() => {
    mounted.current = true
    return () => {
      mounted.current = false
    }
  }, [])

  const format = picked && formats.includes(picked) ? picked : formats[0]
  const scope = scopes.find((item) => item.id === scopeId) ?? (scopes[0] as DocumentExportScope | undefined)
  const count = scope?.count ?? 0
  const many = count > 1
  const apart = many && split
  const [named] = documentFileNames(template, variables, [scope?.values ?? values], format)
  // One file for many orders cannot carry one order's number.
  const bundle = documentFileNames(labels.bundle(count), [], [{}], apart ? "zip" : format)[0]

  /** Any other choice is a new request, so the old error no longer applies. */
  const choose = (change: () => void) => {
    setFailure(null)
    change()
  }

  async function run() {
    if (running.current || !scope) return
    running.current = true
    setBusy(true)
    setFailure(null)
    try {
      await onExport({ format, scope: scope.id, split: apart, fileName: many ? bundle : named, nameTemplate: template })
      if (mounted.current) setOpen(false)
    } catch (reason) {
      if (!mounted.current) return
      setFailure(reason instanceof Error && reason.message ? reason.message : labels.errorDescription)
      // A long export may fail after the dialog was closed; the merchant still has to know.
      setOpen(true)
    } finally {
      running.current = false
      if (mounted.current) setBusy(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button type="button" disabled={disabled} loading={busy && !open}>
          <DownloadIcon data-icon="inline-start" data-anim="drop" />
          {labels.trigger}
        </Button>
      </DialogTrigger>
      <DialogContent className="max-h-[calc(100dvh-2rem)] overflow-y-auto sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{labels.title}</DialogTitle>
          <DialogDescription>{labels.description}</DialogDescription>
        </DialogHeader>
        <div className="flex min-w-0 flex-col gap-5">
          <RadioGroupPrimitive.Root aria-label={labels.format} value={format} onValueChange={(next) => choose(() => setPicked(next as DocumentExportFormat))} disabled={busy} className="flex flex-col gap-1.5">
            {formats.map((key) => {
              const Icon = formatIcons[key]
              return (
                <RadioGroupPrimitive.Item
                  key={key}
                  value={key}
                  className="flex items-center gap-3 rounded-lg px-3 py-2.5 text-left shadow-[inset_0_0_0_1px_var(--border)] transition-[background-color,box-shadow] duration-150 outline-none hover:bg-muted/60 focus-visible:ring-3 focus-visible:ring-ring/40 data-checked:bg-muted data-checked:shadow-[inset_0_0_0_1.5px_var(--foreground)] motion-reduce:transition-none"
                >
                  <Icon aria-hidden className="size-5 shrink-0 text-icon" strokeWidth={1.5} />
                  <span className="flex min-w-0 flex-col">
                    <span className="text-sm font-medium">{labels.formats[key].label}</span>
                    <span className="text-[13px] text-muted-foreground">{labels.formats[key].use}</span>
                  </span>
                </RadioGroupPrimitive.Item>
              )
            })}
          </RadioGroupPrimitive.Root>
          {scope && scopes.length > 1 && (
            <Field>
              <FieldTitle>{labels.scope}</FieldTitle>
              <SegmentedControl size="sm" mode="radio" aria-label={labels.scope} value={scope.id} onValueChange={(next) => choose(() => setScopeId(next))} options={scopes.map((item) => ({ value: item.id, label: item.label }))} />
            </Field>
          )}
          {many && (
            <Field>
              <FieldTitle>{labels.files}</FieldTitle>
              <SegmentedControl
                size="sm"
                mode="radio"
                aria-label={labels.files}
                value={split ? "split" : "one"}
                onValueChange={(next) => choose(() => setSplit(next === "split"))}
                options={[
                  { value: "one", label: labels.oneFile },
                  { value: "split", label: labels.splitFiles },
                ]}
              />
            </Field>
          )}
          {(count === 1 || apart) && (
            <Field>
              <FieldLabel htmlFor={`${id}-name`}>{labels.fileName}</FieldLabel>
              <Input ref={nameField} id={`${id}-name`} value={template} onChange={(event) => choose(() => setTemplate(event.target.value))} />
              <div className="flex flex-wrap gap-1">
                {variables.map((variable) => (
                  <Button
                    key={variable.id}
                    type="button"
                    variant="ghost"
                    size="xs"
                    onMouseDown={(event) => event.preventDefault()}
                    onClick={() => {
                      if (nameField.current) insertVariable(nameField.current, variable.id)
                    }}
                  >
                    <PlusIcon data-icon="inline-start" />
                    {variable.label}
                  </Button>
                ))}
              </div>
            </Field>
          )}
          <p role="status" className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-0.5 rounded-lg bg-muted px-3 py-2.5 text-[13px]">
            {count === 0 ? (
              <span>{labels.nothing}</span>
            ) : (
              <>
                <span className="min-w-0 font-medium break-all">{many && !apart ? bundle : named}</span>
                <span className="text-muted-foreground">{apart ? labels.moreFiles(count - 1) : labels.orders(count)}</span>
              </>
            )}
          </p>
          {failure && (
            <Banner status="danger" title={labels.error}>
              {failure}
            </Banner>
          )}
        </div>
        <DialogFooter>
          <Button type="button" disabled={count === 0} loading={busy} onClick={run}>
            {failure ? labels.retry : labels.download(labels.formats[format].label)}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

export {
  DocumentDesigner,
  DocumentExport,
  DocumentPages,
  type DocumentBlank,
  type DocumentDesign,
  type DocumentDesignerLabels,
  type DocumentDesignerProps,
  type DocumentExportFormat,
  type DocumentExportLabels,
  type DocumentExportProps,
  type DocumentExportRequest,
  type DocumentExportScope,
  type DocumentKind,
  type DocumentLine,
  type DocumentOrder,
  type DocumentPagesProps,
  type DocumentPart,
  type DocumentStore,
}
