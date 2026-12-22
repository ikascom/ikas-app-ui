"use client"

import * as React from "react"
import { RocketIcon, SendIcon, Trash2Icon } from "lucide-react"

import { SlideButton, type SlideButtonProps } from "@/components/ikas/slide-button"

const wait = () => new Promise((resolve) => setTimeout(resolve, 1000))

const examples: { name: string; props: Omit<SlideButtonProps, "onConfirm"> }[] = [
  {
    name: "Dolu",
    props: { label: "Kampanyayı bitir", slideLabel: "Bitirmek için kaydırın", pendingLabel: "Bitiriliyor", doneLabel: "Bitti", consequence: "Kampanya mağazadan kalkar." },
  },
  {
    name: "Yumuşak",
    props: { variant: "soft", icon: <Trash2Icon />, label: "Taslakları sil", slideLabel: "Silmek için kaydırın", pendingLabel: "Siliniyor", doneLabel: "Silindi", consequence: "12 taslak silinir." },
  },
  {
    name: "Hap biçimli",
    props: { color: "neutral", shape: "pill", icon: <SendIcon />, label: "E-postayı gönder", slideLabel: "Göndermek için kaydırın", pendingLabel: "Gönderiliyor", doneLabel: "Gönderildi", consequence: "E-posta 2.140 kişiye gider." },
  },
  {
    name: "Yumuşak ve hap biçimli",
    props: { color: "green", variant: "soft", shape: "pill", icon: <RocketIcon />, label: "Kampanyayı yayınla", slideLabel: "Yayınlamak için kaydırın", pendingLabel: "Yayınlanıyor", doneLabel: "Yayında", consequence: "Kampanya mağazada hemen görünür." },
  },
]

export default function SlideButtonVariants() {
  return (
    <div className="grid w-full max-w-3xl gap-x-6 gap-y-5 sm:grid-cols-2">
      {examples.map(({ name, props }) => (
        <div key={name} className="flex min-w-0 flex-col gap-2">
          <p className="text-[13px] text-muted-foreground">{name}</p>
          <SlideButton className="max-w-none" repeatable onConfirm={wait} {...props} />
        </div>
      ))}
    </div>
  )
}
