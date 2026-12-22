"use client"

import * as React from "react"
import { ArchiveIcon, Trash2Icon } from "lucide-react"
import { toast } from "sonner"

import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardFooter, CardTitle } from "@/components/ui/card"
import { ConfirmMorph } from "@/components/ikas/confirm-morph"
import { HoldButton } from "@/components/ikas/hold-button"

const wait = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms))

function Rule({ when, how, title, description, children }: { when: string; how: string; title: string; description: string; children: React.ReactNode }) {
  return (
    <section className="flex flex-col gap-3">
      <div className="flex flex-col gap-0.5">
        <h2 className="text-[15px] font-semibold">{when}</h2>
        <p className="text-[13px] text-muted-foreground">{how}</p>
      </div>
      <Card size="sm" className="flex-1">
        <CardContent className="flex min-h-20 flex-1 flex-col gap-1.5">
          <CardTitle>{title}</CardTitle>
          <CardDescription>{description}</CardDescription>
        </CardContent>
        <CardFooter className="justify-end">{children}</CardFooter>
      </Card>
    </section>
  )
}

/** The harder it is to undo, the more the button asks for. */
export default function ConfirmMorphRules() {
  const [archived, setArchived] = React.useState(false)

  return (
    <div className="@container w-full">
      <div className="grid gap-6 @3xl:grid-cols-3">
        <Rule
          when="Geri alınabiliyorsa"
          how="Sormayın. Hemen yapın, geri alma sunun."
          title="Hafta sonu fırsatı"
          description={archived ? "Arşivde. Mağazada görünmüyor, sonuçları duruyor." : "Yayında. Arşivlerseniz mağazadan kalkar, sonuçları kalır."}
        >
          <Button
            variant="outline"
            onClick={() => {
              setArchived(!archived)
              if (!archived) toast("Kampanya arşivlendi", { action: { label: "Geri al", onClick: () => setArchived(false) } })
            }}
          >
            <ArchiveIcon data-icon="inline-start" />
            {archived ? "Arşivden çıkar" : "Arşivle"}
          </Button>
        </Rule>

        <Rule
          when="Geri dönmesi zorsa"
          how="Buton yerinde soruya dönüşür. İkinci bir pencere açılmaz."
          title="Hafta sonu fırsatı"
          description="3 gündür yayında, 214 kupon dağıttı. Silerseniz sonuçları da gider."
        >
          <ConfirmMorph
            label="Kampanyayı sil"
            icon={<Trash2Icon data-icon="inline-start" />}
            question="214 kupon da silinsin mi?"
            confirmLabel="Evet, sil"
            pendingLabel="Siliniyor"
            doneLabel="Silindi"
            onConfirm={() => wait(1200)}
          />
        </Rule>

        <Rule
          when="Geri dönüşü yoksa"
          how="Basılı tutturun. Bırakınca vazgeçilir."
          title="Tüm kampanya verisi"
          description="8 kampanya, 1.284 e-posta ve bütün raporlar silinir. Bunun geri dönüşü yok."
        >
          <HoldButton
            label="Hepsini kalıcı sil"
            icon={<Trash2Icon />}
            pendingLabel="Siliniyor"
            doneLabel="Silindi"
            consequence="8 kampanya, 1.284 e-posta ve bütün raporlar kalıcı olarak silinir."
            repeatable
            onConfirm={() => wait(1200)}
          />
        </Rule>
      </div>
    </div>
  )
}
