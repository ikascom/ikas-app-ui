"use client"

import * as React from "react"

import { AppStatus, type AppPart } from "@/components/ikas/app-status"

export default function AppStatusFixError() {
  const [fixed, setFixed] = React.useState(false)
  const attempts = React.useRef(0)
  const parts: AppPart[] = [
    { id: "block", label: "Mağaza bloğu", status: "success", text: "Ürün sayfasında açık" },
    fixed
      ? { id: "sync", label: "Eşitleme", status: "success", text: "Az önce tamamlandı" }
      : { id: "sync", label: "Eşitleme", status: "warning", text: "Son eşitleme 9 saat önce, fiyatlar eski olabilir.", fix: "Şimdi eşitle" },
  ]

  return (
    <AppStatus
      className="w-full max-w-xl"
      parts={parts}
      summary="Bugün 1.284 ziyarette gösterildi."
      // Fails once, works the second time.
      onFix={async () => {
        await new Promise((resolve) => setTimeout(resolve, 900))
        attempts.current += 1
        if (attempts.current === 1) throw new Error("Eşitleme başlatılamadı. Biraz sonra tekrar deneyin.")
        setFixed(true)
      }}
    />
  )
}
