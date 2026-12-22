"use client"

import * as React from "react"

import { AppStatus, type AppPart } from "@/components/ikas/app-status"

const parts: AppPart[] = [
  { id: "block", label: "Mağaza bloğu", status: "success", text: "Ürün sayfasında açık" },
  { id: "sync", label: "Eşitleme", status: "success", text: "4 dakika önce tamamlandı" },
]

export default function AppStatusCheckError() {
  const [state, setState] = React.useState<"failed" | "loading" | "ready">("failed")

  return (
    <AppStatus
      className="w-full max-w-xl"
      parts={state === "ready" ? parts : []}
      summary="Bugün 1.284 ziyarette gösterildi."
      loading={state === "loading"}
      error={state === "failed" ? "Mağazanıza ulaşılamadı. Uygulama çalışıyor olabilir, şu an göremiyoruz." : undefined}
      onRetry={async () => {
        setState("loading")
        await new Promise((resolve) => setTimeout(resolve, 1200))
        setState("ready")
      }}
    />
  )
}
