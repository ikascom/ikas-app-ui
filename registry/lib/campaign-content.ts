/**
 * What a storefront campaign is made of, and what to check before it goes live. No React here: `CampaignPopup` draws
 * it, the server checks it again before publishing, and the storefront script reads the same data.
 */
import { contrastRatio, mixColors, normalizeHex } from "@/lib/store-color"
import { foldText } from "@/lib/store-format"
import type { DisplayRulesValue } from "@/lib/visitor-rules"

export type CampaignBlockKind = "image" | "title" | "text" | "countdown" | "coupon" | "products" | "email" | "consent" | "button" | "note"

/** One part of a popup or an e-mail. Every kind has one text and one size. */
export type CampaignBlock = {
  id: string
  kind: CampaignBlockKind
  /** What it says. For `image` the description of the picture, for `products` the name of the total line. */
  text: string
  /** Text size in pixels, for `image` its height. */
  size: number
  /** For `image`: address of the picture. Without it a plain area is drawn in its place. */
  image?: string
  /** For `button`: where it goes. Only an address `isSafeLink` accepts may become an `href`. */
  link?: string
  /** For `countdown`: the end as an ISO date, e.g. "2027-01-10T20:59:00.000Z". */
  endsAt?: string
}

/** Colors the merchant picked, as hex strings. */
export type CampaignTheme = {
  background: string
  text: string
  /** Fill of the button. The text on it is white or black, whichever reads better. */
  accent: string
}

/** The look shared by popups and e-mails. */
export type CampaignDesign = {
  theme: CampaignTheme
  /** Corner radius in pixels. */
  radius: number
  align?: "left" | "center"
  /** CSS font-family for all text, e.g. "Georgia, serif". Your app loads the font. Without it the page's own font is used. */
  font?: string
  /** CSS font-family for titles. */
  headingFont?: string
  /** Weight of titles, 600 when left out. */
  headingWeight?: number
}

/** stack: the picture sits among the text. cover: it fills the top. side: it fills the left half. full: it is the whole popup. */
export type CampaignLayout = "stack" | "cover" | "side" | "full"
export type CampaignPlacement = "center" | "corner" | "bottom"

export type Campaign = CampaignDesign & {
  id: string
  /** Only the merchant sees it. */
  name: string
  blocks: CampaignBlock[]
  layout: CampaignLayout
  /** Width of the text column in pixels. With `side` the popup is twice as wide. */
  width: number
  placement: CampaignPlacement
  rules: DisplayRulesValue
}

/** A line of the `products` block, from the customer's cart or your sample. */
export type CampaignProduct = {
  id: string
  title: string
  /** Second line, e.g. the variant. */
  note?: string
  price: number
  /** 1 when left out. */
  quantity?: number
  image?: string
}

const plain = (color: string) => normalizeHex(color) ?? color

/** An empty campaign to start from. Give it your own `id`. */
export const blankCampaign: Campaign = {
  id: "yeni",
  name: "Yeni kampanya",
  blocks: [],
  theme: { background: plain("white"), text: plain("black"), accent: plain("black") },
  layout: "stack",
  align: "left",
  radius: 12,
  width: 380,
  placement: "center",
  rules: { trigger: "delay", seconds: 5, depth: 50, audience: "all", frequency: "daily", device: "all" },
}

/** The picture that covers an edge of the popup, if the layout has one. It stands outside the order of the other blocks. */
export function campaignHero({ blocks, layout }: Pick<Campaign, "blocks" | "layout">) {
  return layout === "stack" ? undefined : blocks.find((block) => block.kind === "image")
}

/**
 * The text color thinned towards the ground, for second lines. `share` (0 to 1) is how much of the text color stays;
 * more of it is kept when the result would be hard to read.
 */
export function quietInk({ background, text }: CampaignTheme, share: number) {
  for (let kept = share; kept < 1; kept += 0.05) {
    const shade = mixColors(background, text, kept)
    if ((contrastRatio(shade, background) ?? 21) >= 4.5) return shade
  }
  return text
}

/** The end of a countdown, or undefined when there is none or it cannot be read as a date. */
export function parseEnd(endsAt: string | undefined) {
  const end = new Date(endsAt ?? "")
  return Number.isNaN(end.getTime()) ? undefined : end
}

/** Time left as the counter writes it. All zeros once it is over, null without a readable end. */
export function timeLeft(endsAt: string | undefined, now: Date) {
  const end = parseEnd(endsAt)
  if (!end) return null
  const seconds = Math.max(0, Math.floor((end.getTime() - now.getTime()) / 1000))
  return { days: Math.floor(seconds / 86_400), hours: Math.floor(seconds / 3600) % 24, minutes: Math.floor(seconds / 60) % 60, seconds: seconds % 60 }
}

/**
 * True for `https://`, `http://`, `mailto:` and `tel:` addresses and for paths of the store like "/sepet". Everything
 * else is refused: "javascript:" runs code in the store, and browsers read "//" and "/\\" as another site. Run it
 * wherever a saved link becomes an `href`.
 */
export function isSafeLink(link: string | undefined): link is string {
  const address = (link ?? "").trim()
  // Browsers drop tabs and line breaks inside an address, so "java\nscript:" would run.
  if ([...address].some((sign) => sign < " " || sign === "\u007f")) return false
  return /^(https?:\/\/[^\s/\\?#]|mailto:[^\s]|tel:[^\s]|\/(?![/\\]))/i.test(address)
}

/** What is wrong with the first button that cannot go anywhere, or null. */
export function buttonLinkProblem(blocks: CampaignBlock[]) {
  const lost = blocks.find((block) => block.kind === "button" && !isSafeLink(block.link))
  if (!lost) return null
  return lost.link?.trim() ? `“${lost.text}” butonunun adresi geçersiz, https:// ya da / ile başlamalı` : `“${lost.text}” butonu bir yere gitmiyor`
}

export type CampaignCheck = {
  id: "content" | "contrast" | "action" | "link" | "countdown" | "image" | "terms" | "consent"
  ok: boolean
  /** Turkish sentence for the merchant. Write your own by `id` for another language. */
  text: string
  /** Stops the publish while it is not ok. The others ask for a second look. */
  blocking?: boolean
}

/** What is empty, by kind, at the start of a sentence. */
const emptyNames: Record<CampaignBlockKind, string> = {
  image: "Görsel açıklaması",
  title: "Başlık",
  text: "Metin",
  countdown: "Bitiş bilgisi",
  coupon: "Kupon kodu",
  products: "Toplam satırı",
  email: "E-posta alanının yazısı",
  consent: "İzin cümlesi",
  button: "Buton yazısı",
  note: "Koşullar",
}

/** "Başlık boş", or null when every block has its text. */
export function emptyBlockText(blocks: CampaignBlock[]) {
  const empty = blocks.find((block) => !block.text.trim())
  return empty ? `${emptyNames[empty.kind]} boş` : null
}

/** What to look at before going live. Run it on the server too: a campaign with an open `blocking` check must not be published. With `now` a countdown that is already over is refused too. */
export function checkCampaign({ blocks, theme }: Pick<Campaign, "blocks" | "theme">, now?: Date): CampaignCheck[] {
  const has = (...kinds: CampaignBlockKind[]) => blocks.some((block) => kinds.includes(block.kind))
  const ratio = contrastRatio(theme.background, theme.text) ?? 1
  const empty = emptyBlockText(blocks)
  // The button is what sends the form.
  const unsent = has("email") && !has("button")
  const action = has("button")
  // Next to an e-mail field the button sends the form, so it needs no address.
  const lost = has("email") ? null : buttonLinkProblem(blocks)
  const offer = has("coupon", "countdown") || blocks.some((block) => block.kind !== "note" && /%\s?\d|indirim/.test(foldText(block.text)))

  const checks: CampaignCheck[] = [
    { id: "content", ok: blocks.length > 0 && !empty, blocking: true, text: blocks.length === 0 ? "Popup boş, en az bir öğe ekleyin" : (empty ?? "Tüm yazılar dolu") },
    { id: "contrast", ok: ratio >= 4.5, text: ratio >= 4.5 ? "Yazılar zeminde rahat okunuyor" : `Yazı ile zemin birbirine yakın (${ratio.toLocaleString("tr-TR", { maximumFractionDigits: 1 })}, en az 4,5 olmalı)` },
    { id: "action", ok: action, blocking: unsent, text: action ? "Müşterinin yapacağı bir şey var" : unsent ? "E-posta alanı var ama gönderecek buton yok" : "Buton yok, müşteri yalnızca okur" },
  ]
  if (has("button")) checks.push({ id: "link", ok: !lost, blocking: true, text: lost ?? "Butonun gideceği yer belli" })
  if (has("countdown")) {
    const ends = blocks.filter((block) => block.kind === "countdown").map((block) => parseEnd(block.endsAt))
    const open = ends.some((end) => !end)
    const over = !!now && ends.some((end) => end && end <= now)
    checks.push({ id: "countdown", ok: !open && !over, blocking: true, text: open ? "Geri sayımın bitiş zamanı seçilmedi" : over ? "Geri sayımın bitiş zamanı geçmişte kaldı" : "Geri sayımın bitiş zamanı belli" })
  }
  if (blocks.some((block) => block.kind === "image" && !block.image)) checks.push({ id: "image", ok: false, text: "Görsel seçilmedi, yerinde düz renk görünür" })
  if (offer) checks.push({ id: "terms", ok: has("note"), text: has("note") ? "İndirimin tarihi ve koşulu yazıyor" : "İndirim var ama tarihi ve koşulu yazmıyor" })
  if (has("email")) checks.push({ id: "consent", ok: has("consent"), text: has("consent") ? "E-posta için ileti izni soruluyor" : "E-posta isteniyor ama ileti izni sorulmuyor" })
  return checks
}
