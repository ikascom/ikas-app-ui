"use client"

import { toast } from "sonner"

import { ChangeReview, type Change } from "@/components/ikas/change-review"
import { photos } from "@/demos/_photos"

const changes: Change[] = [
  { id: "1", kind: "text", title: "Örgü bere", image: photos.beanie, field: "Meta açıklama", before: "Örgü bere modelleri burada.", after: "Kışlık örgü bere modelleri: yumuşak iplik, tek beden, üç renk." },
  { id: "2", kind: "text", title: "Yuvarlak güneş gözlüğü", image: photos.glasses, field: "Görsel açıklaması", before: "gozluk1 beyaz zemin", after: "Siyah çerçeveli yuvarlak güneş gözlüğü, beyaz zemin" },
  { id: "3", kind: "text", title: "Deri kartlık", image: photos.cardHolder, field: "Meta açıklama", before: "Dana derisinden kartlık.", after: "Dana derisinden kartlık. Altı kart alır, sırt ağrısına iyi gelir.", warning: "Sağlık iddiası olabilir: \"sırt ağrısına iyi gelir\"" },
]

async function applyTexts(batch: Change[], onProgress: (done: number) => void) {
  for (let done = 1; done <= batch.length; done++) {
    await new Promise((resolve) => setTimeout(resolve, 450))
    onProgress(done)
  }
}

/** Suggested texts, word by word. The pencil opens the new text for editing. */
export default function ChangeReviewTexts() {
  return (
    <div className="w-full max-w-xl rounded-xl bg-card p-5 shadow-card">
      <ChangeReview changes={changes} onApply={applyTexts} onUndo={() => toast("Eski metinler geri yüklendi")} />
    </div>
  )
}
