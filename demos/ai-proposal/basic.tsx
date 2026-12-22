"use client"

import * as React from "react"
import { toast } from "sonner"

import { AiProposal, type AiProposalPart, type AiProposalReason, type AiProposalRequest } from "@/components/ikas/ai-proposal"
import { photos } from "@/demos/_photos"

const suggestion: AiProposalPart[] = [
  { text: "Kalın pamuklu kapüşonlu, soğuk günlerde sıcak tutar.", because: "asked" },
  { text: "Kalıbı bol, omuzları düşüktür. İki beden arasında kaldıysanız küçüğünü seçin.", because: "returned" },
  { text: "Boyu kalçayı örter.", unsure: "Ürün bilgilerinizde kapüşonlunun boyu yazmıyor." },
  { text: "30 derecede yıkanır." },
]

const reasons: AiProposalReason[] = [
  { id: "asked", title: "14 müşteri kumaşını sordu", source: "Ürün soruları, son 30 gün", openLabel: "Soruları gör", onOpen: () => toast("Sorular açılıyor") },
  { id: "returned", title: "9 iadenin nedeni “bol geldi”", source: "İadeler, son 90 gün", openLabel: "İadeleri gör", onOpen: () => toast("İadeler açılıyor") },
]

/** Stands in for the model behind your server. */
const answers: Record<string, AiProposalPart[]> = {
  "Daha kısa": [
    { text: "Sıcak tutan kalın pamuklu kapüşonlu.", because: "asked" },
    { text: "Kalıbı bol, bir beden küçüğünü seçebilirsiniz.", because: "returned" },
  ],
  "Daha samimi": [
    { text: "Soğuk günlerin kapüşonlusu: kalın, yumuşak, pamuklu.", because: "asked" },
    { text: "Bol kalıplı sevmiyorsanız bir beden küçüğünü alın.", because: "returned" },
    { text: "30 derecede yıkanır." },
  ],
}

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms))

async function refine({ request, text }: AiProposalRequest) {
  await wait(1200)
  return answers[request] ?? [{ text }, { text: `(Örnek) “${request}” isteğinize göre yazılan cümle.` }]
}

/** A product description with its reasons. One sentence has to be checked before the text can be used. */
export default function AiProposalBasic() {
  const [open, setOpen] = React.useState(true)
  const [description, setDescription] = React.useState("Kapüşonlu sweatshirt. Rahat kesim. Kışlık. 30 derecede yıkanır.")

  if (!open) return <p className="text-sm text-muted-foreground">Öneri kapatıldı.</p>

  return (
    <AiProposal
      className="w-full max-w-xl"
      title="Oversize kapüşonlu"
      field="Ürün açıklaması"
      image={photos.hoodieRed}
      current={description}
      suggestion={suggestion}
      reasons={reasons}
      requests={["Daha kısa", "Daha samimi"]}
      onRefine={refine}
      onApply={async (text) => {
        await wait(600)
        setDescription(text)
        toast.success("Ürün açıklaması güncellendi")
      }}
      onUndo={async (previous) => {
        await wait(600)
        setDescription(previous)
      }}
      onDismiss={() => setOpen(false)}
    />
  )
}
