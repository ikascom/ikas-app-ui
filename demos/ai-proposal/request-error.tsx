"use client"

import * as React from "react"

import { AiProposal, type AiProposalRequest } from "@/components/ikas/ai-proposal"
import { photos } from "@/demos/_photos"

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms))

/** The first request and the first save fail. The text, the versions and what was typed stay; a retry works. */
export default function AiProposalRequestError() {
  const requests = React.useRef(0)
  const saves = React.useRef(0)

  async function refine({ request }: AiProposalRequest) {
    await wait(900)
    if (++requests.current === 1) throw new Error("Şu an çok istek var. Birkaç dakika sonra tekrar deneyin.")
    return [{ text: "Keçe astarlı laptop kılıfı, 37 × 27 cm." }, { text: `(Örnek) “${request}” isteğinize göre yazılan cümle.` }]
  }

  async function apply() {
    await wait(700)
    if (++saves.current === 1) throw new Error("Mağazaya ulaşılamadı. Eski açıklama yayında kalıyor.")
  }

  return (
    <AiProposal
      className="w-full max-w-xl"
      title="Laptop kılıfı"
      field="Meta açıklama"
      image={photos.laptopSleeve}
      current="Bilgisayar kılıfı."
      suggestion={[{ text: "Keçe astarlı laptop kılıfı." }, { text: "37 × 27 cm, yan cebi şarj aletini alır." }]}
      requests={["Daha kısa", "Hediye olduğunu söyle"]}
      onRefine={refine}
      onApply={apply}
      onUndo={() => wait(500)}
    />
  )
}
