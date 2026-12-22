import type { Campaign, CampaignProduct } from "@/lib/campaign-content"
import { photos } from "@/demos/_photos"

/** The demos stand still at this moment, so the countdown always reads the same. */
export const now = new Date("2027-01-08T09:24:00+03:00")

/** Merchant content: these colors are data the store owner picks, not design tokens. */
export const palettes = [
  { name: "Beyaz", theme: { background: "#ffffff", text: "#18181b", accent: "#18181b" } },
  { name: "Buz", theme: { background: "#dce8f3", text: "#13263c", accent: "#13263c" } },
  { name: "Pembe", theme: { background: "#f7bccd", text: "#3d0a1e", accent: "#3d0a1e" } },
  { name: "Kobalt", theme: { background: "#1450b4", text: "#ffffff", accent: "#ffffff" } },
  { name: "Orman", theme: { background: "#1c5239", text: "#f8f6ef", accent: "#f8f6ef" } },
]
const [white, , , cobalt] = palettes

export const fonts = [{ label: "Modern" }, { label: "Klasik", family: 'Georgia, "Times New Roman", serif', weight: 400 }]

export const links = [
  { value: "/", label: "Ana sayfa" },
  { value: "/indirimdekiler", label: "İndirimdekiler" },
  { value: "/yeni-gelenler", label: "Yeni gelenler" },
  { value: "/sepet", label: "Sepet" },
]

/** What an open cart holds. In your app: the products of a real cart. */
export const cart: CampaignProduct[] = [
  { id: "valiz", title: "Kabin boy valiz", note: "Siyah", image: photos.suitcase, price: 4499 },
  { id: "kartlik", title: "Deri kartlık", note: "Taba", image: photos.cardHolder, price: 649 },
]

const rules: Campaign["rules"] = { trigger: "delay", seconds: 5, depth: 50, audience: "all", frequency: "daily", device: "all" }

export const sale: Campaign = {
  id: "sale",
  name: "Sezon sonu",
  theme: cobalt.theme,
  layout: "stack",
  align: "left",
  radius: 14,
  width: 420,
  placement: "center",
  rules,
  blocks: [
    { id: "a", kind: "title", text: "%40'a varan sezon sonu indirimi", size: 48 },
    { id: "b", kind: "text", text: "Kapüşonlu, bere ve çantalar indirimli fiyatlarla satışta.", size: 16 },
    { id: "c", kind: "button", text: "İndirimdekileri görün", size: 15, link: "/indirimdekiler" },
    { id: "d", kind: "note", text: "2–31 Ocak 2027 arasında seçili ürünlerde, stoklarla sınırlıdır.", size: 12 },
  ],
}

export const welcome: Campaign = {
  id: "welcome",
  name: "Hoş geldin kuponu",
  theme: white.theme,
  layout: "side",
  align: "left",
  radius: 12,
  width: 370,
  placement: "center",
  rules: { ...rules, audience: "new", frequency: "once" },
  blocks: [
    { id: "g", kind: "image", text: "Lila örgü berenin yakın çekimi", size: 220, image: photos.knit },
    { id: "a", kind: "title", text: "İlk siparişinizde %10 indirim", size: 34 },
    { id: "b", kind: "text", text: "E-posta adresinizi yazın, kodunuzu hemen bu ekranda görün.", size: 15 },
    { id: "c", kind: "email", text: "E-posta adresiniz", size: 15 },
    { id: "d", kind: "consent", text: "Kampanya ve yeniliklerle ilgili e-posta almak istiyorum.", size: 12 },
    { id: "e", kind: "button", text: "Kodu alın", size: 15 },
    { id: "f", kind: "note", text: "4–31 Ocak 2027 arasında, 750 TL ve üzeri ilk siparişte geçerlidir.", size: 12 },
  ],
}

export const openCart: Campaign = {
  id: "cart",
  name: "Yarım kalan sepet",
  theme: white.theme,
  layout: "stack",
  align: "left",
  radius: 12,
  width: 360,
  placement: "corner",
  rules: { ...rules, trigger: "exit", audience: "returning" },
  blocks: [
    { id: "a", kind: "title", text: "Sepetinizde 2 ürün var", size: 24 },
    { id: "b", kind: "products", text: "Toplam", size: 15 },
    { id: "c", kind: "button", text: "Sepetinize dönün", size: 15, link: "/sepet" },
    { id: "d", kind: "note", text: "Sepetteki ürünler ayrılmaz, fiyat ve stok değişebilir.", size: 12 },
  ],
}

export const weekend: Campaign = {
  id: "weekend",
  name: "Hafta sonu fırsatı",
  theme: white.theme,
  layout: "cover",
  align: "left",
  radius: 14,
  width: 400,
  placement: "center",
  rules,
  blocks: [
    { id: "f", kind: "image", text: "Yeşil tepelerde üç siyah valiz", size: 230, image: photos.travel },
    { id: "a", kind: "title", text: "Hafta sonu valizlerde %15 indirim", size: 30 },
    { id: "b", kind: "countdown", text: "10 Ocak Pazar 23.59'da biter", size: 30, endsAt: "2027-01-10T23:59:00+03:00" },
    { id: "c", kind: "coupon", text: "HAFTA15", size: 17 },
    { id: "d", kind: "button", text: "Valizleri görün", size: 15, link: "/yeni-gelenler" },
    { id: "e", kind: "note", text: "9–10 Ocak 2027. En az 1.000 TL sepette geçerlidir, indirimli ürünlerle birleşmez.", size: 12 },
  ],
}

export const campaigns = [sale, openCart, welcome, weekend]
