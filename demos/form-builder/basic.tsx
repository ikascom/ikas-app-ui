"use client"

import * as React from "react"

import { CHECKED, type FormQuestion } from "@/lib/form-answers"
import { FormBuilder } from "@/components/ikas/form-builder"

const saved: FormQuestion[] = [
  { id: "baski", kind: "choice", label: "Kupanıza ne basalım?", required: true, options: [{ id: "yazi", label: "Yazı" }, { id: "fotograf", label: "Fotoğraf" }] },
  { id: "yazi", kind: "short", label: "Yazınız", help: "En çok 20 harf okunaklı çıkar.", required: true, when: { question: "baski", is: "yazi" } },
  { id: "gorsel", kind: "file", label: "Fotoğrafınız", help: "JPG ya da PNG, en az 1000 piksel.", required: true, when: { question: "baski", is: "fotograf" } },
  { id: "paket", kind: "check", label: "Hediye paketi istiyorum" },
  { id: "kart", kind: "long", label: "Karta ne yazalım?", when: { question: "paket", is: CHECKED } },
]

/** What the customer fills in before adding a personalised mug to the cart. The form on the right works. */
export default function FormBuilderBasic() {
  const [questions, setQuestions] = React.useState(saved)

  return <FormBuilder className="max-w-6xl" value={questions} onValueChange={setQuestions} />
}
