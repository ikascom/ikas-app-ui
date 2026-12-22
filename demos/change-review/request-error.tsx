"use client"

import * as React from "react"

import { ChangeReview, type Change } from "@/components/ikas/change-review"
import { photos } from "@/demos/_photos"

const changes: Change[] = [
  { id: "1", kind: "money", title: "Örgü bere", image: photos.beanie, field: "Satış fiyatı", before: 449, after: 494 },
  { id: "2", kind: "money", title: "Deri kartlık", image: photos.cardHolder, field: "Satış fiyatı", before: 649, after: 681.9 },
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
