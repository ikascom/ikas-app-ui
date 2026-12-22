"use client"

import * as React from "react"
import { UserXIcon } from "lucide-react"

import { Card, CardContent, CardDescription, CardFooter, CardTitle } from "@/components/ui/card"
import { HoldButton } from "@/components/ikas/hold-button"

export default function HoldButtonError() {
  const attempts = React.useRef(0)

  // Stands in for your server: the first try fails, the second one works.
  async function erase() {
    await new Promise((resolve) => setTimeout(resolve, 900))
    attempts.current += 1
    if (attempts.current % 2 === 1) throw new Error("Bağlantı koptu, hiçbir kayıt silinmedi. Yeniden basılı tutun.")
  }

  return (
    <Card className="w-full max-w-md">
      <CardContent className="flex flex-col gap-1.5">
        <CardTitle>Müşteri kaydını sil</CardTitle>
        <CardDescription>Müşterinin adı, e-postası ve izinleri uygulamadan silinir. Yeniden izin vermesi gerekir.</CardDescription>
      </CardContent>
      <CardFooter className="justify-end">
        <HoldButton
          label="Kaydı kalıcı sil"
          icon={<UserXIcon />}
          pendingLabel="Siliniyor"
          doneLabel="Silindi"
          consequence="Müşterinin adı, e-postası ve izinleri kalıcı olarak silinir."
          repeatable
          onConfirm={erase}
        />
      </CardFooter>
    </Card>
  )
}
