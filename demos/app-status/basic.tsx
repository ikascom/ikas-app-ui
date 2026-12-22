"use client"

import * as React from "react"

import { AppStatus, type AppPart } from "@/components/ikas/app-status"

const initialParts: AppPart[] = [
  { id: "block", label: "Mağaza bloğu", status: "danger", title: "Mağazanızda görünmüyor", text: "Blok temanızda kapalı, müşteriler göremiyor.", fix: "Bloğu aç" },
  { id: "sync", label: "Eşitleme", status: "warning", text: "Son eşitleme 9 saat önce, fiyatlar eski olabilir.", fix: "Şimdi eşitle" },
  { id: "connection", label: "Bağlantı", status: "success", text: "SMS hizmeti yanıt veriyor" },
]

const fixedText: Record<string, string> = { block: "Ürün sayfasında açık", sync: "Az önce tamamlandı" }

export default function AppStatusBasic() {
  const [parts, setParts] = React.useState(initialParts)

  return (
    <AppStatus
      className="w-full max-w-xl"
      parts={parts}
      summary="Bugün 1.284 ziyarette gösterildi."
      onFix={async (part) => {
        await new Promise((resolve) => setTimeout(resolve, 1000))
        setParts((list) => list.map((item) => (item.id === part.id ? { ...item, status: "success", text: fixedText[item.id] ?? item.text } : item)))
      }}
    />
  )
}
