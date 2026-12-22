"use client"

import * as React from "react"

import type { FormQuestion } from "@/lib/form-answers"
import { FormBuilder } from "@/components/ikas/form-builder"

/** A form nobody has started. This app cannot store uploads, so `kinds` leaves the file question out. */
export default function FormBuilderEmpty() {
  const [questions, setQuestions] = React.useState<FormQuestion[]>([])

  return <FormBuilder className="max-w-5xl" value={questions} onValueChange={setQuestions} kinds={["short", "long", "choice", "check", "date"]} />
}
