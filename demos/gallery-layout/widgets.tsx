"use client"

import { ShieldCheckIcon, ShoppingBagIcon, TruckIcon, Undo2Icon } from "lucide-react"
import { toast } from "sonner"

import { GalleryLayout, type GalleryItem } from "@/components/ikas/gallery-layout"
import { PageHeader } from "@/components/ikas/page"
import { WidgetSketch, type SketchPart, type SketchSurface } from "@/components/ikas/widget-sketch"

type Widget = Omit<GalleryItem, "preview"> & { surface: SketchSurface; parts: SketchPart[] }

/** Your app's own list. No pictures to prepare: the sketch and its motion come from `surface` and `parts`. */
const widgets: Widget[] = [
  { id: "countdown", title: "Geri sayım bandı", description: "Kampanyanın bitişine kalan süre", group: "Duyuru", badge: "En çok seçilen", surface: "header", parts: [{ kind: "title" }, { kind: "timer" }] },
  {
    id: "coupon",
    title: "Hoş geldin kuponu",
    description: "E-posta karşılığında indirim kodu",
    group: "Duyuru",
    surface: "popup",
    parts: [{ kind: "offer", label: "%10" }, { kind: "text" }, { kind: "field" }, { kind: "button" }],
  },
  { id: "goal", title: "Ücretsiz kargo çubuğu", description: "Sepet doldukça ilerler", group: "Sepet", surface: "cart", parts: [{ kind: "items" }, { kind: "progress", icon: <TruckIcon /> }] },
  {
    id: "sticky",
    title: "Sabit sepete ekle",
    description: "Sayfa aşağı kayınca altta belirir",
    group: "Sepet",
    surface: "bottom",
    parts: [{ kind: "image" }, { kind: "text" }, { kind: "button", icon: <ShoppingBagIcon /> }],
  },
  {
    id: "bundle",
    title: "Birlikte al",
    description: "Tamamlayıcı ürünleri tek tıkla ekletir",
    group: "Sepet",
    badge: "Yeni",
    surface: "product",
    parts: [{ kind: "pairs" }, { kind: "button", icon: <ShoppingBagIcon /> }],
  },
  {
    id: "quantity",
    title: "Adet indirimi",
    description: "Çok alana kademeli fiyat",
    group: "Sepet",
    surface: "product",
    parts: [{ kind: "options", options: [{ label: "1 adet" }, { label: "2 adet", note: "−%10" }, { label: "3 adet", note: "−%20" }] }],
  },
  { id: "recent", title: "Son satış bildirimi", description: "Gerçek siparişleri köşede gösterir", group: "Güven", surface: "corner", parts: [{ kind: "image" }, { kind: "text" }] },
  {
    id: "promise",
    title: "Teslimat ve iade sözü",
    description: "Kargo, iade ve garanti bilgisi",
    group: "Güven",
    surface: "product",
    parts: [{ kind: "checks", icons: [<TruckIcon key="cargo" />, <Undo2Icon key="return" />, <ShieldCheckIcon key="warranty" />] }],
  },
]

const items: GalleryItem[] = widgets.map(({ surface, parts, ...widget }) => ({
  ...widget,
  preview: (active) => <WidgetSketch surface={surface} parts={parts} active={active} />,
}))

export default function GalleryLayoutWidgets() {
  return (
    <div className="flex w-full max-w-6xl flex-col gap-6">
      <PageHeader title="Yeni widget" description="Hazır bir tasarımla başlayın. Her şeyini sonra değiştirebilirsiniz." />
      <GalleryLayout
        items={items}
        blank={{ title: "Boş başla", description: "Metni, rengi ve yeri kendiniz seçin" }}
        onPick={(item) => {
          toast.success(item ? `${item.title} editörde açılıyor` : "Boş widget editörde açılıyor")
        }}
      />
    </div>
  )
}
