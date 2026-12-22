"use client"

import { Card, CardContent } from "@/components/ui/card"
import { ReviewWidget } from "@/components/ikas/outside-reviews"

import { reviews } from "./_reviews"

export default function OutsideReviewsWidget() {
  return (
    <Card className="light w-full max-w-2xl text-card-foreground">
      <CardContent>
        <ReviewWidget reviews={reviews} counts={[4, 6, 13, 38, 151]} display={{ layout: "list", order: "photo", minStars: 3, maskNames: true, includeOwn: true }} />
      </CardContent>
    </Card>
  )
}
