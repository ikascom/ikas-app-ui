"use client"

import * as React from "react"
import { GiftIcon, TruckIcon } from "lucide-react"
import { toast } from "sonner"

import { GalleryLayout, type GalleryItem } from "@/components/ikas/gallery-layout"
import { WidgetSketch } from "@/components/ikas/widget-sketch"

const items: GalleryItem[] = [
  {
    id: "goal",
    title: "Kargo hedefi",
    description: "Ücretsiz kargoya ne kadar kaldığını söyler",
    preview: (active) => <WidgetSketch surface="cart" parts={[{ kind: "items" }, { kind: "progress", icon: <TruckIcon /> }]} active={active} />,
  },
  {
    id: "gift",
    title: "Hediye hedefi",
    description: "Sepet dolunca hediye ürün ekler",
    preview: (active) => <WidgetSketch surface="cart" parts={[{ kind: "progress", icon: <GiftIcon /> }, { kind: "items" }]} active={active} />,
  },
]

export default function GalleryLayoutOpening() {
  const tries = React.useRef(0)

  // Stands in for your server, which copies the design: the first try fails, the second one works.
  async function create(item: GalleryItem | null) {
    await new Promise((resolve) => setTimeout(resolve, 1000))
    tries.current += 1
    if (tries.current % 2 === 1) throw new Error("Tasarım kopyalanamadı, hiçbir şey eklenmedi.")
    toast.success(item ? `${item.title} taslak olarak eklendi` : "Boş taslak eklendi")
  }

  return <GalleryLayout className="w-full max-w-3xl" items={items} onPick={create} />
}
