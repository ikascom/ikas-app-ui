"use client"

import * as React from "react"
import { toast } from "sonner"

import { isCompleteRule, type RuleField, type RuleGroup } from "@/lib/rule-logic"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardFooter } from "@/components/ui/card"
import { RuleBuilder } from "@/components/ikas/rule-builder"

const fields: RuleField[] = [
  { id: "total", label: "Sipariş tutarı", type: "number", prefix: "₺", start: 1000 },
  {
    id: "city",
    label: "Şehir",
    type: "choice",
    options: [
      { value: "ist", label: "İstanbul" },
      { value: "ank", label: "Ankara" },
    ],
  },
]

/** An amount without a number, and a city the app no longer offers. Saving waits until both are filled in. */
export default function RuleBuilderProblems() {
  const [rule, setRule] = React.useState<RuleGroup>({
    id: "rule",
    kind: "group",
    join: "all",
    items: [
      { id: "a", kind: "condition", field: "total", operator: "min", value: "" },
      { id: "b", kind: "condition", field: "city", operator: "is", value: "izm" },
    ],
  })

  return (
    <Card className="w-full max-w-2xl">
      <CardContent>
        <RuleBuilder fields={fields} value={rule} onValueChange={setRule} />
      </CardContent>
      <CardFooter className="justify-end">
        <Button type="button" disabled={!isCompleteRule(rule, fields)} onClick={() => toast.success("Kural kaydedildi")}>
          Kuralı kaydet
        </Button>
      </CardFooter>
    </Card>
  )
}
