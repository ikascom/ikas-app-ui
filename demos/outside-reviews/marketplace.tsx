"use client"

import * as React from "react"
import { toast } from "sonner"

import type { ReviewDisplay } from "@/lib/review-display"
import { OutsideReviews, type ReviewFeed } from "@/components/ikas/outside-reviews"
import { photos } from "@/demos/_photos"

import { marketplace, reviews } from "./_reviews"

export default function OutsideReviewsMarketplace() {
  const [display, setDisplay] = React.useState<ReviewDisplay>({ layout: "grid", order: "new", minStars: 1, maskNames: true, includeOwn: true })
  const [feed, setFeed] = React.useState<ReviewFeed>({ count: 198, lastFetch: "bugün 14.02", fresh: 3 })

  return (
    <OutsideReviews
      className="w-full max-w-6xl"
      source={marketplace}
      feed={feed}
      reviews={reviews}
      counts={[4, 6, 13, 38, 151]}
      value={display}
      onValueChange={setDisplay}
      product={{ title: "Kabin boy valiz", image: photos.suitcase }}
      onFetch={async () => {
        await new Promise((resolve) => setTimeout(resolve, 1100))
        setFeed({ count: 198, lastFetch: "az önce", fresh: 0 })
      }}
      onReconnect={() => void toast("Bağlantı ayarları açılıyor")}
    />
  )
}
