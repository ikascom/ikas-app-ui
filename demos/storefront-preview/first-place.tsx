"use client"

import * as React from "react"
import { TruckIcon } from "lucide-react"

import { StorefrontPreview, type StorefrontSlot } from "@/components/ikas/storefront-preview"

export default function StorefrontPreviewFirstPlace() {
  const [slot, setSlot] = React.useState<StorefrontSlot | null>(null)

  return (
    <StorefrontPreview
      className="w-full max-w-2xl"
      slot={slot}
      onSlotChange={setSlot}
      slots={["product.top", "product.after-button", "product.after-description", "cart.top", "cart.before-checkout"]}
      defaultDevice="mobile"
      height={420}
      labels={{ productTitle: "Basic oversize tişört", productPrice: "₺449", slots: { "cart.before-checkout": "Toplamın altı" } }}
    >
      {(place) =>
        // A strip across the page at the top, a quiet line inside it.
        place.endsWith(".top") ? (
          <p className="rounded-md bg-primary px-3 py-2 text-center text-[13px] font-medium text-primary-foreground">₺500 üzeri ücretsiz kargo</p>
        ) : (
          <p className="flex items-center gap-2 text-[13px]">
            <TruckIcon aria-hidden className="size-4 shrink-0 text-icon" />
            ₺500 üzeri ücretsiz kargo
          </p>
        )
      }
    </StorefrontPreview>
  )
}
