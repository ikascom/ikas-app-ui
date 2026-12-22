"use client"

import * as React from "react"
import { BackpackIcon, ShirtIcon, WatchIcon } from "lucide-react"
import { toast } from "sonner"

import { ChangeReview, type Change, type ChangeFailure } from "@/components/ikas/change-review"

const changes: Change[] = [
  { id: "tisort-price", kind: "money", title: "Basic oversize tişört", media: <ShirtIcon />, field: "Satış fiyatı", before: 449, after: 494 },
  { id: "tisort-title", kind: "text", title: "Basic oversize tişört", media: <ShirtIcon />, field: "Ürün adı", before: "Basic tişört", after: "Basic oversize tişört" },
  { id: "canta-sale", kind: "money", title: "Günlük sırt çantası", media: <BackpackIcon />, field: "İndirimli fiyat", before: null, after: 1099 },
  { id: "saat-title", kind: "text", title: "Deri kayışlı saat", media: <WatchIcon />, field: "Meta başlık", before: "Saat", after: "Deri kayışlı klasik kol saati" },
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
