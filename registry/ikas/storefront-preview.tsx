"use client"

import * as React from "react"
import { AnimatePresence, motion } from "motion/react"
import { MonitorIcon, MoveIcon, PlusIcon, SmartphoneIcon } from "lucide-react"

import { INSTANT, SPRING, usePrefersReducedMotion } from "@/lib/motion"
import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import { SegmentedControl } from "@/components/ikas/segmented-control"

type StorefrontPage = "home" | "product" | "cart"
type StorefrontDevice = "desktop" | "mobile"

/** Where a widget can go, as `page.place`: one string to save, and all the store script needs. */
type StorefrontSlot =
  | "home.top"
  | "home.after-hero"
  | "product.top"
  | "product.after-price"
  | "product.after-button"
  | "product.after-description"
  | "cart.top"
  | "cart.after-items"
  | "cart.before-checkout"

/** The places in reading order with their names, e.g. for a list of widgets. */
const storefrontSlotLabels: Record<StorefrontSlot, string> = {
  "home.top": "Sayfanın en üstü",
  "home.after-hero": "Ana görselin altı",
  "product.top": "Sayfanın en üstü",
  "product.after-price": "Fiyatın altı",
  "product.after-button": "Sepete ekle butonunun altı",
  "product.after-description": "Açıklamanın altı",
  "cart.top": "Sayfanın en üstü",
  "cart.after-items": "Ürünlerin altı",
  "cart.before-checkout": "Ödeme butonunun üstü",
}
const allSlots = Object.keys(storefrontSlotLabels) as StorefrontSlot[]
const pageLabels: Record<StorefrontPage, string> = { home: "Ana sayfa", product: "Ürün", cart: "Sepet" }
const allPages = Object.keys(pageLabels) as StorefrontPage[]
const pageOf = (slot: StorefrontSlot) => slot.split(".")[0] as StorefrontPage

type StorefrontPreviewLabels = {
  /** Accessible name of the whole preview. */
  preview: string
  page: string
  /** Only the pages you rename. */
  pages: Partial<Record<StorefrontPage, string>>
  /** Only the places you rename. */
  slots: Partial<Record<StorefrontSlot, string>>
  device: string
  desktop: string
  mobile: string
  /** The button while the widget has no place yet. */
  place: string
  move: string
  cancel: string
  placing: string
  notPlaced: string
  placedAt: (slot: string) => string
  /** The widget is on another page than the one shown. */
  elsewhere: (page: string, slot: string) => string
  /** Sample content of the drawn pages. */
  productTitle: string
  productPrice: string
  addToCart: string
  cartTitle: string
  checkout: string
}

const defaultLabels: StorefrontPreviewLabels = {
  preview: "Mağaza önizlemesi",
  page: "Sayfa",
  pages: {},
  slots: {},
  device: "Cihaz",
  desktop: "Masaüstü",
  mobile: "Mobil",
  place: "Yer seç",
  move: "Yerini değiştir",
  cancel: "Vazgeç",
  placing: "Widget'ın görüneceği yeri seçin.",
  notPlaced: "Widget henüz mağazada bir yere yerleştirilmedi.",
  placedAt: (slot) => `Görünen yer: ${slot}`,
  elsewhere: (page, slot) => `Bu sayfada görünmüyor. Yeri: ${page}, ${slot.toLocaleLowerCase("tr")}`,
  productTitle: "Keten gömlek",
  productPrice: "₺899",
  addToCart: "Sepete ekle",
  cartTitle: "Sepetim",
  checkout: "Ödemeye geç",
}

type StorefrontPreviewProps = Omit<React.ComponentProps<"section">, "children" | "slot"> & {
  /** The widget as the store renders it, or a function when it looks different per place or device. */
  children: React.ReactNode | ((slot: StorefrontSlot, device: StorefrontDevice) => React.ReactNode)
  /** Where the widget sits now. null while it has no place; the preview then opens asking for one. */
  slot: StorefrontSlot | null
  /** Lets the merchant pick a place on the page. Without it the preview only shows. */
  onSlotChange?: (slot: StorefrontSlot) => void
  /** The places your widget supports. Pages without one are left out. */
  slots?: StorefrontSlot[]
  /** Device shown first. Left out, it is the desktop, or the phone where the preview is narrow. */
  defaultDevice?: StorefrontDevice
  /** Height of the page area in pixels; a longer page scrolls inside it. */
  height?: number
  /** Replaces the built-in texts, the names of pages and places, and the sample product. */
  labels?: Partial<StorefrontPreviewLabels>
}

const PHONE = 300
/** Narrower than this, a desktop page is drawn at this width and scaled down, so it keeps its own layout. */
const DESKTOP = 560
/** Below this a scaled desktop page is too small to open with. */
const NARROW = 440
const HEADER = 41

const Line = ({ className }: { className?: string }) => <span aria-hidden className={cn("block h-2 rounded-full bg-foreground/10", className)} />
const Box = ({ className }: { className?: string }) => <span aria-hidden className={cn("block rounded-md bg-foreground/[0.06]", className)} />
const FakeButton = ({ children }: { children: React.ReactNode }) => (
  <span aria-hidden className="flex h-9 shrink-0 items-center justify-center rounded-md bg-primary text-[13px] font-medium text-primary-foreground">
    {children}
  </span>
)

/**
 * A neutral stand-in for the merchant's store with the real widget in it: home, product and cart page, on desktop
 * and phone. The merchant moves the widget by picking one of the named places on the page.
 */
function StorefrontPreview({ children, slot, onSlotChange, slots = allSlots, defaultDevice, height = 460, labels, className, onKeyDown, ...props }: StorefrontPreviewProps) {
  const text = { ...defaultLabels, ...labels }
  const slotName = (id: StorefrontSlot) => text.slots[id] ?? storefrontSlotLabels[id]
  const pageName = (id: StorefrontPage) => text.pages[id] ?? pageLabels[id]
  const reduce = usePrefersReducedMotion()
  const pages = allPages.filter((id) => (slot && pageOf(slot) === id) || slots.some((other) => pageOf(other) === id))
  const [page, setPage] = React.useState<StorefrontPage>(slot ? pageOf(slot) : (pages[0] ?? "home"))
  const [shownSlot, setShownSlot] = React.useState(slot)
  const [picked, setPicked] = React.useState(defaultDevice)
  const [width, setWidth] = React.useState(0)
  const [placing, setPlacing] = React.useState(!slot && Boolean(onSlotChange))
  const stage = React.useRef<HTMLDivElement>(null)
  const scroller = React.useRef<HTMLDivElement>(null)
  const toggle = React.useRef<HTMLButtonElement>(null)

  // A place that changes from outside (undo, a saved version) brings its page with it.
  if (slot !== shownSlot) {
    setShownSlot(slot)
    if (slot) setPage(pageOf(slot))
  }

  const device = picked ?? (width > 0 && width < NARROW ? "mobile" : "desktop")
  const mobile = device === "mobile"
  const scale = !mobile && width > 0 && width < DESKTOP ? width / DESKTOP : 1
  const canPlace = Boolean(onSlotChange) && slots.some((id) => id !== slot)

  React.useLayoutEffect(() => {
    const node = stage.current
    if (!node) return
    const measure = () => {
      const style = getComputedStyle(node)
      const next = node.clientWidth - parseFloat(style.paddingLeft) - parseFloat(style.paddingRight)
      // Hidden behind a tab it measures 0; the last known width stays right.
      if (next > 0) setWidth(next)
    }
    measure()
    const observer = new ResizeObserver(measure)
    observer.observe(node)
    return () => observer.disconnect()
  }, [])

  // The widget is what the preview is for: bring it into the page area when it is below the fold.
  React.useEffect(() => {
    const box = scroller.current
    // Found by its place: after a move the old copy unmounts last and would clear a shared ref.
    const node = slot && box?.querySelector(`[data-place="${slot}"]`)
    if (!box || !node) return
    const outer = box.getBoundingClientRect()
    const inner = node.getBoundingClientRect()
    const below = inner.bottom - outer.bottom + 16 * scale
    const above = outer.top - inner.top + 16 * scale
    if (below > 0) box.scrollTop += below / scale
    else if (above > 0) box.scrollTop -= above / scale
  }, [slot, page, device, scale])

  function stop() {
    setPlacing(false)
    toggle.current?.focus({ preventScroll: true })
  }

  function place(next: StorefrontSlot) {
    // The pressed place disappears with this; the button that opened the choice takes the focus.
    stop()
    onSlotChange?.(next)
  }

  /** One spot on the page: the widget, a place to pick, or nothing. */
  const at = (id: StorefrontSlot) => (
    <AnimatePresence key={id} initial={false}>
      {slot === id ? (
        <motion.div
          key="widget"
          data-place={id}
          initial={{ opacity: 0, scale: 0.96 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={reduce ? INSTANT : SPRING}
          className={cn("min-w-0 shrink-0 rounded-md", placing && "outline-2 outline-offset-2 outline-ring")}
        >
          {typeof children === "function" ? children(id, device) : children}
        </motion.div>
      ) : (
        placing &&
        slots.includes(id) && (
          <motion.button
            key="target"
            type="button"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={reduce ? INSTANT : { duration: 0.15 }}
            onClick={() => place(id)}
            // Sized against the scale, so a place stays readable and easy to hit on a shrunken page.
            style={{ minHeight: 32 / scale, fontSize: 12 / scale, lineHeight: 1.3 }}
            className="flex w-full shrink-0 items-center justify-center gap-1.5 rounded-md border border-dashed border-info/60 bg-info-subtle px-2 py-1 font-medium text-info-subtle-foreground transition-[border-color,box-shadow] duration-150 outline-none hover:border-info hover:shadow-[inset_0_0_0_1px_var(--info)] focus-visible:border-info focus-visible:ring-3 focus-visible:ring-ring/40"
          >
            <PlusIcon aria-hidden className="size-[1.15em] shrink-0" />
            <span className="min-w-0">{slotName(id)}</span>
          </motion.button>
        )
      )}
    </AnimatePresence>
  )

  return (
    <section
      data-slot="storefront-preview"
      aria-label={text.preview}
      className={cn("@container/storefront flex min-w-0 flex-col gap-3", className)}
      onKeyDown={(event) => {
        onKeyDown?.(event)
        if (event.key === "Escape" && placing && !event.defaultPrevented) {
          event.stopPropagation()
          stop()
        }
      }}
      {...props}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        {pages.length > 1 ? (
          <SegmentedControl size="sm" aria-label={text.page} value={page} onValueChange={setPage} options={pages.map((id) => ({ value: id, label: pageName(id) }))} />
        ) : (
          <span className="text-sm font-medium">{pageName(page)}</span>
        )}
        <div className="flex grow items-center justify-end gap-2">
          {canPlace && (
            <Button
              ref={toggle}
              type="button"
              variant={placing ? "soft" : "outline"}
              size="sm"
              aria-expanded={placing}
              onClick={() => setPlacing(!placing)}
              className="@max-[26rem]/storefront:mr-auto"
            >
              {!placing && <MoveIcon data-icon="inline-start" />}
              {placing ? text.cancel : slot ? text.move : text.place}
            </Button>
          )}
          <SegmentedControl
            size="sm"
            mode="radio"
            aria-label={text.device}
            value={device}
            onValueChange={setPicked}
            options={[
              { value: "desktop", icon: <MonitorIcon />, "aria-label": text.desktop },
              { value: "mobile", icon: <SmartphoneIcon />, "aria-label": text.mobile },
            ]}
          />
        </div>
      </div>

      <div ref={stage} className="flex justify-center rounded-xl bg-muted p-3 shadow-inset">
        {/* `light`: the store does not turn dark because the merchant's panel is. */}
        <div
          className="light max-w-full shrink-0 overflow-hidden rounded-lg bg-card text-card-foreground shadow-card transition-[width] duration-200 ease-(--ease-out) motion-reduce:transition-none"
          style={{ width: mobile ? PHONE : "100%", height: height + HEADER }}
        >
          <div className="flex size-full origin-top-left flex-col" style={scale < 1 ? { width: DESKTOP, height: (height + HEADER) / scale, transform: `scale(${scale})` } : undefined}>
            <div aria-hidden className="flex h-10 shrink-0 items-center gap-3 border-b px-4">
              <Line className="w-14 bg-foreground/20" />
              <Line className="ml-auto w-8" />
              <Line className="w-8" />
            </div>
            <div ref={scroller} className="flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto p-4 [scrollbar-width:thin]">
              {page === "home" && (
                <>
                  {at("home.top")}
                  <Box className="h-36 shrink-0" />
                  {at("home.after-hero")}
                  <div aria-hidden className={cn("grid gap-3", mobile ? "grid-cols-2" : "grid-cols-4")}>
                    {[0, 1, 2, 3].map((index) => (
                      <div key={index} className="flex flex-col gap-2">
                        <Box className="h-24" />
                        <Line className="w-4/5" />
                        <Line className="w-2/5" />
                      </div>
                    ))}
                  </div>
                </>
              )}
              {page === "product" && (
                <>
                  {at("product.top")}
                  <div className={cn("grid gap-4", !mobile && "grid-cols-2")}>
                    <Box className={mobile ? "h-44" : "h-72"} />
                    <div className="flex min-w-0 flex-col gap-3">
                      <span aria-hidden className="text-base font-semibold">
                        {text.productTitle}
                      </span>
                      <span aria-hidden className="text-sm font-medium tabular-nums">
                        {text.productPrice}
                      </span>
                      {at("product.after-price")}
                      <div aria-hidden className="flex gap-2">
                        {["S", "M", "L"].map((size) => (
                          <span key={size} className={cn("flex size-8 items-center justify-center rounded-md border text-xs", size === "M" && "border-foreground")}>
                            {size}
                          </span>
                        ))}
                      </div>
                      <FakeButton>{text.addToCart}</FakeButton>
                      {at("product.after-button")}
                      <Line />
                      <Line className="w-5/6" />
                      <Line className="w-3/5" />
                      {at("product.after-description")}
                    </div>
                  </div>
                </>
              )}
              {page === "cart" && (
                <>
                  {at("cart.top")}
                  <span aria-hidden className="text-base font-semibold">
                    {text.cartTitle}
                  </span>
                  {[0, 1].map((index) => (
                    <div key={index} aria-hidden className="flex items-center gap-3 border-b pb-3">
                      <Box className="size-14 shrink-0" />
                      <div className="flex flex-1 flex-col gap-2">
                        <Line className="w-3/5" />
                        <Line className="w-1/4" />
                      </div>
                      <Line className="w-10 bg-foreground/20" />
                    </div>
                  ))}
                  {at("cart.after-items")}
                  <div aria-hidden className="flex justify-between">
                    <Line className="w-16" />
                    <Line className="w-14 bg-foreground/20" />
                  </div>
                  {at("cart.before-checkout")}
                  <FakeButton>{text.checkout}</FakeButton>
                </>
              )}
            </div>
          </div>
        </div>
      </div>

      <p role="status" className="text-[13px] text-muted-foreground">
        {placing ? text.placing : !slot ? text.notPlaced : pageOf(slot) === page ? text.placedAt(slotName(slot)) : text.elsewhere(pageName(pageOf(slot)), slotName(slot))}
      </p>
    </section>
  )
}

export { StorefrontPreview, storefrontSlotLabels, type StorefrontDevice, type StorefrontPage, type StorefrontPreviewLabels, type StorefrontPreviewProps, type StorefrontSlot }
