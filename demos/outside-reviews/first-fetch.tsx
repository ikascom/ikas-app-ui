"use client"

import * as React from "react"
import { toast } from "sonner"

import { countStars, type ReviewDisplay } from "@/lib/review-display"
import { OutsideReviews } from "@/components/ikas/outside-reviews"
import { photos } from "@/demos/_photos"

import { marketplace, reviews } from "./_reviews"

export default function OutsideReviewsFirstFetch() {
  const [display, setDisplay] = React.useState<ReviewDisplay>({ layout: "strip", order: "new", minStars: 1, maskNames: false, includeOwn: false })
  const [fetched, setFetched] = React.useState(false)
  const tries = React.useRef(0)
  const shown = fetched ? reviews.filter((review) => review.source) : []

  return (
    <OutsideReviews
      className="w-full max-w-6xl"
      source={marketplace}
      feed={fetched ? { count: shown.length, lastFetch: "az önce", fresh: shown.length } : { count: 0 }}
      reviews={shown}
      counts={countStars(shown)}
      value={display}
      onValueChange={setDisplay}
      product={{ title: "Kabin boy valiz", image: photos.suitcase }}
      onFetch={async () => {
        await new Promise((resolve) => setTimeout(resolve, 900))
        // The first try fails, so you can see what the merchant reads.
        if (tries.current++ === 0) throw new Error("Pazaryeri yanıt vermedi, yorumlar çekilemedi.")
        setFetched(true)
      }}
      onReconnect={() => void toast("Bağlantı ayarları açılıyor")}
    />
  )
}
