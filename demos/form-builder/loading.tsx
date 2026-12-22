"use client"

import { FormBuilder } from "@/components/ikas/form-builder"

/** The saved form is on its way. */
export default function FormBuilderLoading() {
  return <FormBuilder className="max-w-5xl" value={[]} onValueChange={() => {}} loading />
}
