"use client"

import * as React from "react"

import { Badge } from "@/components/ui/badge"
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from "@/components/ui/card"
import { Label } from "@/components/ui/label"
import { Switch } from "@/components/ui/switch"
import { ConfirmMorph } from "@/components/ikas/confirm-morph"

export default function ConfirmMorphPublish() {
  const [soldOut, setSoldOut] = React.useState(true)
  const [live, setLive] = React.useState(false)

  return (
    <Card className="w-full max-w-md">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          Yeni sezon vitrini
          <Badge status={live ? "success" : "neutral"} dot>
            {live ? "Yayında" : "Taslak"}
          </Badge>
        </CardTitle>
      </CardHeader>
      <CardContent className="flex items-center justify-between gap-4">
        <Label htmlFor="sold-out" className="font-normal">
          Tükenen 2 ürünü de göster
        </Label>
        <Switch id="sold-out" checked={soldOut} onCheckedChange={setSoldOut} />
      </CardContent>
      <CardFooter>
        {/* Asks only when there is something to ask about. */}
        <ConfirmMorph
          color="neutral"
          label={live ? "Yeniden yayınla" : "Yayınla"}
          direct={!soldOut}
          question="Müşteriler tükenen 2 ürünü de görecek. Yine de yayınlansın mı?"
          confirmLabel="Evet, yayınla"
          pendingLabel="Yayınlanıyor"
          doneLabel="Yayınlandı"
          onConfirm={async () => {
            await new Promise((resolve) => setTimeout(resolve, 1000))
            setLive(true)
          }}
        />
      </CardFooter>
    </Card>
  )
}
