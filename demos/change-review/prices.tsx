"use client"

import { BackpackIcon, CoffeeIcon, ShirtIcon, WatchIcon } from "lucide-react"
import { toast } from "sonner"

import { ChangeReview, type Change } from "@/components/ikas/change-review"

const changes: Change[] = [
  { id: "1", kind: "money", title: "Basic oversize tişört", media: <ShirtIcon />, field: "Satış fiyatı", before: 449, after: 494 },
  { id: "2", kind: "money", title: "Günlük sırt çantası", media: <BackpackIcon />, field: "Satış fiyatı", before: 1299, after: 1429 },
  { id: "3", kind: "money", title: "Deri kayışlı saat", media: <WatchIcon />, field: "Satış fiyatı", before: 2450, after: 269.5, warning: "Fiyat %89 düşüyor. Ondalık ayırıcıyı kontrol edin." },
  { id: "4", kind: "money", title: "Seramik kupa", media: <CoffeeIcon />, field: "Satış fiyatı", before: 219, after: 241 },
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
