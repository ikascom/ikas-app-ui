import { products } from "@/demos/_products"
import type { DocumentDesign, DocumentLine, DocumentOrder } from "@/components/ikas/document-designer"
import type { TextVariable } from "@/lib/template-text"

const lines = (count: number): DocumentLine[] =>
  Array.from({ length: count }, (_, index) => {
    const product = products[index % products.length]
    return {
      title: product.title,
      option: product.variants?.[index % product.variants.length].title,
      sku: `${product.id.slice(0, 3).toUpperCase()}-${index + 101}`,
      quantity: (index % 3) + 1,
      price: product.price,
    }
  })

/** A short order and a long one. The long one shows where the pages break. */
export const orders: DocumentOrder[] = [
  {
    id: "1048",
    label: "3 ürünlü sipariş",
    number: "IK-1048",
    date: "22 Aralık 2026",
    name: "Elif Yılmaz",
    address: ["Örnek Mah. Çınar Sok. No: 12 D: 4", "Konak / İzmir"],
    phone: "0500 000 00 00",
    carrier: "Örnek Kargo",
    lines: lines(3),
    extras: [{ label: "Kargo", amount: 49.9 }],
    values: { ad: "Elif", takip: "ORN 4410 2287 11", gun: "24 Aralık Perşembe" },
  },
  {
    id: "1051",
    label: "20 ürünlü sipariş",
    number: "IK-1051",
    date: "22 Aralık 2026",
    name: "Mehmet Kaan Karaosmanoğlu",
    address: ["Örnek Mahallesi, Uzun İsimli Bulvarı, Deneme Plaza", "B Blok Kat: 11 No: 1107", "Çankaya / Ankara"],
    phone: "0500 000 00 00",
    carrier: "Örnek Kargo",
    lines: lines(20),
    extras: [{ label: "Sepette %10 indirim", amount: -3500 }],
    values: { ad: "Mehmet Kaan", takip: undefined, gun: "28 Aralık Pazartesi" },
  },
]

export const store = { name: "Örnek Mağaza", address: "Örnek Mah. 1. Sok. No: 1, İstanbul." }

export const variables: TextVariable[] = [
  { id: "ad", label: "Müşteri adı" },
  { id: "takip", label: "Kargo takip no" },
  { id: "gun", label: "Tahmini teslim" },
]

export const design: DocumentDesign = {
  kind: "packing",
  parts: { store: true, address: true, sku: true, price: true, check: true, note: true },
  note: "Merhaba {ad}, siparişiniz {gun} günü elinizde olur.\nTakip no: {takip}",
  blanks: [
    { id: "hazirlayan", label: "Hazırlayan", on: true },
    { id: "koli", label: "Koli sayısı", on: true },
    { id: "imza", label: "Teslim alan, imza", on: true },
  ],
}
