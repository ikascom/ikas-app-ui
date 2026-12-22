"use client"

import * as React from "react"
import { toast } from "sonner"

import { blankEmail, type Email } from "@/lib/email-content"
import { EmailEditor } from "@/components/ikas/email-editor"
import { links } from "@/demos/campaign-popup/_campaigns"
import { people, store, variables } from "@/demos/email-editor/_email"

/** Starting from nothing. The app keeps the e-mail here. */
export default function EmailEditorEmpty() {
  const [email, setEmail] = React.useState<Email>(blankEmail)

  async function save() {
    await new Promise((resolve) => setTimeout(resolve, 900))
    toast.success("E-posta kaydedildi")
  }

  return (
    <EmailEditor
      value={email}
      onValueChange={setEmail}
      {...store}
      variables={variables}
      people={people}
      links={links}
      kinds={["title", "text", "image", "button", "coupon"]}
      newBlocks={{ text: { text: "Merhaba {ad}, " } }}
      onSave={save}
      height={640}
      className="max-w-6xl"
    />
  )
}
