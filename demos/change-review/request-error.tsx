"use client"

import * as React from "react"
import { CoffeeIcon, ShirtIcon } from "lucide-react"

import { ChangeReview, type Change } from "@/components/ikas/change-review"

const changes: Change[] = [
  { id: "1", kind: "money", title: "Keten gömlek", media: <ShirtIcon />, field: "Satış fiyatı", before: 899, after: 949 },
  { id: "2", kind: "money", title: "Seramik kupa", media: <CoffeeIcon />, field: "Satış fiyatı", before: 219, after: 229.9 },
]

/** The whole request fails once: the reason shows, the ticks stay, the same button tries again. No undo here. */
export default function ChangeReviewRequestError() {
  const tries = React.useRef(0)

  async function apply() {
    await new Promise((resolve) => setTimeout(resolve, 900))
    if (++tries.current === 1) throw new Error("Mağazaya ulaşılamadı. Birkaç dakika sonra tekrar deneyin.")
  }

  return (
    <div className="w-full max-w-xl rounded-xl bg-card p-5 shadow-card">
      <ChangeReview changes={changes} onApply={apply} />
    </div>
  )
}
