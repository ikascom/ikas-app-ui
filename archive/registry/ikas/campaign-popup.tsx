import * as React from "react"
import { ClockIcon, HeadingIcon, ImageIcon, ListIcon, MailIcon, MousePointerClickIcon, ScaleIcon, ShieldCheckIcon, TicketPercentIcon, TypeIcon, XIcon, type LucideIcon } from "lucide-react"

import {
  campaignHero,
  quietInk,
  timeLeft,
  type Campaign,
  type CampaignBlock,
  type CampaignBlockKind,
  type CampaignDesign,
  type CampaignProduct,
  type CampaignTheme,
} from "@/lib/campaign-content"
import { inkOn, mixColors } from "@/lib/store-color"
import { formatMoney as formatLira } from "@/lib/store-format"
import { cn } from "@/lib/utils"
import { MediaThumb } from "@/components/ikas/media-thumb"

type CampaignBlockInfo = {
  /** Name in menus and toolbars. */
  label: string
  /** What the block's text is, e.g. "Buton yazısı". Accessible name of the field it is typed in. */
  field: string
  /** What the size changes. */
  sizeLabel: string
  Icon: LucideIcon
  /** Text and size a new block starts with. */
  text: string
  size: number
  min: number
  max: number
  /** How much one press of a size button changes. */
  step: number
}

const type = { sizeLabel: "Yazı boyutu", step: 1 }

/** Every kind of block: its name, icon, starting text and size limits. In menu order. */
const campaignBlocks: Record<CampaignBlockKind, CampaignBlockInfo> = {
  title: { ...type, label: "Başlık", field: "Başlık", Icon: HeadingIcon, text: "Teklifi tek cümleyle yazın", size: 32, min: 20, max: 64 },
  text: { ...type, label: "Metin", field: "Metin", Icon: TypeIcon, text: "Müşterinin ne kazanacağını anlatın.", size: 15, min: 13, max: 20 },
  image: { label: "Görsel", field: "Görsel açıklaması", sizeLabel: "Yükseklik", Icon: ImageIcon, text: "Kampanya görseli", size: 220, min: 120, max: 560, step: 10 },
  button: { ...type, label: "Buton", field: "Buton yazısı", Icon: MousePointerClickIcon, text: "Ürünleri görün", size: 15, min: 13, max: 20 },
  coupon: { ...type, label: "Kupon kodu", field: "Kod", Icon: TicketPercentIcon, text: "KOD10", size: 17, min: 14, max: 26 },
  countdown: { label: "Geri sayım", field: "Bitiş bilgisi", sizeLabel: "Rakam boyutu", Icon: ClockIcon, text: "Kampanyanın bitişine kalan süre", size: 30, min: 20, max: 40, step: 1 },
  products: { ...type, label: "Sepetteki ürünler", field: "Toplam satırı", Icon: ListIcon, text: "Toplam", size: 15, min: 13, max: 18 },
  email: { ...type, label: "E-posta alanı", field: "Alanın içindeki yazı", Icon: MailIcon, text: "E-posta adresiniz", size: 15, min: 13, max: 18 },
  consent: { ...type, label: "İleti izni", field: "İzin cümlesi", Icon: ShieldCheckIcon, text: "Kampanya ve yeniliklerle ilgili e-posta almak istiyorum.", size: 12, min: 12, max: 15 },
  note: { ...type, label: "Koşullar", field: "Tarih ve koşullar", Icon: ScaleIcon, text: "Kampanyanın tarihini ve koşullarını yazın.", size: 12, min: 11, max: 14 },
}

/** Words of the store that are not part of the campaign itself. */
type CampaignPopupLabels = {
  copy: string
  /** Link next to the consent sentence. The privacy notice is separate from the consent. */
  privacy: string
  days: string
  hours: string
  minutes: string
  seconds: string
}

const defaultLabels: CampaignPopupLabels = { copy: "Kopyala", privacy: "Aydınlatma metni", days: "gün", hours: "saat", minutes: "dakika", seconds: "saniye" }

/** A line or an outline in the theme's own colors. */
const hairline = ({ background, text }: CampaignTheme, share: number) => mixColors(background, text, share)

/** The merchant's picture, or a plain area mixed from the theme colors while there is none. */
function Picture({ block, theme, alt }: { block: CampaignBlock; theme: CampaignTheme; alt: string }) {
  return <MediaThumb size="fill" src={block.image} alt={alt} className="rounded-none border-0" style={{ background: hairline(theme, 0.07), color: quietInk(theme, 0.5) }} />
}

type CampaignBlockViewProps = {
  block: CampaignBlock
  /** Colors, corners and fonts. A `Campaign` or an `Email` fits as it is. */
  design: CampaignDesign
  /** Takes the place of the block's text, e.g. a field to type in. */
  slot?: React.ReactNode
  /** Lines of the `products` block. Without them two empty lines show where they will be. */
  products?: CampaignProduct[]
  /** Current time, for `countdown`. */
  now?: Date
  /** Writes the prices. */
  formatMoney?: (value: number) => string
  /** Replaces the built-in Turkish words. */
  labels?: Partial<CampaignPopupLabels>
}

/** One block as the customer sees it. A picture of it: fields cannot be typed in, buttons do not press, the counter stands still. */
function CampaignBlockView({ block, design, slot, products, now, formatMoney = formatLira, labels: labelsProp }: CampaignBlockViewProps) {
  const labels = { ...defaultLabels, ...labelsProp }
  const { theme, align = "left" } = design
  const { kind, size } = block
  const text = slot ?? block.text
  const corner = Math.min(design.radius, 10)

  switch (kind) {
    case "image":
      return (
        <div style={{ height: size }}>
          <Picture block={block} theme={theme} alt={block.text} />
        </div>
      )
    case "title":
      return (
        <div className="text-balance break-words" style={{ fontSize: size, lineHeight: 1.08, letterSpacing: "-0.025em", fontFamily: design.headingFont, fontWeight: design.headingWeight ?? 600 }}>
          {text}
        </div>
      )
    case "text":
      return (
        <div className="text-pretty break-words" style={{ fontSize: size, lineHeight: 1.5, color: quietInk(theme, 0.78) }}>
          {text}
        </div>
      )
    case "countdown": {
      const left = now ? timeLeft(block.endsAt, now) : null
      return (
        <div className={cn("flex flex-col gap-2", align === "center" && "items-center")}>
          <span className={cn("flex flex-wrap gap-y-2 tabular-nums", align === "center" && "justify-center")}>
            {(["days", "hours", "minutes", "seconds"] as const).map((unit, index) => (
              <span key={unit} className={cn("flex min-w-14 flex-col gap-1", index > 0 && "border-l pl-3", align === "center" && "items-center px-3")} style={{ borderColor: hairline(theme, 0.22) }}>
                <span className="font-semibold" style={{ fontSize: size, lineHeight: 1, letterSpacing: "-0.03em" }}>
                  {left ? String(left[unit]).padStart(2, "0") : "––"}
                </span>
                <span className="text-xs" style={{ color: quietInk(theme, 0.7) }}>
                  {labels[unit]}
                </span>
              </span>
            ))}
          </span>
          <span className="w-full text-[13px]" style={{ color: quietInk(theme, 0.76) }}>
            {text}
          </span>
        </div>
      )
    }
    case "coupon":
      return (
        <span className="flex min-h-12 w-full items-center justify-between gap-3 border px-4 py-2" style={{ borderRadius: corner, borderColor: hairline(theme, 0.36) }}>
          <span className="min-w-0 flex-1 text-left font-semibold tracking-[0.04em] break-words" style={{ fontSize: size }}>
            {text}
          </span>
          <span className="shrink-0 text-[13px] font-medium underline underline-offset-4">{labels.copy}</span>
        </span>
      )
    case "products":
      return (
        <div className="flex flex-col text-left" style={{ fontSize: size }}>
          {(products ?? [null, null]).map((product, index) => (
            <span key={product?.id ?? index} className="flex items-center gap-3.5 border-b py-2.5 first:pt-0" style={{ borderColor: hairline(theme, 0.14) }}>
              <span className="size-14 shrink-0 overflow-hidden" style={{ borderRadius: corner * 0.7 }}>
                <MediaThumb size="fill" fit="contain" src={product?.image} className="rounded-none border-0" style={{ background: hairline(theme, 0.06), color: quietInk(theme, 0.5) }} />
              </span>
              {product ? (
                <>
                  <span className="flex min-w-0 flex-1 flex-col leading-snug">
                    <span className="font-medium break-words">{product.title}</span>
                    {(product.note || (product.quantity ?? 1) > 1) && (
                      <span className="text-[13px]" style={{ color: quietInk(theme, 0.66) }}>
                        {[product.note, (product.quantity ?? 1) > 1 && `${product.quantity} ×`].filter(Boolean).join(" · ")}
                      </span>
                    )}
                  </span>
                  <span className="shrink-0 tabular-nums">{formatMoney(product.price * (product.quantity ?? 1))}</span>
                </>
              ) : (
                <span aria-hidden className="flex flex-1 flex-col gap-2">
                  <span className="h-2 w-3/5 rounded-full" style={{ background: hairline(theme, 0.16) }} />
                  <span className="h-2 w-1/3 rounded-full" style={{ background: hairline(theme, 0.1) }} />
                </span>
              )}
            </span>
          ))}
          <span className="flex justify-between gap-4 pt-3 font-semibold">
            <span className="min-w-0 flex-1 break-words">{text}</span>
            {products && <span className="shrink-0 tabular-nums">{formatMoney(products.reduce((sum, product) => sum + product.price * (product.quantity ?? 1), 0))}</span>}
          </span>
        </div>
      )
    case "email":
      return (
        <span className="flex min-h-12 w-full items-center border px-4 py-2 text-left" style={{ fontSize: size, borderRadius: corner, borderColor: hairline(theme, 0.36), color: quietInk(theme, 0.66) }}>
          <span className="min-w-0 flex-1 break-words">{text}</span>
        </span>
      )
    case "consent":
      return (
        // Never ticked beforehand, and the privacy notice is a link of its own: consent and notice are separate things.
        <span className="flex items-start gap-2.5 text-left leading-[1.45]" style={{ fontSize: size, color: quietInk(theme, 0.8) }}>
          <span aria-hidden className="mt-px size-4 shrink-0 rounded-[4px] border" style={{ borderColor: hairline(theme, 0.5) }} />
          <span className="min-w-0 flex-1 break-words">
            {text} <span className="whitespace-nowrap underline underline-offset-2">{labels.privacy}</span>
          </span>
        </span>
      )
    case "note":
      return (
        <div className="text-pretty break-words" style={{ fontSize: size, lineHeight: 1.45, color: quietInk(theme, 0.66) }}>
          {text}
        </div>
      )
    case "button":
      return (
        <span className="flex min-h-12 w-full items-center justify-center px-6 py-2 text-center font-semibold" style={{ fontSize: size, lineHeight: 1.3, borderRadius: corner, background: theme.accent, color: inkOn(theme.accent) }}>
          <span className="min-w-0 break-words">{text}</span>
        </span>
      )
  }
}

/** These belong to what stands above them, so they sit closer. */
const attached: CampaignBlockKind[] = ["button", "email", "consent", "note"]

type CampaignPopupProps = Omit<React.ComponentProps<"div">, "children"> & {
  /** What the popup says and how it looks. Name, placement and rules are not drawn here. */
  campaign: Pick<Campaign, "blocks" | "layout" | "width" | keyof CampaignDesign>
  /** Phone width: `side` becomes `cover`, and the picture gets shorter. */
  compact?: boolean
  /** Lines of the `products` block. Without them two empty lines show where they will be. */
  products?: CampaignProduct[]
  /** Current time, for `countdown`. */
  now?: Date
  /** Writes the prices. */
  formatMoney?: (value: number) => string
  /** Replaces the built-in Turkish words. */
  labels?: Partial<CampaignPopupLabels>
  /** Wraps each block, e.g. to make it selectable. `fills`: the picture covers an edge of the popup, so frames go inside. */
  renderBlock?: (block: CampaignBlock, view: React.ReactNode, fills: boolean) => React.ReactNode
}

/** The popup as the store shows it, as a still picture. Studio, list and gallery all draw this one. */
function CampaignPopup({ campaign, compact = false, products, now, formatMoney, labels, renderBlock, className, style, ...props }: CampaignPopupProps) {
  const { blocks, theme, radius, width, align = "left" } = campaign
  const hero = campaignHero(campaign)
  const layout = !hero ? "stack" : compact && campaign.layout === "side" ? "cover" : campaign.layout
  const rest = blocks.filter((block) => block !== hero)
  const draw = (block: CampaignBlock, view: React.ReactNode, fills: boolean) => <React.Fragment key={block.id}>{renderBlock ? renderBlock(block, view, fills) : view}</React.Fragment>
  const gap = (index: number) => (index === 0 ? 0 : attached.includes(rest[index].kind) && !["title", "text"].includes(rest[index - 1].kind) ? 12 : 18)

  return (
    <div
      data-slot="campaign-popup"
      data-layout={layout}
      className={cn("relative flex max-w-full overflow-hidden antialiased", layout === "side" ? "flex-row" : "flex-col", align === "center" ? "text-center" : "text-left", className)}
      style={{
        width: layout === "side" ? width * 2 : width,
        minHeight: layout === "full" ? hero?.size : undefined,
        borderRadius: radius,
        background: theme.background,
        color: theme.text,
        fontFamily: campaign.font,
        boxShadow: "0 0 0 1px var(--shade-border), 0 30px 60px -20px color-mix(in oklab, black 40%, transparent)",
        ...style,
      }}
      {...props}
    >
      {hero && (
        <div className={cn(layout === "side" && "w-1/2 shrink-0", layout === "full" && "absolute inset-0")} style={{ height: layout === "cover" ? (compact ? Math.min(hero.size, 200) : hero.size) : undefined }}>
          {draw(hero, <Picture block={hero} theme={theme} alt={hero.text} />, true)}
        </div>
      )}
      {/* On top of a full picture the empty space lets clicks through to it. */}
      <div className={cn("pointer-events-none relative flex min-w-0 flex-1 flex-col *:pointer-events-auto", layout === "side" ? "justify-center px-10 py-11" : compact ? "p-6" : "p-8", layout === "stack" && blocks[0]?.kind !== "image" && "pt-10")}>
        {rest.map((block, index) => (
          <div key={block.id} style={{ marginTop: gap(index) }}>
            {draw(block, <CampaignBlockView block={block} design={campaign} products={products} now={now} formatMoney={formatMoney} labels={labels} />, false)}
          </div>
        ))}
      </div>
      <span
        aria-hidden
        className="absolute top-3 right-3 flex size-9 items-center justify-center rounded-full"
        style={{ color: theme.text, background: layout === "stack" || layout === "side" ? undefined : `color-mix(in oklab, ${theme.background} 88%, transparent)` }}
      >
        <XIcon className="size-4.5" />
      </span>
    </div>
  )
}

export { CampaignBlockView, CampaignPopup, campaignBlocks, type CampaignBlockInfo, type CampaignBlockViewProps, type CampaignPopupLabels, type CampaignPopupProps }
