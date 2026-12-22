"use client"

import * as React from "react"
import { toast } from "sonner"

import { EmailEditor } from "@/components/ikas/email-editor"
import { cart, links } from "@/demos/campaign-popup/_campaigns"
import { cartEmail, people, store, variables } from "@/demos/email-editor/_email"

const wait = () => new Promise((resolve) => setTimeout(resolve, 900))

const email = {
  ...cartEmail,
  subject: "{ad}, sepetinizdeki ürünler hâlâ sizi bekliyor, kargosu da bizden",
  blocks: [{ id: "g", kind: "image" as const, text: "Siyah sırt çantası", size: 200 }, ...cartEmail.blocks.map((block) => (block.kind === "button" ? { ...block, link: undefined } : block))],
}

/** A button without an address stops saving. The first test e-mail and the first upload fail, the retry works. */
export default function EmailEditorErrors() {
  const tries = React.useRef({ send: 0, upload: 0 })

  async function sendTest() {
    await wait()
    if (++tries.current.send === 1) throw new Error("Gönderim servisi yanıt vermedi. Birkaç saniye sonra tekrar deneyin.")
    toast.success("Deneme e-postası gönderildi", { description: "magaza@example.com" })
  }

  async function upload(file: File) {
    await wait()
    if (++tries.current.upload === 1) throw new Error(`${file.name} gönderilemedi.`)
    return URL.createObjectURL(file)
  }

  async function save() {
    await wait()
    toast.success("E-posta kaydedildi")
  }

  return <EmailEditor defaultValue={email} {...store} variables={variables} people={people} links={links} products={cart} onSave={save} onSendTest={sendTest} onImageUpload={upload} className="max-w-6xl" />
}
