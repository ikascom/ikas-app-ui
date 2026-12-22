import type { Email } from "@/lib/email-content"
import type { TextVariable } from "@/lib/template-text"
import type { EmailPerson } from "@/components/ikas/email-editor"
import { photos } from "@/demos/_photos"

export const variables: TextVariable[] = [
  { id: "ad", label: "Müşteri adı", fallback: "değerli müşterimiz" },
  { id: "sehir", label: "Şehir", fallback: "şehriniz" },
]

export const people: EmailPerson[] = [
  { id: "elif", label: "Elif olarak gör", values: { ad: "Elif", sehir: "İzmir" } },
  { id: "murat", label: "Murat olarak gör", values: { ad: "Murat", sehir: "Bursa" } },
  { id: "adsiz", label: "Adı olmayan müşteri", values: {} },
]

/** Printed under every e-mail. In your app: the store's own registered name and address. */
export const store = { sender: "örnek mağaza", address: "Örnek Mağaza Ltd., Örnek Mah. 1. Sok. No: 2, İzmir." }

/** Merchant content: these colors are data the store owner picks, not design tokens. */
export const cartEmail: Email = {
  name: "Yarım kalan sepet",
  subject: "{ad}, sepetinizde 2 ürün kaldı",
  preheader: "Kaldığınız yerden devam edin, kargonuz ücretsiz",
  theme: { background: "#ffffff", text: "#18181b", accent: "#18181b" },
  radius: 8,
  blocks: [
    { id: "g", kind: "image", text: "Yeşil tepelerde üç siyah valiz", size: 230, image: photos.travel },
    { id: "a", kind: "title", text: "Valiziniz hâlâ sepetinizde", size: 30 },
    { id: "b", kind: "text", text: "Merhaba {ad}, seçtiğiniz ürünleri sepetinizde bıraktınız. Yola çıkmadan tamamlamak isterseniz kargo bizden.", size: 16 },
    { id: "c", kind: "products", text: "Toplam", size: 15 },
    { id: "d", kind: "button", text: "Sepetinize dönün", size: 15, link: "/sepet" },
  ],
}
