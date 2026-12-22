"use client"

import * as React from "react"

import { Card, CardContent, CardDescription, CardFooter, CardTitle } from "@/components/ui/card"
import { SlideButton } from "@/components/ikas/slide-button"

export default function SlideButtonBasic() {
  const [ended, setEnded] = React.useState(false)

  return (
    <Card className="w-full max-w-md">
      <CardContent className="flex flex-col gap-1.5">
        <CardTitle>Hafta sonu fırsatı</CardTitle>
        <CardDescription>{ended ? "Kampanya bitti. Kullanılmamış kuponlar geçersiz oldu." : "Şu an yayında. Bitirirseniz dağıtılmış 214 kupon da geçersiz olur."}</CardDescription>
      </CardContent>
      <CardFooter>
        <SlideButton
          className="max-w-none"
          label="Kampanyayı bitir"
          slideLabel="Bitirmek için kaydırın"
          pendingLabel="Bitiriliyor"
          doneLabel="Kampanya bitti"
          consequence="Kampanya mağazadan kalkar, dağıtılmış 214 kupon geçersiz olur. Yeniden başlatamazsınız."
          onConfirm={async () => {
            await new Promise((resolve) => setTimeout(resolve, 1200))
            setEnded(true)
          }}
        />
      </CardFooter>
    </Card>
  )
}
