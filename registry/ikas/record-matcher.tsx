"use client"

import * as React from "react"
import { CheckIcon, LinkIcon, ListChecksIcon, RotateCwIcon, SearchIcon, Undo2Icon, XIcon } from "lucide-react"

import { cn } from "@/lib/utils"
import { foldText, formatCount, formatMoney as defaultFormatMoney } from "@/lib/store-format"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Combobox, ComboboxContent, ComboboxInput, ComboboxItem, ComboboxList, ComboboxTrigger } from "@/components/ui/combobox"
import { Skeleton } from "@/components/ui/skeleton"
import { Banner } from "@/components/ikas/banner"
import { EmptyState } from "@/components/ikas/empty-state"
import { MediaThumb } from "@/components/ikas/media-thumb"
import { SegmentedControl } from "@/components/ikas/segmented-control"

/** A product on either side. Give the facts you have: the ones missing on both sides are not listed. */
type MatchRecord = {
  id: string
  title: string
  /** Image URL. */
  image?: string | null
  /** Icon or element shown when there is no image. */
  media?: React.ReactNode
  /** null: the field exists but is empty, which is shown. */
  barcode?: string | null
  sku?: string | null
  price?: number | null
}

type RecordMatchState = "waiting" | "matched" | "skipped"

/** One product of the other system and what became of it. */
type RecordMatch = {
  record: MatchRecord & {
    /** What hangs on it, e.g. "86 yorum". */
    note?: string
  }
  /** The store product it is tied to; your best guess while it is waiting. null when there is none. */
  productId: string | null
  state: RecordMatchState
  /** Why it was matched without asking, e.g. "barkodu aynı". Leave out when the merchant matched it. */
  reason?: string
}

/** What the merchant decided. `waiting` puts the record back in the queue. */
type MatchDecision = {
  /** `record.id` of the match. */
  recordId: string
  state: RecordMatchState
  /** The product it is tied to when matched. Otherwise the guess to keep for later. */
  productId: string | null
}

/** The list after a decision. Use it to update your state once the decision is saved. */
function applyMatchDecision(matches: RecordMatch[], decision: MatchDecision): RecordMatch[] {
  return matches.map((match) => (match.record.id === decision.recordId ? { record: match.record, state: decision.state, productId: decision.productId } : match))
}

type RecordMatcherLabels = {
  views: string
  waiting: string
  matched: string
  skipped: string
  /** The store's side. */
  store: string
  barcode: string
  sku: string
  price: string
  /** Stands in for a fact that is null. */
  noValue: string
  /** Read out after a fact that agrees with the other side. */
  same: string
  different: string
  noGuess: string
  /** Shown when `productId` is not in `products`. */
  unknownProduct: string
  pick: string
  pickOther: string
  search: string
  searching: string
  noResults: string
  searchError: string
  left: (count: number) => string
  skip: string
  match: string
  /** After a decision, next to the undo button. */
  decided: (title: string, state: RecordMatchState) => string
  undo: string
  decideError: string
  decideErrorDescription: string
  retry: string
  /** In the matched list, for matches without a `reason`. */
  byYou: string
  unmatch: string
  askAgain: string
  more: string
  noneWaitingTitle: string
  noneWaitingDescription: string
  noneMatched: string
  noneSkipped: string
  emptyTitle: string
  emptyDescription: string
  errorTitle: string
  errorDescription: string
}

const defaultLabels: RecordMatcherLabels = {
  views: "Eşleştirmeler",
  waiting: "Bekleyen",
  matched: "Eşleşen",
  skipped: "Atlanan",
  store: "Mağazanız",
  barcode: "Barkod",
  sku: "Stok kodu",
  price: "Fiyat",
  noValue: "Girilmemiş",
  same: "aynı",
  different: "farklı",
  noGuess: "Benzer ürün bulamadık. Aşağıdan seçebilirsiniz.",
  unknownProduct: "Ürün bilgisi bulunamadı. Aşağıdan yeniden seçebilirsiniz.",
  pick: "Ürün seç",
  pickOther: "Başka ürün seç",
  search: "Ürün adı, barkod ya da stok kodu",
  searching: "Aranıyor",
  noResults: "Eşleşen ürün yok.",
  searchError: "Ürünler aranamadı.",
  left: (count) => `${formatCount(count)} tane kaldı`,
  skip: "Mağazamda yok",
  match: "Aynı ürün",
  decided: (title, state) => `${state === "matched" ? "Eşleştirildi" : "Atlandı"}: ${title}`,
  undo: "Geri al",
  decideError: "Kararınız kaydedilemedi",
  decideErrorDescription: "Ürün olduğu yerde duruyor. Bağlantınızı kontrol edip tekrar deneyin.",
  retry: "Tekrar dene",
  byYou: "siz eşleştirdiniz",
  unmatch: "Ayır",
  askAgain: "Yeniden sor",
  more: "Daha fazla göster",
  noneWaitingTitle: "Karar bekleyen ürün kalmadı",
  noneWaitingDescription: "Yeni ürün geldiğinde burada sorulur.",
  noneMatched: "Henüz eşleşen ürün yok.",
  noneSkipped: "Atladığınız ürün yok.",
  emptyTitle: "Eşleştirilecek ürün yok",
  emptyDescription: "Karşı taraftan ürün geldiğinde burada görünür.",
  errorTitle: "Ürünler yüklenemedi",
  errorDescription: "Kararlarınız duruyor. Bağlantınızı kontrol edip tekrar deneyin.",
}

/** Rows shown at once in the lists and in the product menu. */
const PAGE = 50

/** A held Enter keeps clicking; one press is one decision. */
const ignoreRepeat = (event: React.KeyboardEvent) => {
  if (event.repeat) event.preventDefault()
}

const messageOf = (reason: unknown, fallback: string) => (reason instanceof Error && reason.message ? reason.message : fallback)

type RecordMatcherProps = Omit<React.ComponentProps<"div">, "children"> & {
  /** Name of the other side, e.g. the marketplace. */
  source: string
  /** Every record of the other side. The waiting ones are asked in this order. */
  matches: RecordMatch[]
  /** Store products: the ones named by `productId`, and the ones to choose from when there is no `onSearch`. */
  products: MatchRecord[]
  /**
   * Saves one decision, then updates `matches` (see `applyMatchDecision`). Return the promise: the
   * buttons wait for it, and a rejection is shown with a retry while the record stays where it was.
   */
  onDecide: (decision: MatchDecision) => unknown
  /** Looks for store products on your server. Called with an empty text when the menu opens. Without it `products` is searched. */
  onSearch?: (text: string) => Promise<MatchRecord[]>
  /** The matches are on their way. */
  loading?: boolean
  /** The matches failed to load. `true` uses the default text; a string or node replaces it. */
  error?: React.ReactNode
  /** Adds "Tekrar dene" to the error state. Set `loading` while it runs. */
  onRetry?: () => void
  /** Writes prices. Turkish lira by default. */
  formatMoney?: (value: number) => string
  /** Replaces the Turkish texts. Pass only the ones you change. */
  labels?: Partial<RecordMatcherLabels>
}

/**
 * Ties another system's products to the store's own. The sure ones arrive matched; the rest are asked
 * one at a time, side by side, with the facts that agree and the ones that do not.
 */
function RecordMatcher({
  source,
  matches,
  products,
  onDecide,
  onSearch,
  loading = false,
  error,
  onRetry,
  formatMoney = defaultFormatMoney,
  labels: labelsProp,
  className,
  ...props
}: RecordMatcherProps) {
  const labels = { ...defaultLabels, ...labelsProp }
  const [tab, setTab] = React.useState<RecordMatchState>("waiting")
  /** Products chosen instead of the guess, by record. */
  const [picks, setPicks] = React.useState<Record<string, string>>({})
  /** Chosen products by id: a search result may not be in `products`. */
  const [chosen, setChosen] = React.useState<Record<string, MatchRecord>>({})
  /** A record that was put back, to ask it before the rest of the queue. */
  const [first, setFirst] = React.useState<string | null>(null)
  const [busy, setBusy] = React.useState<MatchDecision | null>(null)
  const [last, setLast] = React.useState<{ decision: MatchDecision; title: string } | null>(null)
  const [failure, setFailure] = React.useState<{ decision: MatchDecision; message: string } | null>(null)
  const [shown, setShown] = React.useState(PAGE)
  const running = React.useRef(false)
  const panelRef = React.useRef<HTMLDivElement>(null)

  const productOf = (id: string | null | undefined) => (id == null ? undefined : (products.find((product) => product.id === id) ?? chosen[id]))
  const lists: Record<RecordMatchState, RecordMatch[]> = { waiting: [], matched: [], skipped: [] }
  for (const match of matches) lists[match.state].push(match)
  const active = lists.waiting.find((match) => match.record.id === first) ?? lists.waiting[0]
  const productId = active ? (picks[active.record.id] ?? active.productId) : null
  const product = productOf(productId)

  /** The clicked button may be gone or disabled for the next record; keep the keyboard in the panel. */
  function keepFocus() {
    requestAnimationFrame(() => {
      const focused = document.activeElement
      if (!focused || focused === document.body || (focused instanceof HTMLButtonElement && focused.disabled)) panelRef.current?.focus({ preventScroll: true })
    })
  }

  async function decide(decision: MatchDecision) {
    const match = matches.find((item) => item.record.id === decision.recordId)
    if (running.current || !match) return
    running.current = true
    setBusy(decision)
    setFailure(null)
    try {
      await onDecide(decision)
      setPicks((all) => {
        const rest = { ...all }
        delete rest[decision.recordId]
        return rest
      })
      if (decision.state === "waiting") {
        setFirst(decision.recordId)
        setLast(null)
        setTab("waiting")
      } else {
        setFirst(null)
        setLast({ decision, title: match.record.title })
      }
    } catch (reason) {
      setFailure({ decision, message: messageOf(reason, labels.decideErrorDescription) })
    }
    running.current = false
    setBusy(null)
    keepFocus()
  }

  /** The next record appears under the same button; the second half of a double click must not decide it. */
  function choose(event: React.MouseEvent, state: "matched" | "skipped") {
    if (event.detail > 1 || !active) return
    decide({ recordId: active.record.id, state, productId: state === "matched" ? productId : active.productId })
  }

  if (error && !loading)
    return (
      <div data-slot="record-matcher" className={className} {...props}>
        <EmptyState status="danger" title={labels.errorTitle} description={error === true ? labels.errorDescription : error} onRetry={onRetry} retryLabel={labels.retry} />
      </div>
    )

  if (!loading && matches.length === 0)
    return (
      <div data-slot="record-matcher" className={className} {...props}>
        <EmptyState media={<LinkIcon />} title={labels.emptyTitle} description={labels.emptyDescription} />
      </div>
    )

  const list = tab === "waiting" ? [] : lists[tab]

  return (
    <div data-slot="record-matcher" aria-busy={loading || undefined} className={cn("@container flex min-w-0 flex-col gap-4 @lg:gap-6", className)} {...props}>
      <SegmentedControl
        aria-label={labels.views}
        className="@max-lg:[&_[role=tab]]:px-2.5"
        value={tab}
        onValueChange={(next) => {
          setTab(next)
          setShown(PAGE)
          setFailure(null)
        }}
        options={(["waiting", "matched", "skipped"] as const).map((value) => ({ value, label: labels[value], badge: loading ? undefined : formatCount(lists[value].length) }))}
      />

      <div ref={panelRef} role="tabpanel" aria-label={labels[tab]} tabIndex={-1} className="flex flex-col gap-4 outline-none">
        {failure && (
          <Banner
            status="danger"
            title={labels.decideError}
            actions={
              <Button type="button" variant="outline" size="sm" onClick={() => decide(failure.decision)}>
                <RotateCwIcon data-icon="inline-start" data-anim="spin" />
                {labels.retry}
              </Button>
            }
          >
            {failure.message}
          </Banner>
        )}

        {loading ? (
          tab === "waiting" ? (
            <div className="grid gap-3 @lg:grid-cols-2 @lg:gap-4">
              <Skeleton className="h-32 rounded-xl @lg:h-76" />
              <Skeleton className="h-32 rounded-xl @lg:h-76" />
            </div>
          ) : (
            <div className="flex flex-col gap-4">
              {Array.from({ length: 4 }, (_, index) => (
                <Skeleton key={index} className="h-11" />
              ))}
            </div>
          )
        ) : tab !== "waiting" ? (
          <>
            {list.length === 0 && <p className="py-10 text-center text-sm text-muted-foreground">{tab === "matched" ? labels.noneMatched : labels.noneSkipped}</p>}
            <ul className="flex flex-col gap-4">
              {list.slice(0, shown).map(({ record, productId: tiedId, reason }) => (
                <li key={record.id} data-match-row="" className="flex items-center gap-3">
                  <MediaThumb src={record.image} fit="contain" className="size-11">
                    {record.media}
                  </MediaThumb>
                  <span className="flex min-w-0 flex-1 flex-col">
                    <span className="truncate text-sm font-medium">{record.title}</span>
                    <span className="line-clamp-2 text-[13px] text-muted-foreground">
                      {tab === "matched" ? [productOf(tiedId)?.title, reason ?? labels.byYou].filter(Boolean).join(", ") : record.note}
                    </span>
                  </span>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    loading={busy?.recordId === record.id}
                    disabled={busy !== null && busy.recordId !== record.id}
                    aria-label={`${record.title}: ${tab === "matched" ? labels.unmatch : labels.askAgain}`}
                    onClick={() => decide({ recordId: record.id, state: "waiting", productId: tiedId })}
                  >
                    {tab === "matched" ? labels.unmatch : labels.askAgain}
                  </Button>
                </li>
              ))}
            </ul>
            {list.length > shown && (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                className="self-center"
                onClick={() => {
                  setShown(shown + PAGE)
                  // The button may be gone after the last page: go on from the first new row.
                  requestAnimationFrame(() => panelRef.current?.querySelectorAll<HTMLElement>("[data-match-row] button")[shown]?.focus({ preventScroll: true }))
                }}
              >
                {labels.more}
              </Button>
            )}
          </>
        ) : active ? (
          <>
            <div
              key={active.record.id}
              className="grid animate-in gap-3 duration-200 ease-(--ease-out) fade-in-0 motion-reduce:animate-none @lg:grid-cols-2 @lg:gap-4"
            >
              <Side label={source} item={active.record} note={active.record.note} other={product} labels={labels} formatMoney={formatMoney} />
              {product ? (
                <Side compare label={labels.store} item={product} other={active.record} labels={labels} formatMoney={formatMoney} />
              ) : (
                <div className="flex min-h-28 items-center justify-center rounded-xl border border-dashed p-6 text-center text-sm text-muted-foreground">
                  {productId === null ? labels.noGuess : labels.unknownProduct}
                </div>
              )}
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <ProductSelect
                products={products}
                onSearch={onSearch}
                value={product}
                disabled={busy !== null}
                labels={labels}
                formatMoney={formatMoney}
                onPick={(next) => {
                  setChosen((all) => ({ ...all, [next.id]: next }))
                  setPicks((all) => ({ ...all, [active.record.id]: next.id }))
                  setFailure(null)
                }}
              />
              <span className="px-1 text-[13px] text-muted-foreground tabular-nums">{labels.left(lists.waiting.length)}</span>
              <div className="ml-auto flex items-center gap-2 @max-lg:w-full @max-lg:*:flex-1">
                <Button type="button" variant="outline" loading={busy?.state === "skipped"} disabled={busy !== null && busy.state !== "skipped"} onKeyDown={ignoreRepeat} onClick={(event) => choose(event, "skipped")}>
                  {labels.skip}
                </Button>
                <Button type="button" loading={busy?.state === "matched"} disabled={!product || (busy !== null && busy.state !== "matched")} onKeyDown={ignoreRepeat} onClick={(event) => choose(event, "matched")}>
                  {labels.match}
                </Button>
              </div>
            </div>
          </>
        ) : (
          <EmptyState media={<ListChecksIcon />} title={labels.noneWaitingTitle} description={labels.noneWaitingDescription} />
        )}
      </div>

      {/* Always in the page, so each decision is announced. */}
      <div className={cn("flex min-h-8 items-center gap-2 border-t pt-3", (!last || tab !== "waiting") && "sr-only")}>
        <p role="status" className="line-clamp-2 min-w-0 flex-1 text-[13px] text-muted-foreground">
          {last && labels.decided(last.title, last.decision.state)}
        </p>
        {last && tab === "waiting" && (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            loading={busy?.state === "waiting"}
            disabled={busy !== null && busy.state !== "waiting"}
            onClick={() => decide({ ...last.decision, state: "waiting" })}
          >
            <Undo2Icon data-icon="inline-start" />
            {labels.undo}
          </Button>
        )}
      </div>
    </div>
  )
}

type SideProps = {
  label: string
  item: MatchRecord
  /** The product on the other side, to list the same facts on both. */
  other?: MatchRecord
  /** Says for each fact whether it agrees with `other`. */
  compare?: boolean
  note?: string
  labels: RecordMatcherLabels
  formatMoney: (value: number) => string
}

/** One side of the comparison. */
function Side({ label, item, other, compare = false, note, labels, formatMoney }: SideProps) {
  const facts = (["barcode", "sku", "price"] as const).filter((key) => item[key] !== undefined || other?.[key] !== undefined)
  return (
    <section aria-label={label} className="flex min-w-0 flex-col gap-3 rounded-xl bg-foreground/[0.04] p-3 @lg:gap-4 @lg:p-4">
      <span className="flex min-h-5 items-center justify-between gap-2 text-[13px] text-neutral-subtle-foreground">
        <span className="truncate">{label}</span>
        {note && <Badge size="sm">{note}</Badge>}
      </span>
      <div className="flex gap-3 @lg:flex-col @lg:gap-4">
        <span className="size-18 shrink-0 @lg:h-40 @lg:w-full">
          {/* Shop photos come on white, so their ground stays light in both themes. */}
          <MediaThumb size="fill" src={item.image} fit="contain" className={cn("border-0", item.image && "light")}>
            {item.media}
          </MediaThumb>
        </span>
        <div className="flex min-w-0 flex-1 flex-col gap-2 @lg:gap-3">
          <h3 className="text-[15px] leading-snug font-semibold break-words">{item.title}</h3>
          <dl className="flex flex-col gap-1 text-sm">
            {facts.map((key) => {
              const value = item[key]
              const against = other?.[key]
              // A fact that is empty on one side says nothing: neither the same nor different.
              const same = compare && value != null && against != null ? value === against : null
              return (
                <div key={key} className="flex items-baseline gap-2">
                  <dt className="w-18 shrink-0 text-neutral-subtle-foreground">{labels[key]}</dt>
                  <dd className="flex min-w-0 items-center gap-1.5 tabular-nums">
                    <span className={cn("min-w-0 break-words", value == null && "text-neutral-subtle-foreground")}>
                      {value == null ? labels.noValue : typeof value === "number" ? formatMoney(value) : value}
                    </span>
                    {same !== null && (
                      <>
                        {same ? <CheckIcon aria-hidden className="size-3.5 shrink-0 text-success" /> : <XIcon aria-hidden className="size-3.5 shrink-0 text-warning-subtle-foreground" />}
                        <span className="sr-only">{same ? labels.same : labels.different}</span>
                      </>
                    )}
                  </dd>
                </div>
              )
            })}
          </dl>
        </div>
      </div>
    </section>
  )
}

type ProductSelectProps = {
  products: MatchRecord[]
  onSearch?: (text: string) => Promise<MatchRecord[]>
  value?: MatchRecord
  onPick: (product: MatchRecord) => void
  disabled: boolean
  labels: RecordMatcherLabels
  formatMoney: (value: number) => string
}

/** The menu with a search field that replaces the guess. */
function ProductSelect({ products, onSearch, value, onPick, disabled, labels, formatMoney }: ProductSelectProps) {
  const [text, setText] = React.useState("")
  const [remote, setRemote] = React.useState<{ items: MatchRecord[]; busy: boolean; error?: string }>({ items: [], busy: false })
  const run = React.useRef(0)
  const timer = React.useRef<ReturnType<typeof setTimeout>>(undefined)

  React.useEffect(
    () => () => {
      clearTimeout(timer.current)
      run.current++
    },
    []
  )

  /** Only the answer to the latest text counts. */
  function search(query: string, delay = 0) {
    if (!onSearch) return
    const mine = ++run.current
    clearTimeout(timer.current)
    // The old results go at once: a scanner sends Enter right after the code, and would pick one of them.
    setRemote({ items: [], busy: true })
    timer.current = setTimeout(async () => {
      try {
        const items = await onSearch(query.trim())
        if (run.current === mine) setRemote({ items, busy: false })
      } catch (reason) {
        if (run.current === mine) setRemote({ items: [], busy: false, error: messageOf(reason, labels.searchError) })
      }
    }, delay)
  }

  const needle = foldText(text.trim())
  const items = (
    onSearch ? remote.items : products.filter((product) => [product.title, product.barcode, product.sku].some((field) => field && foldText(field).includes(needle)))
  ).slice(0, PAGE)
  const waiting = remote.busy && items.length === 0

  return (
    <Combobox
      items={items}
      // Searched here or on the server, so the menu must not filter again.
      filter={null}
      autoHighlight
      value={value ?? null}
      isItemEqualToValue={(item: MatchRecord, picked: MatchRecord) => item.id === picked.id}
      itemToStringLabel={(item: MatchRecord) => item.title}
      onValueChange={(next: MatchRecord | null) => next && onPick(next)}
      inputValue={text}
      onInputValueChange={(next, { reason }) => {
        setText(next)
        if (reason === "input-change") search(next, 300)
      }}
      onOpenChange={(open) => {
        setText("")
        if (open) search("")
      }}
    >
      <ComboboxTrigger disabled={disabled} render={<Button type="button" variant="outline" />}>
        {value ? labels.pickOther : labels.pick}
      </ComboboxTrigger>
      <ComboboxContent className="w-88">
        <ComboboxInput showTrigger={false} aria-label={labels.search} placeholder={labels.search} />
        <div role="status" className="text-sm text-muted-foreground">
          {remote.error ? (
            <div className="flex flex-col items-center gap-2 px-3 py-4 text-center">
              <span className="text-danger-subtle-foreground">{remote.error}</span>
              <Button type="button" variant="outline" size="sm" onClick={() => search(text)}>
                <RotateCwIcon data-icon="inline-start" data-anim="spin" />
                {labels.retry}
              </Button>
            </div>
          ) : waiting ? (
            <div className="flex flex-col gap-2 p-2">
              <span className="sr-only">{labels.searching}</span>
              {Array.from({ length: 3 }, (_, index) => (
                <Skeleton key={index} className="h-9" />
              ))}
            </div>
          ) : (
            items.length === 0 && (
              <div className="flex flex-col items-center gap-2 px-3 py-4">
                <SearchIcon aria-hidden className="size-4 text-icon" />
                {labels.noResults}
              </div>
            )
          )}
        </div>
        <ComboboxList aria-busy={remote.busy || undefined}>
          {(item: MatchRecord) => (
            <ComboboxItem key={item.id} value={item}>
              <MediaThumb size="sm" src={item.image} fit="contain">
                {item.media}
              </MediaThumb>
              <span className="flex min-w-0 flex-1 flex-col">
                <span className="truncate">{item.title}</span>
                <span className="truncate text-xs font-normal text-muted-foreground tabular-nums">
                  {[item.barcode ?? item.sku, item.price != null && formatMoney(item.price)].filter(Boolean).join(" · ")}
                </span>
              </span>
            </ComboboxItem>
          )}
        </ComboboxList>
      </ComboboxContent>
    </Combobox>
  )
}

export {
  RecordMatcher,
  applyMatchDecision,
  type MatchDecision,
  type MatchRecord,
  type RecordMatch,
  type RecordMatchState,
  type RecordMatcherLabels,
  type RecordMatcherProps,
}
