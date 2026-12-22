"use client"

import { toast } from "sonner"

import { EmailEditor } from "@/components/ikas/email-editor"
import { cart, links } from "@/demos/campaign-popup/_campaigns"
import { cartEmail, people, store, variables } from "@/demos/email-editor/_email"

const wait = () => new Promise((resolve) => setTimeout(resolve, 900))

export default function EmailEditorBasic() {
  async function save() {
    await wait()
    toast.success("E-posta kaydedildi")
  }

  // In your app: the server fills the variables, turns the blocks into e-mail HTML and sends it.
  async function sendTest() {
    await wait()
    toast.success("Deneme e-postası gönderildi", { description: "magaza@example.com" })
  }

  return <EmailEditor defaultValue={cartEmail} {...store} variables={variables} people={people} links={links} products={cart} onSave={save} onSendTest={sendTest} className="max-w-6xl" />
}
