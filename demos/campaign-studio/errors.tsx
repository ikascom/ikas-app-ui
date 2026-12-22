"use client"

import * as React from "react"
import { toast } from "sonner"

import { type Campaign } from "@/lib/campaign-content"
import { CampaignStudio } from "@/components/ikas/campaign-studio"
import { links, now, palettes } from "@/demos/campaign-popup/_campaigns"
import { photos } from "@/demos/_photos"

const campaign: Campaign = {
  id: "new",
  name: "Yeni sezon",
  theme: palettes[0].theme,
  layout: "side",
  radius: 12,
  width: 360,
  placement: "center",
  rules: { trigger: "scroll", seconds: 5, depth: 40, audience: "all", frequency: "daily", device: "all" },
  blocks: [
    { id: "a", kind: "image", text: "Yeşil tepelerde üç siyah valiz", size: 260, image: photos.travel },
    { id: "b", kind: "title", text: "Yeni sezon valizleri geldi", size: 32 },
    { id: "c", kind: "text", text: "Üç boy, sessiz tekerlek, iki yıl garanti.", size: 15 },
    { id: "d", kind: "button", text: "Valizleri görün", size: 15, link: "/yeni-gelenler" },
  ],
}

/** The first save and the first upload fail, the retry works. What was typed stays. */
export default function CampaignStudioErrors() {
  const tries = React.useRef({ save: 0, upload: 0 })
  const wait = () => new Promise((resolve) => setTimeout(resolve, 900))

  async function save() {
    await wait()
    if (++tries.current.save === 1) throw new Error("Sunucu yanıt vermedi. Değişiklikleriniz burada duruyor, birazdan tekrar deneyin.")
    toast.success("Kampanya kaydedildi")
  }

  // In your app: send the file to your server and return the address it was stored at.
  async function upload(file: File) {
    await wait()
    if (++tries.current.upload === 1) throw new Error(`${file.name} gönderilemedi.`)
    return URL.createObjectURL(file)
  }

  return <CampaignStudio defaultValue={campaign} onSave={save} onImageUpload={upload} palettes={palettes} links={links} now={now} className="max-w-6xl" />
}
