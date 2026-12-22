"use client"

import { Card, CardContent } from "@/components/ui/card"
import { PriorityResolver } from "@/components/ikas/priority-resolver"

export default function PriorityResolverEmpty() {
  return (
    <Card className="w-full max-w-xl">
      <CardContent>
        <PriorityResolver rules={[]} onRulesChange={() => {}} carts={[]} policy="first" />
      </CardContent>
    </Card>
  )
}
