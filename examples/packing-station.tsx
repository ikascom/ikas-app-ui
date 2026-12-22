"use client"

import * as React from "react"
import { BackpackIcon, CheckIcon, CoffeeIcon, GlassesIcon, OctagonAlertIcon, PackageCheckIcon, ScanBarcodeIcon, ShirtIcon, TriangleAlertIcon, Undo2Icon } from "lucide-react"

import { cn } from "@/lib/utils"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { InputGroup, InputGroupAddon, InputGroupInput } from "@/components/ui/input-group"
import { EmptyState } from "@/components/ikas/empty-state"
import { MediaThumb } from "@/components/ikas/media-thumb"
import { Page, PageHeader } from "@/components/ikas/page"

type Product = { title: string; option?: string; media: React.ReactNode }
type Order = { number: string; customer: string; note?: string; lines: { barcode: string; quantity: number }[] }

/** The store's products by barcode, so a wrong item is called by its name. */
const products: Record<string, Product> = {
  "8690001": { title: "Basic oversize tişört", option: "Siyah / M", media: <ShirtIcon /> },
  "8690002": { title: "Seramik kupa", media: <CoffeeIcon /> },
  "8690003": { title: "Günlük sırt çantası", media: <BackpackIcon /> },
  "8690004": { title: "Basic oversize tişört", option: "Siyah / L", media: <ShirtIcon /> },
  "8690005": { title: "Yuvarlak güneş gözlüğü", media: <GlassesIcon /> },
}

const orders: Order[] = [
  {
    number: "IK-1048",
    customer: "Elif Yılmaz, İstanbul",
    note: "Hediye paketi istiyor",
    lines: [
      { barcode: "8690001", quantity: 2 },
      { barcode: "8690002", quantity: 1 },
      { barcode: "8690003", quantity: 1 },
    ],
  },
  {
    number: "IK-1047",
    customer: "Mert Kaya, İzmir",
    lines: [
      { barcode: "8690004", quantity: 1 },
      { barcode: "8690005", quantity: 1 },
    ],
  },
  { number: "IK-1046", customer: "Zeynep Demir, Ankara", lines: [{ barcode: "8690002", quantity: 3 }] },
]

/** Print this as a barcode and stick it to the table: the box closes without touching the screen. */
const CLOSE_CODE = "KAPAT"

const nameOf = (barcode: string) => [products[barcode].title, products[barcode].option].filter(Boolean).join(", ")
const sizeOf = (order: Order) => order.lines.reduce((sum, line) => sum + line.quantity, 0)

/** Stands in for the request that marks the order as packed on your server. */
const saveBox = (number: string) => new Promise<string>((resolve) => setTimeout(() => resolve(number), 500))

type Answer = { tone: "ok" | "error" | "plain"; text: string; barcode?: string; id: number }

/** Keys go to the focused window only: when another window or the panel around the app has them, scans are lost. */
const subscribeFocus = (onChange: () => void) => {
  window.addEventListener("focus", onChange)
  window.addEventListener("blur", onChange)
  return () => {
    window.removeEventListener("focus", onChange)
    window.removeEventListener("blur", onChange)
  }
}

export default function PackingStationExample() {
  const [index, setIndex] = React.useState(0)
  /** Barcodes in the open box, in the order they went in. The counters and the undo both read this. */
  const [box, setBox] = React.useState<string[]>([])
  const [answer, setAnswer] = React.useState<Answer | null>(null)
  const [code, setCode] = React.useState("")
  const [closing, setClosing] = React.useState(false)
  const field = React.useRef<HTMLInputElement>(null)
  const heading = React.useRef<HTMLHeadingElement>(null)
  const doneRef = React.useRef<HTMLDivElement>(null)
  const listening = React.useSyncExternalStore(subscribeFocus, () => document.hasFocus(), () => true)

  const order = index < orders.length ? orders[index] : null
  const total = order ? sizeOf(order) : 0
  const complete = order !== null && box.length === total
  const countOf = (barcode: string) => box.filter((item) => item === barcode).length

  /** On a phone the field would open the keyboard over the list, so the order's name takes the focus there. */
  const listen = React.useCallback(() => {
    const target = window.matchMedia("(pointer: fine)").matches ? field.current : heading.current
    target?.focus({ preventScroll: true })
  }, [])

  // A new order, or the end of the queue: go on from there. On the first load only when the page already has the focus.
  React.useEffect(() => {
    if (!document.hasFocus()) return
    if (index < orders.length) listen()
    else doneRef.current?.focus()
  }, [index, listen])

  // A scanner types like a keyboard. The field gets its keys wherever the focus is, and Tab still walks through the screen.
  React.useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      const target = event.target as HTMLElement
      // Space presses the focused button; shortcuts belong to the browser.
      if (event.key.length !== 1 || event.key === " " || event.ctrlKey || event.metaKey || event.altKey) return
      if (target.closest("input, textarea, select, [contenteditable], [role=dialog]")) return
      field.current?.focus({ preventScroll: true })
    }
    function onClick(event: MouseEvent) {
      if ((event.target as HTMLElement).closest("button, a, input") || window.getSelection()?.toString()) return
      if (window.matchMedia("(pointer: fine)").matches) field.current?.focus({ preventScroll: true })
    }
    document.addEventListener("keydown", onKeyDown)
    document.addEventListener("click", onClick)
    return () => {
      document.removeEventListener("keydown", onKeyDown)
      document.removeEventListener("click", onClick)
    }
  }, [])

  // The id makes the same answer twice in a row a new answer.
  const say = (tone: Answer["tone"], text: string, barcode?: string) => setAnswer((last) => ({ tone, text, barcode, id: (last?.id ?? 0) + 1 }))

  /** Returns true when the item went into the box. */
  function add(barcode: string) {
    const line = order?.lines.find((item) => item.barcode === barcode)
    if (closing) say("error", "Paket kapanıyor. Birazdan yeniden okutun.")
    else if (!line) say("error", `${products[barcode] ? nameOf(barcode) : barcode} bu siparişte yok. Ürünü ayırın.`)
    else if (countOf(barcode) >= line.quantity) say("error", `${nameOf(barcode)} tamamdı, fazladan okutuldu. Ürünü ayırın.`, barcode)
    else {
      setBox([...box, barcode])
      say("ok", box.length + 1 === total ? "Hepsi tamam, paketi kapatabilirsiniz." : `${nameOf(barcode)}, ${countOf(barcode) + 1} / ${line.quantity}`, barcode)
      return true
    }
    return false
  }

  function addByHand(barcode: string, quantity: number) {
    const last = countOf(barcode) + 1 >= quantity
    // The button leaves with the last item.
    if (add(barcode) && last) listen()
  }

  function undo() {
    const barcode = box[box.length - 1]
    setBox(box.slice(0, -1))
    say("plain", `Geri alındı: ${nameOf(barcode)}. Ürünü paketten çıkarın.`, barcode)
    if (box.length === 1) listen()
  }

  async function close() {
    if (!order || closing) return
    if (!complete) return say("error", `${total - box.length} ürün eksik, paket kapanmaz.`)
    setClosing(true)
    try {
      await saveBox(order.number)
      const next = orders[index + 1]
      setIndex(index + 1)
      setBox([])
      say("plain", next ? `${order.number} kargoya hazır. Sıradaki ${next.number}, ${sizeOf(next)} ürün.` : `${order.number} kargoya hazır.`)
    } catch {
      say("error", "Paket kapatılamadı. Yeniden deneyin, okuttuklarınız duruyor.")
    }
    setClosing(false)
  }

  const tone = answer?.tone === "error" ? "error" : complete ? "ok" : "plain"

  return (
    <Page width="wide">
      <PageHeader
        title="Paketleme istasyonu"
        description={order ? "Barkodu okutun ya da yazıp Enter'a basın." : "Bugünün paketleri tamamlandı."}
        badges={<Badge>{order ? `${orders.length - index} paket bekliyor` : "Bekleyen paket yok"}</Badge>}
      />

      {order ? (
        <Card className="grid gap-0 py-0 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)]">
          <section
            aria-label="Açık paket"
            className={cn(
              "flex flex-col gap-5 p-5 transition-colors duration-150 sm:p-6",
              tone === "error" ? "bg-danger-subtle" : tone === "ok" ? "bg-success-subtle" : "bg-muted"
            )}
          >
            <div className="flex flex-col gap-1">
              <h2 ref={heading} tabIndex={-1} className="text-2xl font-semibold tabular-nums outline-none">
                {order.number}
              </h2>
              <p className="text-sm">{order.customer}</p>
              {order.note && <p className="text-sm font-semibold">Not: {order.note}</p>}
            </div>

            <form
              className="flex flex-col gap-2"
              onSubmit={(event) => {
                event.preventDefault()
                const scanned = code.trim()
                setCode("")
                if (scanned.toLocaleUpperCase("tr") === CLOSE_CODE) close()
                else if (scanned) add(scanned)
              }}
            >
              <InputGroup className="h-14 rounded-xl bg-card dark:bg-card">
                <InputGroupAddon className="pl-4">
                  <ScanBarcodeIcon aria-hidden className="size-6 text-icon" />
                </InputGroupAddon>
                <InputGroupInput
                  ref={field}
                  aria-label="Barkod"
                  aria-describedby="scan-listening"
                  placeholder="Barkodu okutun"
                  autoComplete="off"
                  inputMode="numeric"
                  enterKeyHint="done"
                  value={code}
                  onChange={(event) => setCode(event.target.value)}
                  className="h-full pl-3! text-lg tabular-nums md:text-lg"
                />
              </InputGroup>
              <p id="scan-listening" className="flex min-h-5 items-center gap-1.5 text-[13px]">
                {listening ? (
                  "Okutmaya hazır. Alana tıklamanız gerekmez."
                ) : (
                  <>
                    <TriangleAlertIcon aria-hidden className="size-4 shrink-0" />
                    Okutmalar bu ekrana gelmiyor. Ekrana bir kez tıklayın.
                  </>
                )}
              </p>
            </form>

            {/* Both regions are always in the page, so what lands in them is read out. A wrong item interrupts. */}
            <div className="flex min-h-24 flex-col items-start gap-2 text-lg leading-snug font-semibold">
              <div>
                <div role="alert">
                  {answer?.tone === "error" && (
                    <p key={answer.id} className="flex animate-in items-start gap-2 text-danger-subtle-foreground duration-150 fade-in-0">
                      <OctagonAlertIcon aria-hidden className="mt-0.5 size-5 shrink-0" />
                      {answer.text}
                    </p>
                  )}
                </div>
                <div role="status">
                  {!answer && <p>İlk ürünü okutun.</p>}
                  {answer && answer.tone !== "error" && (
                    <p key={answer.id} className={cn("flex animate-in items-start gap-2 duration-150 fade-in-0", answer.tone === "ok" && "text-success-subtle-foreground")}>
                      {answer.tone === "ok" && <CheckIcon aria-hidden className="mt-0.5 size-5 shrink-0" />}
                      {answer.text}
                    </p>
                  )}
                </div>
              </div>
              {box.length > 0 && (
                <Button type="button" variant="outline" disabled={closing} onClick={undo}>
                  <Undo2Icon data-icon="inline-start" />
                  Son ürünü geri al
                </Button>
              )}
            </div>

            <div className="mt-auto flex flex-col gap-3">
              <p className="flex items-baseline justify-between gap-3">
                <span className="text-3xl font-semibold tabular-nums">
                  <span className="sr-only">Pakette </span>
                  {box.length} / {total}
                </span>
                <span className="text-lg font-medium">{complete ? "Paket tamam" : `${total - box.length} ürün eksik`}</span>
              </p>
              <Button type="button" size="lg" className="h-12 text-base" disabled={!complete} loading={closing} onClick={close}>
                <PackageCheckIcon data-icon="inline-start" />
                {index + 1 < orders.length ? "Paketi kapat, sıradakine geç" : "Paketi kapat"}
              </Button>
              <p className="text-[13px]">
                Masadaki <span className="font-mono">{CLOSE_CODE}</span> barkodunu okutmak da paketi kapatır.
              </p>
            </div>
          </section>

          {/* The rows keep their place: a list that moves under the pointer gets the wrong item added by hand. */}
          <ul aria-label="Pakete girecek ürünler" className="divide-y max-lg:border-t lg:border-l">
            {order.lines.map(({ barcode, quantity }) => {
              const product = products[barcode]
              const count = countOf(barcode)
              const full = count >= quantity
              return (
                <li
                  key={barcode}
                  className={cn(
                    "flex min-h-20 items-center gap-3 px-4 py-3 transition-colors duration-150 sm:gap-4 sm:px-5",
                    answer?.barcode === barcode && (answer.tone === "error" ? "bg-danger-subtle" : "bg-muted")
                  )}
                >
                  <MediaThumb className="max-sm:hidden">{product.media}</MediaThumb>
                  <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                    <span className="text-base leading-snug font-medium">{product.title}</span>
                    {product.option && <span className="text-sm">{product.option}</span>}
                    <span className="font-mono text-[13px] text-muted-foreground">{barcode}</span>
                  </div>
                  {full ? (
                    <CheckIcon aria-hidden className="size-6 shrink-0 text-success-subtle-foreground" />
                  ) : (
                    <Button type="button" variant="outline" size="sm" aria-label={`Elle ekle: ${nameOf(barcode)}`} onClick={() => addByHand(barcode, quantity)}>
                      Elle ekle
                    </Button>
                  )}
                  <span className={cn("w-16 shrink-0 text-right text-2xl font-semibold tabular-nums", full && "text-success-subtle-foreground")}>
                    <span className="sr-only">Pakette </span>
                    {count} / {quantity}
                  </span>
                </li>
              )
            })}
          </ul>
        </Card>
      ) : (
        <Card ref={doneRef} tabIndex={-1} role="region" aria-label="Bekleyen paket kalmadı" className="outline-none">
          <EmptyState
            size="page"
            media={<PackageCheckIcon />}
            title="Bekleyen paket kalmadı"
            description={`${orders.length} sipariş paketlendi ve kargoya hazır. Yeni siparişler burada sıraya girer.`}
            actions={
              <Button
                type="button"
                variant="outline"
                onClick={() => {
                  setAnswer(null)
                  setIndex(0)
                }}
              >
                Yeni siparişleri getir
              </Button>
            }
          />
        </Card>
      )}
    </Page>
  )
}
