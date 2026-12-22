"use client"

import * as React from "react"
import { Trash2Icon } from "lucide-react"
import { toast } from "sonner"

import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog"
import { ConfirmMorph } from "@/components/ikas/confirm-morph"

export default function ConfirmMorphInDialog() {
  const [open, setOpen] = React.useState(false)
  const attempts = React.useRef(0)

  // Stands in for your server: the first try fails, the second one works.
  async function deleteCampaign() {
    await new Promise((resolve) => setTimeout(resolve, 900))
    attempts.current += 1
    if (attempts.current % 2 === 1) throw new Error("Bağlantı koptu, silinmedi.")
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="outline">Kampanyayı aç</Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Hafta sonu fırsatı</DialogTitle>
          <DialogDescription>3 gündür yayında, 214 kupon dağıttı. Silerseniz sonuçları da gider.</DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <ConfirmMorph
            label="Kampanyayı sil"
            icon={<Trash2Icon data-icon="inline-start" />}
            question="214 kupon da silinsin mi?"
            confirmLabel="Evet, sil"
            pendingLabel="Siliniyor"
            doneLabel="Silindi"
            onConfirm={deleteCampaign}
            onDone={() => {
              setOpen(false)
              toast.success("Hafta sonu fırsatı silindi")
            }}
          >
            <Button variant="ghost" onClick={() => setOpen(false)}>
              Kapat
            </Button>
          </ConfirmMorph>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
