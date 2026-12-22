"use client"

import * as React from "react"
import { toast } from "sonner"

import { Card } from "@/components/ui/card"
import { RunHistory, type HistoryRun, type RunStep } from "@/components/ikas/run-history"

type OrderRun = HistoryRun & { steps: RunStep[] }

const initial: OrderRun[] = [
  {
    id: "o1",
    title: "Sipariş 1052",
    detail: "₺2.340, kart, 2. sipariş",
    at: "14.02",
    state: "failed",
    stopAt: "coupon",
    reason: "Kupon oluşturulamadı: ücretsiz kargo kuponu bu ay 100 kez verildi, sınır doldu.",
    resumeLabel: "Yeniden dene",
    steps: [
      { id: "trigger", label: "Sipariş oluştu", at: "14.02" },
      { id: "tag", label: "VIP", detail: "Etiket", at: "14.02" },
      { id: "coupon", label: "Ücretsiz kargo", detail: "Kupon", at: "14.03" },
    ],
  },
  {
    id: "o2",
    title: "Sipariş 1051",
    detail: "₺610, kart, ilk sipariş",
    at: "13.40",
    state: "waiting",
    stopAt: "wait",
    reason: "25 Aralık 13.40'ta devam eder.",
    resumeLabel: "Beklemeden devam ettir",
    steps: [
      { id: "trigger", label: "Sipariş oluştu", at: "13.40" },
      { id: "wait", label: "3 gün bekle", at: "13.40" },
    ],
  },
  {
    id: "o3",
    title: "Sipariş 1048",
    detail: "₺2.780, kart, 4. sipariş",
    at: "11.18",
    state: "done",
    steps: [
      { id: "trigger", label: "Sipariş oluştu", at: "11.18" },
      { id: "tag", label: "VIP", detail: "Etiket", at: "11.18" },
      { id: "coupon", label: "Ücretsiz kargo", detail: "Kupon", at: "11.18" },
      { id: "mail", label: "Yorum daveti", detail: "E-posta", at: "11.19" },
    ],
  },
  {
    id: "o4",
    title: "Sipariş 1047",
    detail: "₺389, kapıda ödeme, ilk sipariş",
    at: "19 Ara",
    state: "done",
    steps: [
      { id: "trigger", label: "Sipariş oluştu", at: "19 Ara" },
      { id: "wait", label: "3 gün bekle", at: "19 Ara" },
      { id: "mail", label: "Yorum daveti", detail: "E-posta", at: "22 Ara" },
    ],
  },
]

/** Open the failed run and retry it: the first try fails, the second goes through. */
export default function RunHistoryBasic() {
  const [runs, setRuns] = React.useState(initial)
  const tries = React.useRef(0)

  async function resume(run: OrderRun) {
    await new Promise((resolve) => setTimeout(resolve, 900))
    if (run.state === "failed" && tries.current++ === 0) throw new Error("Kupon hâlâ oluşturulamıyor. Aylık sınırı yükseltip yeniden deneyin.")
    setRuns((list) =>
      list.map((item) => (item.id === run.id ? { ...item, state: "done", steps: [...item.steps, { id: "mail", label: "Yorum daveti", detail: "E-posta", at: "şimdi" }] } : item))
    )
    toast.success(`${run.title} akışı tamamladı`)
  }

  return (
    <Card className="h-[26rem] w-full max-w-md gap-0 overflow-hidden py-0">
      <RunHistory className="flex-1" runs={runs} stepsOf={(run) => run.steps} onResume={resume} />
    </Card>
  )
}
