"use client"

import * as React from "react"
import { ClockIcon } from "lucide-react"

import { StorefrontPreview, type StorefrontSlot } from "@/components/ikas/storefront-preview"

export default function StorefrontPreviewDeliveryNote() {
  const [slot, setSlot] = React.useState<StorefrontSlot>("product.after-price")

  return (
    <StorefrontPreview className="w-full max-w-2xl" slot={slot} onSlotChange={setSlot} height={380}>
      <div className="flex items-center gap-2 rounded-md bg-success-subtle px-3 py-2 text-[13px] text-success-subtle-foreground">
        <ClockIcon aria-hidden className="size-4 shrink-0" />
        <span>
          <strong className="font-semibold tabular-nums">2 sa 14 dk</strong> içinde sipariş verin, bugün kargoda
        </span>
      </div>
    </StorefrontPreview>
  )
}
