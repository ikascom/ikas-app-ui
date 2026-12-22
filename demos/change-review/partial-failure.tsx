"use client"

import * as React from "react"
import { toast } from "sonner"

import { ChangeReview, type Change, type ChangeFailure } from "@/components/ikas/change-review"
import { photos } from "@/demos/_photos"

const changes: Change[] = [
  { id: "tisort-price", kind: "money", title: "Oversize kapüşonlu", image: photos.hoodieRed, field: "Satış fiyatı", before: 1349, after: 1484 },
  { id: "tisort-title", kind: "text", title: "Oversize kapüşonlu", image: photos.hoodieRed, field: "Ürün adı", before: "Kapüşonlu", after: "Oversize kapüşonlu" },
  { id: "canta-sale", kind: "money", title: "Bel çantası", image: photos.beltBag, field: "İndirimli fiyat", before: null, after: 649 },
  { id: "saat-title", kind: "text", title: "Kabin boy valiz", image: photos.suitcase, field: "Meta başlık", before: "Valiz", after: "Sert kapaklı kabin boy valiz" },
]

/** Prices and texts together. One product is locked on the first try; a retry sends only that one. */
export default function ChangeReviewPartialFailure() {
  const tries = React.useRef(0)

  async function apply(batch: Change[], onProgress: (done: number) => void) {
    const failed: ChangeFailure[] = []
    tries.current++
    for (const [index, change] of batch.entries()) {
      await new Promise((resolve) => setTimeout(resolve, 400))
      if (tries.current === 1 && change.id === "canta-sale") failed.push({ id: change.id, message: "Ürün başka bir işlemde güncelleniyor. Birazdan tekrar deneyin." })
      onProgress(index + 1)
    }
    return failed
  }

  return (
    <div className="w-full max-w-xl rounded-xl bg-card p-5 shadow-card">
      <ChangeReview changes={changes} onApply={apply} onUndo={(applied) => toast(`${applied.length} değişiklik geri alındı`)} />
    </div>
  )
}
