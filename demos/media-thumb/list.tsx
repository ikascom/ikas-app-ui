import { GiftIcon } from "lucide-react"

import { formatMoney } from "@/lib/store-format"
import { MediaThumb } from "@/components/ikas/media-thumb"
import { photos } from "@/demos/_photos"

const products = [
  { id: "1", title: "Oversize kapüşonlu", price: 1349, image: photos.hoodieRed },
  { id: "2", title: "Deri kartlık", price: 649, image: photos.cardHolder },
  // No image in the store: an icon says what it is.
  { id: "4", title: "Hediye paketi", price: 49.9, icon: <GiftIcon /> },
  // The file is gone from the store; the neutral area takes its place.
  { id: "3", title: "Kabin boy valiz", price: 4499, image: "/silinmis-gorsel.webp" },
]

export default function MediaThumbList() {
  return (
    <ul className="w-full max-w-sm divide-y rounded-xl bg-card shadow-card">
      {products.map((product) => (
        <li key={product.id} className="flex items-center gap-3 px-4 py-2.5 text-sm">
          <MediaThumb src={product.image}>{product.icon}</MediaThumb>
          <span className="min-w-0 flex-1 truncate font-medium">{product.title}</span>
          <span className="tabular-nums">{formatMoney(product.price)}</span>
        </li>
      ))}
    </ul>
  )
}
