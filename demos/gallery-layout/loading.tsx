"use client"

import * as React from "react"
import { toast } from "sonner"

import { Button } from "@/components/ui/button"
import { GalleryLayout, type GalleryItem } from "@/components/ikas/gallery-layout"
import { WidgetSketch } from "@/components/ikas/widget-sketch"

const designs: GalleryItem[] = [
  { id: "launch", title: "Yeni sezon", description: "Tek ürünü öne çıkarır", group: "Duyuru", preview: (active) => <WidgetSketch surface="popup" parts={[{ kind: "title" }, { kind: "text" }, { kind: "button" }]} active={active} /> },
  { id: "timer", title: "Son saatler", description: "Bitişe kalan süreyi sayar", group: "Duyuru", preview: (active) => <WidgetSketch surface="header" parts={[{ kind: "timer" }, { kind: "button" }]} active={active} /> },
  { id: "news", title: "Bülten çubuğu", description: "Sayfanın altında e-posta alanı", group: "Üyelik", preview: (active) => <WidgetSketch surface="bottom" parts={[{ kind: "field" }, { kind: "button" }]} active={active} /> },
]

export default function GalleryLayoutLoading() {
  const [state, setState] = React.useState<"loading" | "error" | "ready">("loading")

  // Stands in for your server: "Tekrar dene" brings the designs.
  function retry() {
    setState("loading")
    setTimeout(() => setState("ready"), 1200)
  }

  return (
    <div className="flex w-full max-w-3xl flex-col gap-5">
      <GalleryLayout
        items={state === "ready" ? designs : []}
        groups={["Duyuru", "Üyelik", "Mevsimlik"]}
        blank={{ title: "Boş başla", description: "Kendiniz tasarlayın" }}
        loading={state === "loading"}
        error={state === "error"}
        onRetry={retry}
        onPick={(item) => {
          toast(item ? `${item.title} açılıyor` : "Boş tasarım açılıyor")
        }}
      />
      <Button type="button" size="sm" variant="ghost" className="self-start" onClick={() => setState(state === "error" ? "loading" : "error")}>
        {state === "error" ? "Yüklenirken nasıl görünür?" : "Yüklenemezse nasıl görünür?"}
      </Button>
    </div>
  )
}
