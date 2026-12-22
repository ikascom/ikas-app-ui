"use client"

import { CoffeeIcon, GlassesIcon, ShirtIcon } from "lucide-react"
import { toast } from "sonner"

import { ChangeReview, type Change } from "@/components/ikas/change-review"

const changes: Change[] = [
  { id: "1", kind: "text", title: "Keten gömlek", media: <ShirtIcon />, field: "Meta açıklama", before: "Keten gömlek modelleri burada.", after: "Yazlık keten gömlek modelleri: nefes alan kumaş, rahat kalıp, üç renk." },
  { id: "2", kind: "text", title: "Yuvarlak güneş gözlüğü", media: <GlassesIcon />, field: "Görsel açıklaması", before: "gozluk1 beyaz zemin", after: "İnce metal çerçeveli yuvarlak güneş gözlüğü, beyaz zemin" },
  { id: "3", kind: "text", title: "Seramik kupa", media: <CoffeeIcon />, field: "Meta açıklama", before: "El yapımı seramik kupa.", after: "El yapımı seramik kupa. Çayı sıcak tutar, uykuya iyi gelir.", warning: "Sağlık iddiası olabilir: \"uykuya iyi gelir\"" },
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
