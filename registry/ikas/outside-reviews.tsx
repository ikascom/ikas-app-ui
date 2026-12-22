"use client"

import * as React from "react"
import { CircleAlertIcon, RefreshCwIcon, StarIcon } from "lucide-react"

import { maskName, reviewSummary, selectReviews, type ReviewDisplay, type StarCounts, type StoreReview } from "@/lib/review-display"
import { formatCount } from "@/lib/store-format"
import { cn } from "@/lib/utils"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Field, FieldDescription, FieldTitle } from "@/components/ui/field"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Skeleton } from "@/components/ui/skeleton"
import { Switch } from "@/components/ui/switch"
import { MediaThumb } from "@/components/ikas/media-thumb"
import { SegmentedControl } from "@/components/ikas/segmented-control"

/** How the connection to the source is doing. */
type ReviewFeed = {
  /** Reviews that came from this source so far. */
  count: number
  /** When reviews last came, ready to read: "bugün 14.02". Leave out before the first fetch. */
  lastFetch?: string
  /** New reviews in that fetch. */
  fresh?: number
  /** Set when the source stopped answering: why, in the merchant's words. The reviews already fetched stay in the store. */
  error?: string
}

type ReviewWidgetLabels = {
  reviews: string
  count: (count: string) => string
  /** Read for the stars: "5 üzerinden 4,5 yıldız". */
  stars: (stars: string) => string
  /** One bar of the chart, for screen readers. */
  bar: (stars: number, count: string) => string
  /** Tells the customer that lower ratings are left out. */
  minStars: (stars: number) => string
  /** Where a review was written. */
  source: (source: string) => string
  photo: string
  date: (date: string) => string
  empty: string
  /** There are reviews, but none fits the settings. */
  noneShown: string
}

/** Fixed to the store's time zone, so the server and the browser write the same day. */
const dateFormat = new Intl.DateTimeFormat("tr-TR", { day: "numeric", month: "long", year: "numeric", timeZone: "Europe/Istanbul" })

const defaultWidgetLabels: ReviewWidgetLabels = {
  reviews: "Müşteri yorumları",
  count: (count) => `${count} yorum`,
  stars: (stars) => `5 üzerinden ${stars} yıldız`,
  bar: (stars, count) => `${stars} yıldız: ${count} yorum`,
  minStars: (stars) => `${stars} yıldız ve üzeri gösteriliyor`,
  source: (source) => `${source} yorumu`,
  photo: "Müşterinin fotoğrafı",
  date: (date) => (Number.isNaN(Date.parse(date)) ? date : dateFormat.format(new Date(date))),
  empty: "Bu ürüne henüz yorum yapılmadı.",
  noneShown: "Gösterilecek yorum yok.",
}

const oneDecimal = (value: number) => value.toLocaleString("tr-TR", { maximumFractionDigits: 1 })

/** Fills to the exact share: 4,5 is four and a half stars, never five. */
function Stars({ value, label, className }: { value: number; label: string; className?: string }) {
  const row = (fill: string) => [1, 2, 3, 4, 5].map((star) => <StarIcon key={star} className={cn("size-[1em] shrink-0", fill)} strokeWidth={0} />)
  return (
    <span role="img" aria-label={label} className={cn("relative flex w-fit", className)}>
      {row("fill-foreground/15")}
      <span className="absolute inset-y-0 left-0 flex overflow-hidden" style={{ width: `${(value / 5) * 100}%` }}>
        {row("fill-foreground")}
      </span>
    </span>
  )
}

type ReviewWidgetProps = Omit<React.ComponentProps<"div">, "children"> & {
  /** Reviews of the product, from the source and from the store. */
  reviews: StoreReview[]
  /** Counts for one to five stars, from every review of the product, whatever is shown. */
  counts: StarCounts
  /** Look, order and which reviews show. */
  display: ReviewDisplay
  /** The reviews are being read for the first time. */
  loading?: boolean
  /** Replaces the built-in texts. */
  labels?: Partial<ReviewWidgetLabels>
}

/**
 * What the customer sees. Two things have no setting on purpose: where a review was written, and the note that
 * lower ratings are left out. The average and the bars always count every review.
 */
function ReviewWidget({ reviews, counts, display, loading = false, labels, className, ...props }: ReviewWidgetProps) {
  const text = { ...defaultWidgetLabels, ...labels }
  const { layout, minStars, maskNames } = display
  const { total, average } = reviewSummary(counts)
  const shown = selectReviews(reviews, display)
  const list = cn(
    layout === "list" && "flex flex-col gap-7",
    layout === "grid" && "grid gap-3 @min-[28rem]/reviews:grid-cols-2",
    // Runs to the edge of its box when the box sets --review-bleed to its own padding.
    layout === "strip" && "-mx-(--review-bleed,0px) flex snap-x scroll-px-(--review-bleed,0px) gap-3 overflow-x-auto px-(--review-bleed,0px) pb-2 outline-none [scrollbar-width:thin] focus-visible:ring-3 focus-visible:ring-ring/30 focus-visible:ring-inset"
  )
  const item = cn("flex min-w-0 flex-col gap-2.5", layout !== "list" && "rounded-xl bg-foreground/[0.04] p-4", layout === "strip" && "w-64 max-w-[85%] shrink-0 snap-start")

  if (loading)
    return (
      <div data-slot="review-widget" aria-busy className={cn("@container/reviews flex flex-col gap-7", className)} {...props}>
        <div className="flex items-center gap-6 @min-[28rem]/reviews:gap-8">
          <span className="flex flex-col gap-2">
            <Skeleton className="h-12 w-18" />
            <Skeleton className="h-4 w-21" />
            <Skeleton className="h-4 w-16" />
          </span>
          <span className="flex max-w-64 flex-1 flex-col gap-3.5">
            {[0, 1, 2, 3, 4].map((row) => (
              <Skeleton key={row} className="h-1.5 w-full rounded-full" />
            ))}
          </span>
        </div>
        <div className={cn(list, "overflow-hidden")}>
          {[0, 1, 2, 3].map((row) => (
            <div key={row} className={item}>
              <Skeleton className="h-3.5 w-20" />
              <Skeleton className="h-4 w-full" />
              <Skeleton className="h-4 w-3/5" />
              <Skeleton className="h-3.5 w-28" />
            </div>
          ))}
        </div>
      </div>
    )

  return (
    <div data-slot="review-widget" className={cn("@container/reviews flex flex-col gap-7", className)} {...props}>
      {total > 0 && (
        <div className="flex items-center gap-6 @min-[28rem]/reviews:gap-8">
          <span className="flex shrink-0 flex-col gap-1.5">
            <span aria-hidden className="text-5xl leading-none font-semibold tracking-[-0.04em] tabular-nums">
              {oneDecimal(average)}
            </span>
            <Stars value={average} label={text.stars(oneDecimal(average))} className="text-[17px]" />
            <span className="text-[13px] text-muted-foreground">{text.count(formatCount(total))}</span>
          </span>
          <ul className="flex max-w-64 min-w-0 flex-1 flex-col gap-1">
            {[5, 4, 3, 2, 1].map((stars) => (
              <li key={stars}>
                <span className="sr-only">{text.bar(stars, formatCount(counts[stars - 1]))}</span>
                <span aria-hidden className="flex items-center gap-2.5 text-xs tabular-nums">
                  <span className="w-2">{stars}</span>
                  <span className="h-1.5 min-w-0 flex-1 overflow-hidden rounded-full bg-foreground/[0.08]">
                    <span className="block h-full rounded-full bg-foreground" style={{ width: `${(counts[stars - 1] / total) * 100}%` }} />
                  </span>
                  <span className="min-w-7 text-right text-muted-foreground">{formatCount(counts[stars - 1])}</span>
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}
      {total > 0 && minStars > 1 && <p className="-my-2 text-[13px] text-muted-foreground">{text.minStars(minStars)}</p>}
      {shown.length > 0 ? (
        // Scrolls sideways as a strip, so the keyboard has to reach it.
        <ul aria-label={text.reviews} tabIndex={layout === "strip" ? 0 : undefined} className={list}>
          {shown.map((review) => (
            <li key={review.id} className={item}>
              <span className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
                <Stars value={review.stars} label={text.stars(oneDecimal(review.stars))} className="text-sm" />
                <span className="text-xs text-muted-foreground">{text.date(review.date)}</span>
              </span>
              <p className="text-[15px] leading-normal text-pretty [overflow-wrap:anywhere] whitespace-pre-line">{review.text}</p>
              {review.photo && <MediaThumb size="fill" src={review.photo} alt={text.photo} className="size-20" />}
              <span className="mt-auto text-[13px] [overflow-wrap:anywhere] text-muted-foreground">
                {[maskNames ? maskName(review.name) : review.name, review.source && text.source(review.source)].filter(Boolean).join(", ")}
              </span>
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-[15px] text-muted-foreground">{total > 0 ? text.noneShown : text.empty}</p>
      )}
    </div>
  )
}

type OutsideReviewsLabels = {
  sourceSection: string
  connected: string
  disconnected: string
  /** The line under the source while it works. Without `lastFetch` nothing was fetched yet. */
  status: (feed: ReviewFeed) => string
  /** Follows the reason when the source stopped answering: since when, and what the store shows. */
  stopped: (feed: ReviewFeed) => string
  fetch: string
  retry: string
  reconnect: string
  /** Shown when a fetch rejects without a message. */
  fetchError: string
  reconnectError: string
  layout: string
  layouts: Record<ReviewDisplay["layout"], string>
  order: string
  orders: Record<ReviewDisplay["order"], string>
  minStars: string
  allReviews: string
  atLeast: (stars: number) => string
  /** Explains what the filter does in the store. `note` is the sentence the customer reads. */
  minStarsHint: (note: string) => string
  includeOwn: string
  maskNames: string
  preview: string
}

const defaultLabels: OutsideReviewsLabels = {
  sourceSection: "Kaynak",
  connected: "Bağlı",
  disconnected: "Koptu",
  status: ({ count, lastFetch, fresh = 0 }) =>
    lastFetch ? `${formatCount(count)} yorum. Son çekim ${lastFetch}, ${fresh > 0 ? `${formatCount(fresh)} yeni yorum geldi` : "yeni yorum yok"}.` : "Henüz yorum çekilmedi.",
  stopped: ({ count, lastFetch }) =>
    [lastFetch && `Son çekim ${lastFetch}, o zamandan beri yeni yorum gelmiyor.`, count > 0 && `Daha önce gelen ${formatCount(count)} yorum mağazanızda duruyor.`].filter(Boolean).join(" "),
  fetch: "Şimdi çek",
  retry: "Tekrar dene",
  reconnect: "Yeniden bağlan",
  fetchError: "Yorumlar çekilemedi. Mağazanızdaki yorumlar değişmedi.",
  reconnectError: "Yeniden bağlanılamadı. Biraz sonra tekrar deneyin.",
  layout: "Görünüm",
  layouts: { list: "Liste", grid: "Izgara", strip: "Şerit" },
  order: "Önce hangisi",
  orders: { new: "En yeni", helpful: "En faydalı", photo: "Fotoğraflı" },
  minStars: "Hangi yorumlar",
  allReviews: "Hepsi",
  atLeast: (stars) => `${stars} yıldız ve üzeri`,
  minStarsHint: (note) => `Müşteriniz widget'ta “${note}” yazısını görür. Ortalama ve yıldız dağılımı bütün yorumlardan hesaplanır.`,
  includeOwn: "Mağaza yorumlarıyla birleştir",
  maskNames: "Müşteri adını gizle",
  preview: "Mağazadaki görünüm",
}

type OutsideReviewsProps = Omit<React.ComponentProps<"div">, "children"> & {
  /** Name of the source: "Örnek Pazaryeri". */
  source: string
  /** How the connection is doing. */
  feed: ReviewFeed
  /** Reviews of the product, from the source and from the store. A sample is enough. */
  reviews: StoreReview[]
  /** Counts for one to five stars, from every review of the product, whatever is shown. */
  counts: StarCounts
  /** The widget's settings. */
  value: ReviewDisplay
  onValueChange: (value: ReviewDisplay) => void
  /** Asks the source for new reviews; then update `feed`, `reviews` and `counts`. Reject with an Error to say what failed. */
  onFetch: () => Promise<unknown>
  /** Renews a broken connection: open your connection form, or do it here and return a Promise. */
  onReconnect: () => Promise<unknown> | void
  /** The product the preview is about. */
  product?: { title: string; image?: string | null }
  /** The feed and the reviews are being read for the first time. */
  loading?: boolean
  /** Replaces the panel's texts. */
  labels?: Partial<OutsideReviewsLabels>
  /** Replaces the widget's texts in the preview. Give the store the same ones. */
  widgetLabels?: Partial<ReviewWidgetLabels>
}

const starOptions: ReviewDisplay["minStars"][] = [1, 3, 4]

/**
 * Reviews from an outside source shown in the store: the connection and the settings beside the real widget. A
 * broken connection never empties the store; the reviews already fetched stay and the merchant is told since when.
 */
function OutsideReviews({
  source,
  feed,
  reviews,
  counts,
  value,
  onValueChange,
  onFetch,
  onReconnect,
  product,
  loading = false,
  labels,
  widgetLabels,
  className,
  ...props
}: OutsideReviewsProps) {
  const text = { ...defaultLabels, ...labels }
  const minStarsNote = widgetLabels?.minStars ?? defaultWidgetLabels.minStars
  const id = React.useId()
  const [busy, setBusy] = React.useState(false)
  const [failure, setFailure] = React.useState<string | null>(null)
  const running = React.useRef(false)
  const alive = React.useRef(true)
  const broken = !loading && Boolean(feed.error)
  const set = (patch: Partial<ReviewDisplay>) => onValueChange({ ...value, ...patch })

  React.useEffect(() => {
    alive.current = true
    return () => {
      alive.current = false
    }
  }, [])

  async function run() {
    if (running.current) return
    running.current = true
    setBusy(true)
    setFailure(null)
    try {
      await (broken ? onReconnect() : onFetch())
    } catch (reason) {
      if (alive.current) setFailure((reason instanceof Error && reason.message) || (broken ? text.reconnectError : text.fetchError))
    } finally {
      running.current = false
      if (alive.current) setBusy(false)
    }
  }

  return (
    <div data-slot="outside-reviews" className={cn("@container/outside overflow-hidden rounded-xl bg-card shadow-card", className)} {...props}>
      <div className="grid @min-[54rem]/outside:grid-cols-[21rem_minmax(0,1fr)]">
        <div className="flex min-w-0 flex-col gap-7 p-4 @min-[36rem]/outside:p-6">
          <section
            aria-label={text.sourceSection}
            aria-busy={loading || undefined}
            className={cn("flex flex-col items-start gap-3 rounded-xl p-4", broken ? "bg-warning-subtle text-warning-subtle-foreground shadow-[inset_0_0_0_1px_var(--warning-border)]" : "bg-foreground/[0.045]")}
          >
            <span className="flex w-full items-center justify-between gap-3">
              <span className="min-w-0 text-[15px] font-semibold [overflow-wrap:anywhere]">{source}</span>
              <Skeleton loading={loading}>
                <Badge size="sm" dot status={broken ? "warning" : "success"}>
                  {broken ? text.disconnected : text.connected}
                </Badge>
              </Skeleton>
            </span>
            {loading ? (
              <span className="flex w-full flex-col gap-2 py-1">
                <Skeleton className="h-3 w-full" />
                <Skeleton className="h-3 w-3/5" />
              </span>
            ) : (
              <p role="status" className={cn("text-[13px] text-pretty", !broken && "text-neutral-subtle-foreground")}>
                {broken ? `${feed.error} ${text.stopped(feed)}` : text.status(feed)}
              </p>
            )}
            {failure && (
              <p role="alert" className="flex items-start gap-1.5 text-[13px] text-danger-subtle-foreground">
                <CircleAlertIcon aria-hidden className="mt-0.5 size-3.5 shrink-0" />
                <span className="min-w-0 [overflow-wrap:anywhere]">{failure}</span>
              </p>
            )}
            <Button type="button" variant="outline" size="sm" loading={busy} disabled={loading} onClick={() => void run()}>
              {!broken && <RefreshCwIcon data-icon="inline-start" data-anim="spin" />}
              {failure ? text.retry : broken ? text.reconnect : text.fetch}
            </Button>
          </section>

          <Field>
            <FieldTitle>{text.layout}</FieldTitle>
            <SegmentedControl
              size="sm"
              mode="radio"
              aria-label={text.layout}
              value={value.layout}
              onValueChange={(layout) => set({ layout })}
              options={(["list", "grid", "strip"] as const).map((option) => ({ value: option, label: text.layouts[option] }))}
              className="[&>button]:flex-1"
            />
          </Field>
          <Field>
            <FieldTitle>{text.order}</FieldTitle>
            <SegmentedControl
              size="sm"
              mode="radio"
              aria-label={text.order}
              value={value.order}
              onValueChange={(order) => set({ order })}
              options={(["new", "helpful", "photo"] as const).map((option) => ({ value: option, label: text.orders[option] }))}
              className="[&>button]:flex-1"
            />
          </Field>
          <Field>
            <FieldTitle>{text.minStars}</FieldTitle>
            <Select value={String(value.minStars)} onValueChange={(next) => set({ minStars: Number(next) as ReviewDisplay["minStars"] })}>
              <SelectTrigger aria-label={text.minStars} aria-describedby={value.minStars > 1 ? `${id}-hint` : undefined}>
                <SelectValue />
              </SelectTrigger>
              <SelectContent position="popper">
                {starOptions.map((stars) => (
                  <SelectItem key={stars} value={String(stars)}>
                    {stars === 1 ? text.allReviews : text.atLeast(stars)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {value.minStars > 1 && (
              <FieldDescription id={`${id}-hint`} className="text-[13px]">
                {text.minStarsHint(minStarsNote(value.minStars))}
              </FieldDescription>
            )}
          </Field>
          <div className="flex flex-col gap-4 text-sm">
            <label htmlFor={`${id}-own`} className="flex items-center justify-between gap-4">
              {text.includeOwn}
              <Switch id={`${id}-own`} checked={value.includeOwn} onCheckedChange={(includeOwn) => set({ includeOwn })} />
            </label>
            <label htmlFor={`${id}-mask`} className="flex items-center justify-between gap-4">
              {text.maskNames}
              <Switch id={`${id}-mask`} checked={value.maskNames} onCheckedChange={(maskNames) => set({ maskNames })} />
            </label>
          </div>
        </div>

        <div className="min-w-0 bg-foreground/[0.045] p-3 @min-[36rem]/outside:p-6 @min-[54rem]/outside:p-8">
          {/* `light`: the store does not turn dark because the merchant's panel is. Scrolls on its own, so the settings stay next to it. */}
          <div
            role="region"
            aria-label={text.preview}
            tabIndex={0}
            className="light flex max-h-[38rem] flex-col gap-7 overflow-y-auto rounded-xl bg-card p-(--review-bleed) text-card-foreground shadow-card outline-none [--review-bleed:1.25rem] [scrollbar-width:thin] focus-visible:ring-3 focus-visible:ring-ring/30 @min-[36rem]/outside:[--review-bleed:2rem] @min-[54rem]/outside:h-[38rem]"
          >
            {product && (
              <div className="flex items-center gap-4">
                <MediaThumb size="lg" src={product.image} fit="contain" />
                <span className="min-w-0 text-lg font-semibold tracking-[-0.02em] [overflow-wrap:anywhere]">{product.title}</span>
              </div>
            )}
            <ReviewWidget reviews={reviews} counts={counts} display={value} loading={loading} labels={widgetLabels} />
          </div>
        </div>
      </div>
    </div>
  )
}

export {
  OutsideReviews,
  ReviewWidget,
  type OutsideReviewsLabels,
  type OutsideReviewsProps,
  type ReviewFeed,
  type ReviewWidgetLabels,
  type ReviewWidgetProps,
}
