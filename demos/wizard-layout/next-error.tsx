"use client"

import * as React from "react"
import { toast } from "sonner"

import { Field, FieldDescription, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { WizardLayout } from "@/components/ikas/wizard-layout"

/** The first try fails: the step stays, the text stays, and the same button tries again. */
export default function WizardLayoutNextError() {
  const id = React.useId()
  const [step, setStep] = React.useState(0)
  const [name, setName] = React.useState("Örnek Mağaza")
  const failed = React.useRef(false)

  async function saveSender() {
    await new Promise((resolve) => setTimeout(resolve, 800))
    if (!failed.current) {
      failed.current = true
      throw new Error("Gönderen adı kaydedilemedi. Yazdığınız ad duruyor, tekrar deneyin.")
    }
    setStep(1)
  }

  return (
    <WizardLayout
      className="max-w-xl"
      steps={[
        { id: "sender", label: "Gönderen", note: step > 0 ? name : "Adınızı yazın" },
        { id: "test", label: "Deneme", note: "Kendinize gönderin" },
      ]}
      current={step}
      title={step === 0 ? "E-postalar kimden gitsin?" : "Deneme e-postası gönderin"}
      description={step === 0 ? "Müşterileriniz gelen kutusunda bu adı görür." : "Müşterilerinize gitmeden önce nasıl göründüğüne bakın."}
      onStepSelect={setStep}
      onBack={step > 0 ? () => setStep(0) : undefined}
      onNext={step === 0 ? saveSender : () => toast.success("Deneme e-postası gönderildi")}
      nextLabel={step === 0 ? "Kaydet ve devam et" : "Deneme gönder"}
      nextDisabled={step === 0 && name.trim() === ""}
    >
      {step === 0 ? (
        <Field>
          <FieldLabel htmlFor={id}>Gönderen adı</FieldLabel>
          <Input id={id} value={name} onChange={(event) => setName(event.target.value)} />
          <FieldDescription>Kısa tutun, telefonlarda ilk 25 karakter görünür.</FieldDescription>
        </Field>
      ) : (
        <p className="text-sm">Deneme e-postası ben@magaza.example adresine gider.</p>
      )}
    </WizardLayout>
  )
}
