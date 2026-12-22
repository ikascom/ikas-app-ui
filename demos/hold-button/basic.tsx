"use client"

import * as React from "react"
import { Trash2Icon } from "lucide-react"

import { Card, CardContent, CardDescription, CardTitle } from "@/components/ui/card"
import { HoldButton } from "@/components/ikas/hold-button"

export default function HoldButtonBasic() {
  const [deleted, setDeleted] = React.useState(false)

  return (
    <Card className="w-full max-w-lg">
      <CardContent className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex min-w-0 flex-[1_1_14rem] flex-col gap-1">
          <CardTitle>Tüm kampanya verisi</CardTitle>
          <CardDescription>{deleted ? "Kayıtlı veri kalmadı." : "8 kampanya, 1.284 e-posta ve bütün raporlar. Silinince geri getirilemez."}</CardDescription>
        </div>
        <HoldButton
          className="ml-auto"
          label="Hepsini kalıcı sil"
          icon={<Trash2Icon />}
          pendingLabel="Siliniyor"
          doneLabel="Silindi"
          consequence="8 kampanya, 1.284 e-posta ve bütün raporlar kalıcı olarak silinir."
          onConfirm={async () => {
            await new Promise((resolve) => setTimeout(resolve, 1200))
            setDeleted(true)
          }}
        />
      </CardContent>
    </Card>
  )
}
