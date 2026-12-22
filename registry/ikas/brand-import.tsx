"use client"

import * as React from "react"
import { RotateCcwIcon, RotateCwIcon, TriangleAlertIcon } from "lucide-react"

import { cn } from "@/lib/utils"
import { contrastRatio, inkOn, normalizeHex, readableOn } from "@/lib/store-color"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Skeleton } from "@/components/ui/skeleton"
import { Banner } from "@/components/ikas/banner"
import { ColorPicker } from "@/components/ikas/color-picker"
import { SegmentedControl } from "@/components/ikas/segmented-control"

/** The look of the store. Colors are hex strings. */
type BrandKit = {
  /** Buttons and highlights. */
  accent: string
  background: string
  text: string
  /** `value` of one of the font options. */
  font: string
  /** Corner radius in pixels. */
  radius: number
}

type BrandFont = {
  value: string
  label: string
  /** CSS font-family with a fallback, e.g. "Georgia, serif". Your app loads the font itself. */
  family: string
}

type BrandCorner = { value: number; label: string }

type BrandImportLabels = {
  title: string
  accent: string
  background: string
  text: string
  font: string
  radius: string
  /** Under the title. `own` settings are the merchant's, `missing` ones were not found in the store. */
  status: (own: number, following: number, missing: number) => string
  /** Badge of a setting the merchant changed. */
  own: string
  ownDescription: string
  /** Under a setting the store gave, when `sources` does not say where it is from. */
  followingDescription: string
  /** Under a setting that was not found in the store. */
  missingDescription: string
  /** Name of the button that makes one setting follow the store again. */
  reset: (setting: string) => string
  /** The same button for a setting the store does not have. */
  resetToDefault: (setting: string) => string
  resetAll: string
  weakContrast: string
  fixContrast: string
  loading: string
  errorTitle: string
  errorDescription: string
  retry: string
}

const defaultLabels: BrandImportLabels = {
  title: "Mağazanızın görünümü",
  accent: "Ana renk",
  background: "Zemin",
  text: "Yazı",
  font: "Yazı tipi",
  radius: "Köşeler",
  status: (own, following, missing) => {
    if (own === 0 && missing === 0) return "Hepsi mağazanızı izliyor. Temanız değişince burası da değişir."
    const parts = [
      own > 0 && `${own} ayar size özel`,
      following > 0 && `${following} ${own > 0 ? "tanesi" : "ayar"} mağazanızı izliyor`,
      missing > 0 && `${missing} ${own + following > 0 ? "tanesi" : "ayar"} temanızda bulunamadı`,
    ]
    return `${parts.filter(Boolean).join(", ")}.`
  },
  own: "Size özel",
  ownDescription: "Tema değişse de böyle kalır",
  followingDescription: "Mağazanızdan",
  missingDescription: "Temada bulunamadı, hazır değer kullanılıyor",
  reset: (setting) => `${setting}: mağazadaki hâline döndür`,
  resetToDefault: (setting) => `${setting}: hazır değere döndür`,
  resetAll: "Hepsini mağazaya döndür",
  weakContrast: "Yazı bu zeminde zor okunuyor.",
  fixContrast: "Okunur bir ton seç",
  loading: "Mağazanızın görünümü okunuyor",
  errorTitle: "Mağazanızın görünümü okunamadı",
  errorDescription: "Aşağıdaki değerler kullanılıyor. Tekrar deneyebilir ya da kendiniz seçebilirsiniz.",
  retry: "Tekrar dene",
}

const defaultCorners: BrandCorner[] = [
  { value: 0, label: "Düz" },
  { value: 6, label: "Az" },
  { value: 14, label: "Yuvarlak" },
]

const keys = ["accent", "background", "text", "font", "radius"] as const
type BrandKey = (typeof keys)[number]

/** Above this many fonts the choice becomes a menu. */
const MAX_FONT_SEGMENTS = 3

/** Hex values in one spelling; anything unusable counts as not given. */
function clean(kit: Partial<BrandKit>, fonts: BrandFont[]): Partial<BrandKit> {
  const color = (value?: string) => (value && normalizeHex(value)) || undefined
  return {
    accent: color(kit.accent),
    background: color(kit.background),
    text: color(kit.text),
    font: fonts.some((font) => font.value === kit.font) ? kit.font : undefined,
    radius: typeof kit.radius === "number" && Number.isFinite(kit.radius) ? kit.radius : undefined,
  }
}

type BrandImportProps = Omit<React.ComponentProps<"section">, "children"> & {
  /** What was read from the store's theme. Leave out what was not found. */
  store: Partial<BrandKit>
  /**
   * Only what the merchant changed. A setting that is not in here follows the store, so
   * `{ ...defaults, ...store, ...value }` is the look to use. Save this, not the result.
   */
  value: Partial<BrandKit>
  /** Called with the merchant's changes. A setting put back to the store's value is left out. */
  onValueChange: (value: Partial<BrandKit>) => void
  /** Fonts to choose from. A font of the store that is not in the list counts as not found. */
  fonts: BrandFont[]
  /** Corner choices. The store's own radius takes the place of the closest one. */
  corners?: BrandCorner[]
  /** Used for what the store did not give. Black on white, the first font and 6px corners when left out. */
  defaults?: Partial<BrandKit>
  /** Where each value was found, e.g. "Sepete ekle butonundan". */
  sources?: Partial<Record<keyof BrandKit, string>>
  /** The store is being read. */
  loading?: boolean
  /** The store could not be read. `true` uses the default text; a string or node replaces it. The merchant's changes stay. */
  error?: React.ReactNode
  /** Adds "Tekrar dene" to the error. Set `loading` while it runs. */
  onRetry?: () => void
  /** Draws the preview with the current look. An order card when left out. */
  children?: (kit: BrandKit, fontFamily: string) => React.ReactNode
  /** Replaces the Turkish texts. Pass only the ones you change. */
  labels?: Partial<BrandImportLabels>
}

/** Starts from the store's own look, shows where each value came from, and marks what no longer follows it. */
function BrandImport({
  store: storeProp,
  value: valueProp,
  onValueChange,
  fonts,
  corners = defaultCorners,
  defaults: defaultsProp,
  sources,
  loading = false,
  error,
  onRetry,
  children,
  labels: labelsProp,
  className,
  ...props
}: BrandImportProps) {
  const labels = { ...defaultLabels, ...labelsProp }
  const id = React.useId()
  const rootRef = React.useRef<HTMLElement>(null)

  const store = clean(storeProp, fonts)
  const value = clean(valueProp, fonts)
  const defaults = clean(defaultsProp ?? {}, fonts)
  const kit: BrandKit = {
    accent: value.accent ?? store.accent ?? defaults.accent ?? "black",
    background: value.background ?? store.background ?? defaults.background ?? "white",
    text: value.text ?? store.text ?? defaults.text ?? "black",
    font: value.font ?? store.font ?? defaults.font ?? fonts[0]?.value ?? "",
    radius: value.radius ?? store.radius ?? defaults.radius ?? 6,
  }
  // The keyword fallbacks above, in the spelling the rest of the kit uses.
  for (const key of ["accent", "background", "text"] as const) kit[key] = normalizeHex(kit[key]) ?? kit[key]
  const fontFamily = fonts.find((font) => font.value === kit.font)?.family ?? "inherit"

  const failed = Boolean(error)
  // While a retry runs the error stays, so nothing jumps; its button shows the wait.
  const reading = loading && !failed
  const own = keys.filter((key) => value[key] !== undefined)
  const missing = keys.filter((key) => value[key] === undefined && store[key] === undefined)
  const unread = failed && keys.every((key) => store[key] === undefined)
  const weak = !reading && (contrastRatio(kit.text, kit.background) ?? 21) < 4.5

  /** Buttons that go away with their click hand the focus to the setting they changed. */
  function focusRow(key: BrandKey) {
    requestAnimationFrame(() =>
      rootRef.current?.querySelector<HTMLElement>(`[data-brand-row="${key}"] :is([data-slot=color-picker-trigger],[role=radio][tabindex="0"],[role=combobox])`)?.focus()
    )
  }

  function set<K extends BrandKey>(key: K, next: BrandKit[K] | undefined) {
    const changed = { ...valueProp }
    if (next === undefined || next === store[key]) delete changed[key]
    else changed[key] = next
    onValueChange(changed)
  }

  const color = (key: "accent" | "background" | "text") => (
    <ColorPicker
      id={`${id}-${key}`}
      label={labels[key]}
      alpha={false}
      align="end"
      className="w-36 sm:w-36 @lg:w-44"
      value={kit[key]}
      onValueChange={(hex) => set(key, normalizeHex(hex) ?? undefined)}
      contrastWith={key === "text" ? kit.background : undefined}
    />
  )

  const nearest = (radius: number, options: BrandCorner[]) =>
    options.reduce<BrandCorner | undefined>((best, option) => (best && Math.abs(best.value - radius) <= Math.abs(option.value - radius) ? best : option), undefined)
  // Themes use radii like 8 or 10; the closest choice stands for the store's own, so picking it follows the store again.
  const storeCorner = store.radius === undefined ? undefined : nearest(store.radius, corners)
  const cornerOptions = corners.map((corner) => (corner === storeCorner && store.radius !== undefined ? { ...corner, value: store.radius } : corner))
  const corner = nearest(kit.radius, cornerOptions)

  const controls: Record<BrandKey, React.ReactNode> = {
    accent: color("accent"),
    background: color("background"),
    text: color("text"),
    font:
      fonts.length > MAX_FONT_SEGMENTS ? (
        <Select value={kit.font} onValueChange={(font) => set("font", font)}>
          <SelectTrigger aria-label={labels.font} className="w-36 @lg:w-44">
            <SelectValue />
          </SelectTrigger>
          <SelectContent position="popper" align="end">
            {fonts.map((font) => (
              <SelectItem key={font.value} value={font.value}>
                <span style={{ fontFamily: font.family }}>{font.label}</span>
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      ) : (
        <SegmentedControl
          size="sm"
          mode="radio"
          aria-label={labels.font}
          value={kit.font}
          onValueChange={(font) => font !== kit.font && set("font", font)}
          options={fonts.map((font) => ({ value: font.value, label: <span style={{ fontFamily: font.family }}>{font.label}</span> }))}
        />
      ),
    radius: (
      <SegmentedControl
        size="sm"
        mode="radio"
        aria-label={labels.radius}
        value={String(corner?.value)}
        onValueChange={(radius) => radius !== String(corner?.value) && set("radius", Number(radius))}
        options={cornerOptions.map((option) => ({ value: String(option.value), label: option.label }))}
      />
    ),
  }

  function describe(key: BrandKey) {
    if (value[key] !== undefined) return labels.ownDescription
    if (store[key] !== undefined) return sources?.[key] ?? labels.followingDescription
    // Nothing was read at all: the error above says so, "not found" would be wrong.
    return unread ? null : labels.missingDescription
  }

  return (
    <section
      ref={rootRef}
      data-slot="brand-import"
      aria-labelledby={`${id}-title`}
      aria-busy={loading || undefined}
      className={cn("@container min-w-0 overflow-hidden rounded-xl bg-card shadow-card", className)}
      {...props}
    >
      <div className="grid @3xl:grid-cols-[minmax(0,1fr)_minmax(18rem,22rem)]">
        <div className="flex min-w-0 flex-col gap-3 p-4 @lg:p-6">
          <div className="flex flex-wrap items-start justify-between gap-x-4 gap-y-2">
            <div className="flex min-w-0 flex-1 basis-56 flex-col gap-0.5">
              <h3 id={`${id}-title`} className="text-base font-semibold">
                {labels.title}
              </h3>
              <p id={`${id}-status`} tabIndex={-1} role="status" className="text-[13px] text-muted-foreground outline-none">
                {reading ? labels.loading : !unread && labels.status(own.length, keys.length - own.length - missing.length, missing.length)}
              </p>
            </div>
            {own.length > 1 && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => {
                  onValueChange({})
                  document.getElementById(`${id}-status`)?.focus({ preventScroll: true })
                }}
              >
                {labels.resetAll}
              </Button>
            )}
          </div>

          {failed && (
            <Banner
              status="danger"
              title={labels.errorTitle}
              actions={
                onRetry && (
                  <Button type="button" variant="outline" size="sm" loading={loading} onClick={onRetry}>
                    <RotateCwIcon data-icon="inline-start" data-anim="spin" />
                    {labels.retry}
                  </Button>
                )
              }
            >
              {error === true ? labels.errorDescription : error}
            </Banner>
          )}

          <div className="divide-y">
            {keys.map((key) => {
              const changed = value[key] !== undefined
              const isColor = key === "accent" || key === "background" || key === "text"
              const description = describe(key)
              const waiting = reading && !changed
              return (
                <div key={key} data-brand-row={key} className="flex min-h-16 items-center gap-3 py-2.5">
                  <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                    <span className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm font-medium">
                      {isColor ? <label htmlFor={`${id}-${key}`}>{labels[key]}</label> : labels[key]}
                      {changed && <Badge size="sm">{labels.own}</Badge>}
                    </span>
                    {waiting ? <Skeleton className="my-0.5 h-3.5 w-28" /> : description && <span className="text-[13px] text-muted-foreground">{description}</span>}
                  </div>
                  <div className="flex shrink-0 items-center gap-1">
                    {changed && (
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon-sm"
                        aria-label={store[key] === undefined ? labels.resetToDefault(labels[key]) : labels.reset(labels[key])}
                        onClick={() => {
                          set(key, undefined)
                          focusRow(key)
                        }}
                      >
                        <RotateCcwIcon />
                      </Button>
                    )}
                    <Skeleton loading={waiting}>
                      <div>{controls[key]}</div>
                    </Skeleton>
                  </div>
                </div>
              )
            })}
          </div>

          {/* Always in the page, so the warning is announced when it is filled in. */}
          <div role="status">
            {weak && (
              <div className="flex flex-wrap items-center gap-x-2 gap-y-1.5 rounded-lg bg-warning-subtle py-1.5 pr-1.5 pl-3 text-[13px] text-warning-subtle-foreground">
                <TriangleAlertIcon aria-hidden className="size-4 shrink-0" />
                <span className="flex-1 basis-40">{labels.weakContrast}</span>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="ml-auto"
                  onClick={() => {
                    set("text", readableOn(kit.text, kit.background))
                    focusRow("text")
                  }}
                >
                  {labels.fixContrast}
                </Button>
              </div>
            )}
          </div>
        </div>

        {/* The store's side of the glass: stays light whatever theme the panel is in. */}
        <div className="light flex min-w-0 items-center justify-center border-t bg-[color-mix(in_oklab,var(--muted),var(--foreground)_6%)] p-4 text-foreground @lg:p-6 @3xl:border-t-0 @3xl:border-l">
          <Skeleton loading={reading}>
            <div className="w-full max-w-sm">{children ? children(kit, fontFamily) : <BrandSample kit={kit} fontFamily={fontFamily} />}</div>
          </Skeleton>
        </div>
      </div>
    </section>
  )
}

type BrandSampleProps = Omit<React.ComponentProps<"div">, "title" | "children"> & {
  /** The look to draw with. */
  kit: BrandKit
  /** CSS font-family of the picked font. */
  fontFamily?: string
  title?: string
  description?: string
  /** Names under the progress line. */
  steps?: string[]
  /** Text on the button. */
  action?: string
}

/** A small order card in the store's look: enough surface to judge a color, a font and a corner. */
function BrandSample({
  kit,
  fontFamily = "inherit",
  title = "Siparişiniz yola çıktı",
  description = "Paketiniz kargoya verildi. Yarın gün içinde teslim edilmesi bekleniyor.",
  steps = ["Hazırlandı", "Yolda", "Teslim edildi"],
  action = "Kargoyu takip edin",
  className,
  style,
  ...props
}: BrandSampleProps) {
  return (
    <div
      data-slot="brand-sample"
      className={cn("flex w-full flex-col gap-4 p-5 shadow-overlay", className)}
      style={{ background: kit.background, color: kit.text, fontFamily, borderRadius: kit.radius * 1.3, ...style }}
      {...props}
    >
      <span className="text-xl leading-tight font-semibold tracking-tight">{title}</span>
      {/* The text color as it is: a softened one could be hard to read right after the contrast was fixed. */}
      <span className="text-sm leading-relaxed">{description}</span>
      <span className="flex flex-col gap-2">
        <span className="h-1.5 overflow-hidden" style={{ borderRadius: kit.radius, background: `color-mix(in oklab, ${kit.text} 14%, ${kit.background})` }}>
          <span className="block h-full w-2/3" style={{ background: kit.accent }} />
        </span>
        <span className="flex justify-between gap-2 text-xs">
          {steps.map((step) => (
            <span key={step}>{step}</span>
          ))}
        </span>
      </span>
      {/* A picture of a button: nothing here can be clicked. */}
      <span className="flex min-h-11 items-center justify-center px-4 text-center text-sm font-semibold" style={{ background: kit.accent, color: inkOn(kit.accent), borderRadius: kit.radius }}>
        {action}
      </span>
    </div>
  )
}

export {
  BrandImport,
  BrandSample,
  type BrandCorner,
  type BrandFont,
  type BrandImportLabels,
  type BrandImportProps,
  type BrandKit,
  type BrandSampleProps,
}
