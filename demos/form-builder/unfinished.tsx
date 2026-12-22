"use client"

import * as React from "react"
import { toast } from "sonner"

import { questionProblem, type FormQuestion } from "@/lib/form-answers"
import { Button } from "@/components/ui/button"
import { Banner } from "@/components/ikas/banner"
import { FormBuilder } from "@/components/ikas/form-builder"

const draft: FormQuestion[] = [
  { id: "renk", kind: "choice", label: "İp rengi", required: true, options: [{ id: "kirmizi", label: "Kırmızı" }, { id: "bos", label: "" }] },
  { id: "isim", kind: "short", label: "", help: "Nakış bu yazıyla yapılır." },
  { id: "tarih", kind: "date", label: "Hangi güne yetişsin?" },
]

/** Two questions are not finished, so saving waits. The first save fails; the questions stay and a retry works. */
export default function FormBuilderUnfinished() {
  const [questions, setQuestions] = React.useState(draft)
  const [saving, setSaving] = React.useState(false)
  const [error, setError] = React.useState(false)
  const tries = React.useRef(0)
  const unfinished = questions.filter((question) => questionProblem(question)).length

  async function save() {
    setSaving(true)
    setError(false)
    await new Promise((resolve) => setTimeout(resolve, 700))
    setSaving(false)
    if (++tries.current === 1) setError(true)
    else toast.success("Form kaydedildi")
  }

  return (
    <div className="flex w-full max-w-5xl flex-col gap-4">
      {error && (
        <Banner status="danger" title="Form kaydedilemedi">
          Sorularınız ekranda duruyor. Bağlantınızı kontrol edip tekrar deneyin.
        </Banner>
      )}
      <FormBuilder value={questions} onValueChange={setQuestions} />
      <div className="flex flex-wrap items-center justify-end gap-3">
        {unfinished > 0 && <span className="text-[13px] text-muted-foreground">Önce {unfinished} yarım soruyu tamamlayın.</span>}
        <Button type="button" disabled={unfinished > 0 || questions.length === 0} loading={saving} onClick={save}>
          Formu kaydet
        </Button>
      </div>
    </div>
  )
}
