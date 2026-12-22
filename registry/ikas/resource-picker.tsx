"use client"

import * as React from "react"
import { ChevronDownIcon, PackageSearchIcon, PlusIcon, RotateCwIcon, SearchIcon, XIcon } from "lucide-react"

import { cn } from "@/lib/utils"
import { foldText, formatCount, formatMoney as defaultFormatMoney } from "@/lib/store-format"
import { useDelayedLoading } from "@/hooks/use-delayed-loading"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { InputGroup, InputGroupAddon, InputGroupInput } from "@/components/ui/input-group"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Skeleton } from "@/components/ui/skeleton"
import { Collapse } from "@/components/ikas/collapse"
import { EmptyState } from "@/components/ikas/empty-state"
import { MediaThumb } from "@/components/ikas/media-thumb"
import { SegmentedControl } from "@/components/ikas/segmented-control"

type ResourceVariant = {
  id: string
  title: string
  price?: number
  /** 0 shows an "out of stock" badge. The variant can still be picked. */
  stock?: number
}

type ResourceItem = {
  id: string
  title: string
  /** Category or brand name. Shown under the title and used by the group filter. */
  group?: string
  /** Image URL. */
  image?: string | null
  /** Icon or element shown when there is no image. */
  media?: React.ReactNode
  price?: number
  variants?: ResourceVariant[]
}

/** A category, brand or collection. */
type ResourceGroup = {
  id: string
  title: string
  /** Number of products in it. */
  count?: number
}

/**
 * Item id → picked variant ids. An empty list means the whole product, which is what items without
 * variants get. Safe to store as JSON.
 */
type ResourceSelection = Record<string, string[]>

/** What the merchant is looking for. `groupId` is null for all groups. */
type ResourceQuery = { text: string; groupId: string | null }

type ResourceLabels = {
  search: string
  group: string
  allGroups: string
  /** Announced to screen readers after a search. */
  results: (count: number) => string
  variants: (count: number) => string
  someVariants: (picked: number, total: number) => string
  allVariants: string
  /** Name of the button that opens an item's variants. */
  toggleVariants: (title: string) => string
  outOfStock: string
  picked: (count: number) => string
  max: (max: number) => string
  onlyPicked: string
  showAll: string
  noMatchTitle: string
  noMatchDescription: string
  clearFilters: string
  emptyTitle: string
  emptyDescription: string
  errorTitle: string
  errorDescription: string
  retry: string
  loadMore: string
  loadMoreError: string
  /** Stands in for the title of a picked item the app has no data for, e.g. a deleted product. */
  missing: string
  dialogTitle: string
  dialogDescription: string
  cancel: string
  apply: string
  scope: string
  scopeAll: string
  scopeCategories: string
  scopeProducts: string
  /** `total` is undefined when the field does not get one. */
  allDescription: (total?: number) => string
  categoryCount: (count: number) => string
  noCategories: string
  noProductsTitle: string
  noProductsDescription: string
  pick: string
  add: string
  remove: (title: string) => string
}

const defaultLabels: ResourceLabels = {
  search: "Ürün ara",
  group: "Kategori",
  allGroups: "Tüm kategoriler",
  results: (count) => (count === 0 ? "Eşleşen ürün yok" : `${formatCount(count)} ürün listelendi`),
  variants: (count) => `${count} varyant`,
  someVariants: (picked, total) => `${picked} / ${total} varyant`,
  allVariants: "Tüm varyantlar",
  toggleVariants: (title) => `${title} varyantları`,
  outOfStock: "Stok yok",
  picked: (count) => (count === 0 ? "Henüz ürün seçilmedi" : `${formatCount(count)} ürün seçildi`),
  max: (max) => `en çok ${formatCount(max)}`,
  onlyPicked: "Yalnız seçilenler",
  showAll: "Tümünü göster",
  noMatchTitle: "Eşleşen ürün yok",
  noMatchDescription: "Aramayı kısaltın ya da kategoriyi değiştirin.",
  clearFilters: "Filtreleri temizle",
  emptyTitle: "Mağazanızda henüz ürün yok",
  emptyDescription: "Eklediğiniz ürünler burada listelenir.",
  errorTitle: "Ürünler yüklenemedi",
  errorDescription: "Seçimleriniz duruyor. Bağlantınızı kontrol edip tekrar deneyin.",
  retry: "Tekrar dene",
  loadMore: "Daha fazla göster",
  loadMoreError: "Devamı yüklenemedi.",
  missing: "Ürün bilgisi bulunamadı",
  dialogTitle: "Ürün seç",
  dialogDescription: "Ürünün tamamını ya da yalnız bazı varyantlarını seçebilirsiniz.",
  cancel: "Vazgeç",
  apply: "Seçimi uygula",
  scope: "Hangi ürünlerde",
  scopeAll: "Tüm ürünler",
  scopeCategories: "Kategoriler",
  scopeProducts: "Seçili ürünler",
  allDescription: (total) =>
    `${total === undefined ? "Ürünlerin" : `${formatCount(total)} ürünün`} tamamında geçerli. Sonradan eklediğiniz ürünler de dahil olur.`,
  categoryCount: (count) => `${formatCount(count)} ürün`,
  noCategories: "Mağazanızda henüz kategori yok.",
  noProductsTitle: "Ürün seçilmedi",
  noProductsDescription: "En az bir ürün seçin.",
  pick: "Ürün seç",
  add: "Ürün ekle",
  remove: (title) => `${title} ürününü çıkar`,
}

/** Where the products come from. Shared by the picker, the dialog and the field. */
type ResourceSourceProps = {
  /** Products to list. With `onSearch`, the results of the last search. */
  items: ResourceItem[]
  /**
   * Data of products that are already picked but may not be in `items`, e.g. the saved ones.
   * Products picked while the component is on screen are remembered by it.
   */
  selectedItems?: ResourceItem[]
  /** Options of the group filter. Taken from `items` when left out; pass them with `onSearch`, where one page of results does not hold every group. */
  groups?: ResourceGroup[]
  /**
   * Turns on server search: `items` are listed as they come and typing calls this, 300 ms after the
   * last key. Also called once with an empty query when the list opens, so it loads the first page.
   * Ignore answers that arrive after a newer call.
   */
  onSearch?: (query: ResourceQuery) => void
  /** Products are on their way. Picked products stay as they are. */
  loading?: boolean
  /** The products failed to load. `true` uses the default text; a string or node replaces it. */
  error?: React.ReactNode
  /** Adds "Tekrar dene" to the error state. Set `loading` while it runs. */
  onRetry?: () => void
  /** Pass it while there are more results: appends the next page to `items`. A rejection is shown next to the button. */
  onLoadMore?: () => Promise<unknown> | void
  /** Most products that can be picked, e.g. a plan limit. The rest of the list locks when it is reached. */
  max?: number
  /** Writes prices. Turkish lira by default. */
  formatMoney?: (value: number) => string
  /** Replaces the Turkish texts. Pass only the ones you change. */
  labels?: Partial<ResourceLabels>
}

const ALL = "__all__"

/** Remembers every item it has seen, so a picked product keeps its title after the next search. */
function useKnownItems(items: ResourceItem[], selectedItems?: ResourceItem[]) {
  const [state, setState] = React.useState(() => ({ items, selectedItems, known: mergeItems(new Map(), items, selectedItems) }))
  if (state.items === items && state.selectedItems === selectedItems) return state.known
  const known = mergeItems(state.known, items, selectedItems)
  setState({ items, selectedItems, known })
  return known
}

function mergeItems(known: Map<string, ResourceItem>, items: ResourceItem[], selectedItems: ResourceItem[] = []) {
  const next = new Map(known)
  // Search results go last: they are the freshest.
  for (const item of [...selectedItems, ...items]) next.set(item.id, item)
  return next
}

/** Picked variants that still exist. An empty list in the selection stands for all of them. */
function pickedVariants(item: ResourceItem, picked: string[] | undefined) {
  const all = (item.variants ?? []).map((variant) => variant.id)
  if (!picked) return []
  return picked.length === 0 ? all : all.filter((id) => picked.includes(id))
}

type ResourcePickerProps = Omit<React.ComponentProps<"div">, "children" | "value" | "onChange"> &
  ResourceSourceProps & {
    /** Picked products and variants. */
    value: ResourceSelection
    /** Called with the new selection on every tick. */
    onValueChange: (value: ResourceSelection) => void
  }

/** Search, filter and pick products down to the variant. Goes in a dialog or straight on the page. */
function ResourcePicker({
  items,
  selectedItems,
  groups: groupsProp,
  onSearch,
  loading = false,
  error,
  onRetry,
  onLoadMore,
  max = Infinity,
  formatMoney = defaultFormatMoney,
  labels: labelsProp,
  value,
  onValueChange,
  className,
  ...props
}: ResourcePickerProps) {
  const labels = { ...defaultLabels, ...labelsProp }
  const id = React.useId()
  const known = useKnownItems(items, selectedItems)
  const [text, setText] = React.useState("")
  const [groupId, setGroupId] = React.useState(ALL)
  // The ids at the moment the filter was turned on: an unticked row stays in place, so a slip is one click to undo.
  const [onlyPicked, setOnlyPicked] = React.useState<string[] | null>(null)
  const [open, setOpen] = React.useState<string[]>([])
  const [more, setMore] = React.useState<{ busy: boolean; error?: string }>({ busy: false })

  const remote = onSearch !== undefined
  // Before the first search is sent there is nothing to call empty yet.
  const [asked, setAsked] = React.useState(false)
  const search = React.useRef(onSearch)
  const timer = React.useRef<ReturnType<typeof setTimeout>>(undefined)
  const inputRef = React.useRef<HTMLInputElement>(null)
  const listRef = React.useRef<HTMLDivElement>(null)
  const appendedAt = React.useRef<number | null>(null)

  React.useEffect(() => {
    search.current = onSearch
  })

  React.useEffect(() => {
    if (!remote) return
    const first = setTimeout(() => {
      setAsked(true)
      search.current?.({ text: "", groupId: null })
    })
    return () => {
      clearTimeout(first)
      clearTimeout(timer.current)
    }
  }, [remote])

  // "Show more" may be gone once the last page is in; focus moves on to the first row it added.
  React.useEffect(() => {
    if (appendedAt.current === null || items.length <= appendedAt.current) return
    document.getElementById(`${id}-${items[appendedAt.current].id}`)?.focus({ preventScroll: true })
    appendedAt.current = null
  }, [id, items])

  const groups = groupsProp ?? [...new Set(items.flatMap((item) => item.group ?? []))].map((title) => ({ id: title, title }))
  const groupTitle = groups.find((group) => group.id === groupId)?.title
  const needle = foldText(text.trim())
  const matches = (item: ResourceItem) => foldText(item.title).includes(needle) && (groupId === ALL || item.group === groupTitle)

  const picked = Object.keys(value).length
  const slow = useDelayedLoading(loading)
  const waiting = (remote && !asked) || (loading && (items.length === 0 || slow))
  const rows: { id: string; item?: ResourceItem }[] = onlyPicked
    ? onlyPicked.map((itemId) => ({ id: itemId, item: known.get(itemId) })).filter(({ item }) => !item || matches(item))
    : (remote ? items : items.filter(matches)).map((item) => ({ id: item.id, item }))
  const filtered = needle !== "" || groupId !== ALL

  /** Answers for a list that is no longer shown are dropped. */
  const loads = React.useRef(0)

  function query(nextText: string, nextGroup: string, delay = 0) {
    loads.current++
    setText(nextText)
    setGroupId(nextGroup)
    setMore({ busy: false })
    appendedAt.current = null
    listRef.current?.scrollTo({ top: 0 })
    clearTimeout(timer.current)
    if (remote) timer.current = setTimeout(() => search.current?.({ text: nextText.trim(), groupId: nextGroup === ALL ? null : nextGroup }), delay)
  }

  async function loadMore() {
    if (more.busy) return
    const mine = ++loads.current
    setMore({ busy: true })
    appendedAt.current = items.length
    try {
      await onLoadMore?.()
      if (loads.current === mine) setMore({ busy: false })
    } catch (reason) {
      if (loads.current !== mine) return
      appendedAt.current = null
      setMore({ busy: false, error: reason instanceof Error && reason.message ? reason.message : labels.loadMoreError })
    }
  }

  function setItem(itemId: string, variants: string[] | null) {
    const next = { ...value }
    if (variants) next[itemId] = variants
    else delete next[itemId]
    onValueChange(next)
  }

  return (
    <div data-slot="resource-picker" className={cn("@container flex min-w-0 flex-col", className)} {...props}>
      <div className="flex gap-2 pb-3">
        <InputGroup className="flex-1">
          <InputGroupAddon>
            <SearchIcon />
          </InputGroupAddon>
          <InputGroupInput
            ref={inputRef}
            aria-label={labels.search}
            placeholder={labels.search}
            autoComplete="off"
            value={text}
            onChange={(event) => query(event.target.value, groupId, 300)}
            onKeyDown={(event) => {
              if (event.key !== "Enter" || event.nativeEvent.isComposing) return
              // Enter searches now; it must not submit a form around the picker.
              event.preventDefault()
              if (remote) query(text, groupId)
            }}
          />
        </InputGroup>
        {groups.length > 1 && (
          <Select value={groupId} onValueChange={(next) => query(text, next)}>
            <SelectTrigger aria-label={labels.group} className="max-w-1/2 shrink-0">
              <SelectValue />
            </SelectTrigger>
            <SelectContent position="popper" align="end">
              <SelectItem value={ALL}>{labels.allGroups}</SelectItem>
              {groups.map((group) => (
                <SelectItem key={group.id} value={group.id}>
                  {group.title}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        )}
      </div>

      <div ref={listRef} aria-busy={waiting || loading || undefined} className="h-80 max-h-[45dvh] overflow-y-auto overscroll-contain rounded-lg border">
        {waiting && !onlyPicked ? (
          <div className="divide-y">
            {Array.from({ length: 6 }, (_, index) => (
              <RowSkeleton key={index} />
            ))}
          </div>
        ) : error && !loading && !onlyPicked ? (
          <EmptyState
            size="section"
            status="danger"
            title={labels.errorTitle}
            description={error === true ? labels.errorDescription : error}
            actions={
              onRetry && (
                <Button type="button" variant="outline" size="sm" onClick={onRetry}>
                  <RotateCwIcon data-icon="inline-start" data-anim="spin" />
                  {labels.retry}
                </Button>
              )
            }
          />
        ) : rows.length === 0 ? (
          filtered || onlyPicked ? (
            <EmptyState
              size="section"
              media={<PackageSearchIcon />}
              title={labels.noMatchTitle}
              description={labels.noMatchDescription}
              actions={
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    setOnlyPicked(null)
                    query("", ALL)
                    inputRef.current?.focus()
                  }}
                >
                  {labels.clearFilters}
                </Button>
              }
            />
          ) : (
            <EmptyState size="section" media={<PackageSearchIcon />} title={labels.emptyTitle} description={labels.emptyDescription} />
          )
        ) : (
          <>
            <ul className="divide-y">
              {rows.map(({ id: itemId, item }) => {
                const isPicked = value[itemId] !== undefined
                const locked = !isPicked && picked >= max
                if (!item) return loading ? <li key={itemId}><RowSkeleton /></li> : <MissingRow key={itemId} id={`${id}-${itemId}`} title={labels.missing} detail={itemId} checked={isPicked} disabled={locked} onToggle={() => setItem(itemId, isPicked ? null : [])} />

                const variants = item.variants ?? []
                const chosen = pickedVariants(item, value[itemId])
                const state = !isPicked ? false : chosen.length === variants.length ? true : "indeterminate"
                const expanded = open.includes(itemId)
                const panelId = `${id}-${itemId}-variants`
                return (
                  <li key={itemId}>
                    <div className="flex items-center gap-3 px-3 py-2 hover:bg-muted/60">
                      <Checkbox
                        id={`${id}-${itemId}`}
                        checked={state}
                        disabled={locked}
                        onCheckedChange={() => setItem(itemId, state === true ? null : variants.map((variant) => variant.id))}
                      />
                      <label htmlFor={`${id}-${itemId}`} className={cn("flex min-w-0 flex-1 items-center gap-3", locked && "text-muted-foreground")}>
                        <MediaThumb src={item.image}>{item.media}</MediaThumb>
                        <span className="flex min-w-0 flex-1 flex-col">
                          <span className="line-clamp-2 text-sm font-medium break-words @sm:line-clamp-1">{item.title}</span>
                          <span className="truncate text-[13px] text-muted-foreground">
                            {variants.length === 0 ? item.group : state === "indeterminate" ? labels.someVariants(chosen.length, variants.length) : labels.variants(variants.length)}
                          </span>
                        </span>
                        {item.price !== undefined && <span className="text-[13px] tabular-nums">{formatMoney(item.price)}</span>}
                      </label>
                      {variants.length > 0 ? (
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon-xs"
                          aria-label={labels.toggleVariants(item.title)}
                          aria-expanded={expanded}
                          aria-controls={expanded ? panelId : undefined}
                          onClick={() => setOpen(expanded ? open.filter((openId) => openId !== itemId) : [...open, itemId])}
                        >
                          <ChevronDownIcon className={cn("transition-[rotate] duration-150 motion-reduce:transition-none", expanded && "rotate-180")} />
                        </Button>
                      ) : (
                        <span className="w-7 shrink-0" />
                      )}
                    </div>
                    {variants.length > 0 && (
                      <Collapse open={expanded} id={panelId}>
                        <ul aria-label={labels.toggleVariants(item.title)} className="pb-2">
                          {variants.map((variant) => {
                            const on = chosen.includes(variant.id)
                            return (
                              <li key={variant.id}>
                                <label className={cn("flex items-center gap-3 py-1.5 pr-13 pl-10 text-[13px] hover:bg-muted/60", locked && "text-muted-foreground")}>
                                  <Checkbox
                                    checked={on}
                                    disabled={locked}
                                    onCheckedChange={() => {
                                      const next = on ? chosen.filter((variantId) => variantId !== variant.id) : [...chosen, variant.id]
                                      setItem(itemId, next.length ? next : null)
                                    }}
                                  />
                                  <span className="min-w-0 flex-1">{variant.title}</span>
                                  {variant.stock === 0 && <Badge size="sm">{labels.outOfStock}</Badge>}
                                  {variant.price !== undefined && <span className="tabular-nums">{formatMoney(variant.price)}</span>}
                                </label>
                              </li>
                            )
                          })}
                        </ul>
                      </Collapse>
                    )}
                  </li>
                )
              })}
            </ul>
            {onLoadMore && !onlyPicked && (
              <div className="flex flex-wrap items-center justify-center gap-x-3 gap-y-1 border-t p-2">
                {more.error && (
                  <p role="alert" className="text-[13px] text-danger-subtle-foreground">
                    {more.error}
                  </p>
                )}
                <Button type="button" variant="ghost" size="sm" loading={more.busy} onClick={loadMore}>
                  {more.error ? labels.retry : labels.loadMore}
                </Button>
              </div>
            )}
          </>
        )}
      </div>

      <div className="flex min-h-9 items-center justify-between gap-3 pt-2 text-[13px] text-muted-foreground">
        <span aria-live="polite">
          {labels.picked(picked)}
          {Number.isFinite(max) && ` · ${labels.max(max)}`}
        </span>
        {(picked > 0 || onlyPicked) && (
          <Button type="button" variant="ghost" size="xs" onClick={() => setOnlyPicked(onlyPicked ? null : Object.keys(value))}>
            {onlyPicked ? labels.showAll : labels.onlyPicked}
          </Button>
        )}
        <span role="status" className="sr-only">
          {filtered && !waiting && !loading && !error && labels.results(rows.length)}
        </span>
      </div>
    </div>
  )
}

function RowSkeleton() {
  return (
    <div className="flex items-center gap-3 px-3 py-2">
      <Skeleton className="size-4 rounded-[5px]" />
      <Skeleton className="size-9" />
      <div className="flex h-10 flex-1 flex-col justify-center gap-1.5">
        <Skeleton className="h-3.5 w-2/5" />
        <Skeleton className="h-3 w-1/4" />
      </div>
      <Skeleton className="mr-10 h-3.5 w-12" />
    </div>
  )
}

function MissingRow({ id, title, detail, checked, disabled, onToggle }: { id: string; title: string; detail: string; checked: boolean; disabled: boolean; onToggle: () => void }) {
  return (
    <li className="flex items-center gap-3 px-3 py-2 hover:bg-muted/60">
      <Checkbox id={id} checked={checked} disabled={disabled} onCheckedChange={onToggle} />
      <label htmlFor={id} className="flex min-w-0 flex-1 items-center gap-3">
        <MediaThumb />
        <span className="flex min-w-0 flex-1 flex-col text-muted-foreground">
          <span className="truncate text-sm font-medium">{title}</span>
          <span className="truncate font-mono text-xs">{detail}</span>
        </span>
      </label>
    </li>
  )
}

type ResourcePickerDialogProps = ResourceSourceProps & {
  /** Whether the dialog is open. */
  open: boolean
  /** Called when the dialog wants to open or close. */
  onOpenChange: (open: boolean) => void
  /** The selection the dialog opens with. */
  value: ResourceSelection
  /** Called once, when the merchant applies the selection. Cancelling changes nothing. */
  onValueChange: (value: ResourceSelection) => void
  /** Moves focus after closing; call `event.preventDefault()` in it. By default focus returns to where it was. */
  onCloseAutoFocus?: (event: Event) => void
}

/** ResourcePicker in a dialog that works on a draft until the merchant applies it. */
function ResourcePickerDialog({ open, onOpenChange, value, onValueChange, onCloseAutoFocus, ...source }: ResourcePickerDialogProps) {
  const labels = { ...defaultLabels, ...source.labels }
  const opener = React.useRef<Element | null>(null)
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        data-slot="resource-picker-dialog"
        className="sm:max-w-xl"
        onOpenAutoFocus={() => {
          opener.current = document.activeElement
        }}
        onCloseAutoFocus={(event) => {
          onCloseAutoFocus?.(event)
          if (event.defaultPrevented) return
          // Without a DialogTrigger the dialog does not know where to return.
          event.preventDefault()
          if (opener.current instanceof HTMLElement) opener.current.focus()
        }}
      >
        <DialogHeader>
          <DialogTitle>{labels.dialogTitle}</DialogTitle>
          <DialogDescription>{labels.dialogDescription}</DialogDescription>
        </DialogHeader>
        {/* Mounted with the dialog, so every opening starts from the current value. */}
        <DialogDraft
          value={value}
          source={source}
          labels={labels}
          onCancel={() => onOpenChange(false)}
          onApply={(next) => {
            onValueChange(next)
            onOpenChange(false)
          }}
        />
      </DialogContent>
    </Dialog>
  )
}

type DialogDraftProps = {
  value: ResourceSelection
  source: ResourceSourceProps
  labels: ResourceLabels
  onCancel: () => void
  onApply: (value: ResourceSelection) => void
}

function DialogDraft({ value, source, labels, onCancel, onApply }: DialogDraftProps) {
  const [draft, setDraft] = React.useState(value)
  return (
    <>
      <ResourcePicker {...source} value={draft} onValueChange={setDraft} />
      <DialogFooter>
        <Button type="button" variant="outline" onClick={onCancel}>
          {labels.cancel}
        </Button>
        <Button type="button" onClick={() => onApply(draft)}>
          {labels.apply}
        </Button>
      </DialogFooter>
    </>
  )
}

type ResourceScope = "all" | "categories" | "products"

/** The answer to "which products?". Every scope keeps its own picks, so switching back loses nothing. */
type ResourceTarget = {
  /** The one that counts; ignore the lists of the others. */
  scope: ResourceScope
  /** Picked category ids. */
  categories: string[]
  products: ResourceSelection
}

type ResourceFieldProps = Omit<React.ComponentProps<"div">, "children" | "value" | "onChange"> &
  ResourceSourceProps & {
    /** The scope and the picks of every scope. */
    value: ResourceTarget
    /** Called when the scope or a pick changes. */
    onValueChange: (value: ResourceTarget) => void
    /** Categories to choose from. Left out, the field offers only all products or picked ones. */
    categories?: ResourceGroup[]
    /** Size of the whole catalog, for the "all products" line. */
    total?: number
  }

/** "Which products?" in one field: the whole store, categories, or a hand-picked list. */
function ResourceField({
  items,
  selectedItems,
  groups,
  onSearch,
  loading,
  error,
  onRetry,
  onLoadMore,
  max,
  formatMoney,
  labels: labelsProp,
  value,
  onValueChange,
  categories,
  total,
  className,
  ...props
}: ResourceFieldProps) {
  const labels = { ...defaultLabels, ...labelsProp }
  const known = useKnownItems(items, selectedItems)
  const [open, setOpen] = React.useState(false)
  const productsRef = React.useRef<HTMLDivElement>(null)
  const removedAt = React.useRef<number | null>(null)
  const set = (patch: Partial<ResourceTarget>) => onValueChange({ ...value, ...patch })

  const picked = Object.keys(value.products).map((id) => ({ id, item: known.get(id) }))
  const unknown = picked.some(({ item }) => !item)

  // The removed row takes the focused button with it: go to the next one, or to the add button.
  React.useEffect(() => {
    if (removedAt.current === null) return
    const buttons = productsRef.current?.querySelectorAll<HTMLElement>("[data-remove]")
    const next = buttons?.[Math.min(removedAt.current, buttons.length - 1)] ?? productsRef.current?.querySelector<HTMLElement>("[data-add]")
    next?.focus()
    removedAt.current = null
  }, [value.products])

  function remove(id: string, index: number) {
    const next = { ...value.products }
    delete next[id]
    removedAt.current = index
    set({ products: next })
  }

  return (
    <div data-slot="resource-field" className={cn("@container flex min-w-0 flex-col gap-3", className)} {...props}>
      <SegmentedControl
        mode="radio"
        aria-label={labels.scope}
        // Three options also fit a 280px side panel.
        className="@max-xs:[&>button]:px-2 @max-xs:[&>button]:text-[13px]"
        value={value.scope}
        onValueChange={(scope) => set({ scope })}
        options={[
          { value: "all", label: labels.scopeAll },
          ...(categories ? [{ value: "categories" as const, label: labels.scopeCategories }] : []),
          { value: "products", label: labels.scopeProducts },
        ]}
      />

      {value.scope === "all" && <p className="text-[13px] text-muted-foreground">{labels.allDescription(total)}</p>}

      {value.scope === "categories" &&
        (categories?.length ? (
          <ul aria-label={labels.scopeCategories} className="max-h-80 divide-y overflow-y-auto rounded-lg border">
            {categories.map((category) => (
              <li key={category.id}>
                <label className="flex items-center gap-3 px-3 py-2.5 text-sm">
                  <Checkbox
                    checked={value.categories.includes(category.id)}
                    onCheckedChange={(checked) => set({ categories: checked ? [...value.categories, category.id] : value.categories.filter((id) => id !== category.id) })}
                  />
                  <span className="min-w-0 flex-1">{category.title}</span>
                  {category.count !== undefined && <span className="shrink-0 text-[13px] text-muted-foreground tabular-nums">{labels.categoryCount(category.count)}</span>}
                </label>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-[13px] text-muted-foreground">{labels.noCategories}</p>
        ))}

      {value.scope === "products" && (
        <div ref={productsRef} className="rounded-lg border">
          {picked.length === 0 ? (
            <EmptyState
              size="inline"
              title={labels.noProductsTitle}
              description={labels.noProductsDescription}
              actions={
                <Button type="button" data-add size="sm" onClick={() => setOpen(true)}>
                  {labels.pick}
                </Button>
              }
            />
          ) : (
            <>
              <ul aria-label={labels.scopeProducts} className="max-h-80 divide-y overflow-y-auto">
                {picked.map(({ id, item }, index) => {
                  const variants = item?.variants?.length ?? 0
                  const chosen = item ? pickedVariants(item, value.products[id]).length : 0
                  const title = item?.title ?? (error ? labels.errorTitle : labels.missing)
                  return (
                    <li key={id} className="flex items-center gap-3 px-3 py-2">
                      <MediaThumb size="sm" src={item?.image}>
                        {item?.media}
                      </MediaThumb>
                      <span className="flex min-w-0 flex-1 flex-col">
                        {!item && loading ? (
                          <Skeleton className="h-3.5 w-1/2" />
                        ) : (
                          <span className={cn("truncate text-sm font-medium", !item && "text-muted-foreground")}>{title}</span>
                        )}
                        {variants > 0 && <span className="text-[13px] text-muted-foreground">{chosen === variants ? labels.allVariants : labels.someVariants(chosen, variants)}</span>}
                        {!item && !loading && <span className="truncate font-mono text-xs text-muted-foreground">{id}</span>}
                      </span>
                      <Button type="button" data-remove variant="ghost" size="icon-xs" aria-label={labels.remove(item?.title ?? id)} onClick={() => remove(id, index)}>
                        <XIcon />
                      </Button>
                    </li>
                  )
                })}
              </ul>
              <div className="flex flex-wrap items-center justify-between gap-2 border-t p-1.5">
                <Button type="button" data-add variant="ghost" size="sm" onClick={() => setOpen(true)}>
                  <PlusIcon data-icon="inline-start" />
                  {labels.add}
                </Button>
                {unknown && error && !loading && onRetry && (
                  <Button type="button" variant="ghost" size="sm" onClick={onRetry}>
                    <RotateCwIcon data-icon="inline-start" data-anim="spin" />
                    {labels.retry}
                  </Button>
                )}
              </div>
            </>
          )}
        </div>
      )}

      <ResourcePickerDialog
        open={open}
        onOpenChange={setOpen}
        value={value.products}
        onValueChange={(products) => set({ products })}
        // The button that opened it may be gone: the empty state and the list have their own.
        onCloseAutoFocus={(event) => {
          event.preventDefault()
          productsRef.current?.querySelector<HTMLElement>("[data-add]")?.focus()
        }}
        items={items}
        selectedItems={picked.flatMap(({ item }) => item ?? [])}
        groups={groups ?? (onSearch ? categories : undefined)}
        onSearch={onSearch}
        loading={loading}
        error={error}
        onRetry={onRetry}
        onLoadMore={onLoadMore}
        max={max}
        formatMoney={formatMoney}
        labels={labelsProp}
      />
    </div>
  )
}

export {
  ResourceField,
  ResourcePicker,
  ResourcePickerDialog,
  type ResourceFieldProps,
  type ResourceGroup,
  type ResourceItem,
  type ResourceLabels,
  type ResourcePickerDialogProps,
  type ResourcePickerProps,
  type ResourceQuery,
  type ResourceScope,
  type ResourceSelection,
  type ResourceTarget,
  type ResourceVariant,
}
