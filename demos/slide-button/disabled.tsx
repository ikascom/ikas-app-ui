"use client"

import * as React from "react"

import { Checkbox } from "@/components/ui/checkbox"
import { SlideButton } from "@/components/ikas/slide-button"

export default function SlideButtonDisabled() {
  const [backedUp, setBackedUp] = React.useState(false)

  return (
    <div className="flex w-full max-w-sm flex-col gap-4">
      <label className="flex items-start gap-3 text-sm">
        <Checkbox className="mt-0.5" checked={backedUp} onCheckedChange={(checked) => setBackedUp(checked === true)} />
        Müşteri listesini indirdim, silindikten sonra geri gelmeyeceğini biliyorum.
      </label>
      <SlideButton
        disabled={!backedUp}
        label="Listeyi kalıcı sil"
        slideLabel="Silmek için kaydırın"
        pendingLabel="Siliniyor"
        doneLabel="Silindi"
        consequence="2.140 müşteri kaydı kalıcı olarak silinir."
        onConfirm={() => new Promise((resolve) => setTimeout(resolve, 1200))}
      />
    </div>
  )
}
