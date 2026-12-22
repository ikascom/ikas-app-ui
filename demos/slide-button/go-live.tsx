"use client"

import * as React from "react"

import { SlideButton } from "@/components/ikas/slide-button"

export default function SlideButtonGoLive() {
  const attempts = React.useRef(0)

  // Stands in for your server: the first try fails, the second one works.
  async function send() {
    await new Promise((resolve) => setTimeout(resolve, 1000))
    attempts.current += 1
    if (attempts.current % 2 === 1) throw new Error("Bağlantı koptu, hiçbir e-posta gitmedi. Yeniden kaydırın.")
  }

  return (
    <SlideButton
      color="neutral"
      label="2.140 kişiye gönder"
      slideLabel="2.140 kişiye göndermek için kaydırın"
      pendingLabel="Gönderiliyor"
      doneLabel="Gönderildi"
      consequence="E-posta 2.140 müşteriye hemen gider, gönderdikten sonra geri çekilemez."
      repeatable
      onConfirm={send}
    />
  )
}
