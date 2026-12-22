"use client"

import * as React from "react"

import { type DisplayRulesValue } from "@/lib/visitor-rules"
import { Card, CardContent } from "@/components/ui/card"
import { DisplayRules } from "@/components/ikas/display-rules"

export default function DisplayRulesBasic() {
  const [rules, setRules] = React.useState<DisplayRulesValue>({ trigger: "delay", seconds: 8, depth: 50, audience: "new", frequency: "daily", device: "all" })

  return (
    <Card className="w-full max-w-md">
      <CardContent>
        <DisplayRules value={rules} onValueChange={setRules} />
      </CardContent>
    </Card>
  )
}
