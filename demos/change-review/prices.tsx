"use client"

import { toast } from "sonner"

import { ChangeReview, type Change } from "@/components/ikas/change-review"
import { photos } from "@/demos/_photos"

const changes: Change[] = [
  { id: "1", kind: "money", title: "Oversize kapüşonlu", image: photos.hoodieRed, field: "Satış fiyatı", before: 1349, after: 1484 },
  { id: "2", kind: "money", title: "Bel çantası", image: photos.beltBag, field: "Satış fiyatı", before: 749, after: 824 },
  { id: "3", kind: "money", title: "Kabin boy valiz", image: photos.suitcase, field: "Satış fiyatı", before: 4499, after: 494.9, warning: "Fiyat %89 düşüyor. Ondalık ayırıcıyı kontrol edin." },
  { id: "4", kind: "money", title: "Deri kartlık", image: photos.cardHolder, field: "Satış fiyatı", before: 649, after: 714 },
]

/** Stands in for your API: one product at a time. */
async function applyPrices(batch: Change[], onProgress: (done: number) => void) {
  for (let done = 1; done <= batch.length; done++) {
    await new Promise((resolve) => setTimeout(resolve, 450))
    onProgress(done)
  }
}

async function restorePrices(applied: Change[]) {
  await new Promise((resolve) => setTimeout(resolve, 700))
  toast(`${applied.length} ürünün eski fiyatı geri yüklendi`)
}

/** A bulk price update. The suspicious drop starts unticked. */
export default function ChangeReviewPrices() {
  return (
    <div className="w-full max-w-xl rounded-xl bg-card p-5 shadow-card">
      <ChangeReview changes={changes} onApply={applyPrices} onUndo={restorePrices} />
    </div>
  )
}
