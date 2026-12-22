"use client"

import * as React from "react"
import { MailIcon, MessageSquareIcon, SquareStackIcon, TagIcon, TicketPercentIcon } from "lucide-react"
import { toast } from "sonner"

import { type FlowOption, type FlowValue } from "@/lib/flow-logic"
import { type RuleField } from "@/lib/rule-logic"
import { Button } from "@/components/ui/button"
import { FlowCanvas, type FlowAction, type FlowRun, type FlowSample } from "@/components/ikas/flow-canvas"

const triggers: FlowOption[] = [
  { value: "cart-left", label: "Sepet yarım kalınca" },
  { value: "first-visit", label: "İlk kez gelince" },
  { value: "order", label: "Sipariş verince" },
  { value: "gone-60", label: "60 gündür gelmeyince" },
]

const actions: FlowAction[] = [
  {
    id: "email",
    label: "E-posta gönder",
    name: "E-posta",
    icon: <MailIcon />,
    options: [
      { value: "cart", label: "Sepetiniz sizi bekliyor" },
      { value: "last", label: "Son bir hatırlatma" },
      { value: "thanks", label: "Teşekkürler" },
    ],
  },
  {
    id: "sms",
    label: "SMS gönder",
    name: "SMS",
    icon: <MessageSquareIcon />,
    options: [
      { value: "short", label: "Kısa sepet hatırlatması" },
      { value: "code", label: "Kupon kodu" },
    ],
  },
  {
    id: "coupon",
    label: "Kupon ver",
    name: "Kupon",
    icon: <TicketPercentIcon />,
    options: [
      { value: "p10", label: "%10 indirim" },
      { value: "shipping", label: "Ücretsiz kargo" },
    ],
  },
  {
    id: "popup",
    label: "Popup göster",
    name: "Popup",
    icon: <SquareStackIcon />,
    options: [
      { value: "welcome", label: "Hoş geldin kuponu" },
      { value: "weekend", label: "Hafta sonu fırsatı" },
    ],
  },
  {
    id: "tag",
    label: "Etiket ekle",
    name: "Etiket",
    icon: <TagIcon />,
    options: [
      { value: "vip", label: "VIP" },
      { value: "left", label: "Sepeti bırakan" },
    ],
  },
]

const fields: RuleField[] = [
  { id: "cart", label: "Sepet tutarı", type: "number", prefix: "₺", start: 1000 },
  { id: "orders", label: "Önceki siparişi", type: "number", unit: "adet", start: 1 },
  {
    id: "source",
    label: "Geldiği yer",
    type: "choice",
    options: [
      { value: "ad", label: "Reklam" },
      { value: "search", label: "Arama" },
      { value: "direct", label: "Doğrudan" },
    ],
  },
]

const flow: FlowValue = {
  trigger: "cart-left",
  steps: [
    { id: "wait-1", type: "wait", amount: 1, unit: "hour" },
    {
      id: "split",
      type: "split",
      branches: [
        {
          id: "big",
          name: "Büyük sepet",
          rule: { id: "big-rule", kind: "group", join: "all", items: [{ id: "c1", kind: "condition", field: "cart", operator: "min", value: "1000" }] },
          steps: [
            { id: "free-shipping", type: "action", action: "coupon", option: "shipping" },
            { id: "cart-mail", type: "action", action: "email", option: "cart" },
          ],
        },
        {
          id: "first",
          name: "İlk alışveriş",
          rule: { id: "first-rule", kind: "group", join: "all", items: [{ id: "c2", kind: "condition", field: "orders", operator: "max", value: "0" }] },
          steps: [{ id: "welcome", type: "action", action: "popup", option: "welcome" }],
        },
        { id: "others", name: "Diğerleri", rule: null, ends: true, steps: [{ id: "short-sms", type: "action", action: "sms", option: "short" }] },
      ],
    },
    { id: "wait-2", type: "wait", amount: 2, unit: "day" },
    { id: "last-mail", type: "action", action: "email", option: "last" },
  ],
}

const samples: FlowSample[] = [
  { id: "elif", label: "Elif Y.", hint: "₺1.450 sepet, 3 siparişi var", record: { cart: 1450, orders: 3, source: "direct" } },
  { id: "mert", label: "Mert K.", hint: "₺389 sepet, ilk alışverişi", record: { cart: 389, orders: 0, source: "ad" } },
  { id: "zeynep", label: "Zeynep D.", hint: "₺240 sepet, 5 siparişi var", record: { cart: 240, orders: 5, source: "search" } },
]

const lastRuns: FlowRun[] = [
  {
    id: "r1",
    title: "Ali T.",
    detail: "₺310 sepet, 2 siparişi var",
    at: "13.32",
    state: "failed",
    record: { cart: 310, orders: 2, source: "ad" },
    stopAt: "short-sms",
    reason: "SMS sağlayıcısı yanıt vermedi. Mesaj gitmedi, ücret alınmadı.",
    resumeLabel: "SMS'i yeniden gönder",
    log: { trigger: "13.32", "wait-1": "13.32", split: "14.32", "short-sms": "14.32" },
  },
  {
    id: "r2",
    title: "Seda K.",
    detail: "₺2.150 sepet, ilk alışverişi",
    at: "12.10",
    state: "waiting",
    record: { cart: 2150, orders: 0, source: "search" },
    stopAt: "wait-2",
    reason: "24 Aralık 13.10'da devam eder.",
    resumeLabel: "Beklemeden devam ettir",
    log: { trigger: "12.10", "wait-1": "12.10", split: "13.10", "free-shipping": "13.10", "cart-mail": "13.11", "wait-2": "13.11" },
  },
  {
    id: "r3",
    title: "Elif Y.",
    detail: "₺1.450 sepet, 3 siparişi var",
    at: "20 Ara",
    state: "done",
    record: { cart: 1450, orders: 3, source: "direct" },
    log: { trigger: "09.12", "wait-1": "09.12", split: "10.12", "free-shipping": "10.12", "cart-mail": "10.12", "wait-2": "10.13", "last-mail": "22 Ara" },
  },
  {
    id: "r4",
    title: "Mert K.",
    detail: "₺389 sepet, ilk alışverişi",
    at: "19 Ara",
    state: "done",
    record: { cart: 389, orders: 0, source: "ad" },
    log: { trigger: "17.05", "wait-1": "17.05", split: "18.05", welcome: "18.05", "wait-2": "18.06", "last-mail": "21 Ara" },
  },
]

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms))

/** Try it with Elif and with Zeynep, then open "Geçmiş": the failed run can be sent again, and the first try fails. */
export default function FlowCanvasBasic() {
  const [value, setValue] = React.useState(flow)
  const [runs, setRuns] = React.useState(lastRuns)
  const tries = React.useRef(0)

  async function resume(run: FlowRun) {
    await wait(900)
    if (run.state === "failed" && tries.current++ === 0) throw new Error("SMS sağlayıcısı hâlâ yanıt vermiyor. Birkaç dakika sonra yeniden deneyin.")
    setRuns((list) => list.map((item) => (item.id === run.id ? { ...item, state: "done", stopAt: undefined } : item)))
    toast.success(`${run.title} akışı tamamladı`)
  }

  return (
    <FlowCanvas
      name="Yarım kalan sepet"
      value={value}
      onValueChange={setValue}
      triggers={triggers}
      actions={actions}
      fields={fields}
      samples={samples}
      history={{ runs, onResume: resume }}
      onPublish={async () => {
        await wait(900)
        toast.success("Akış yayında")
      }}
      renderPreview={(step) =>
        step.action === "email" && (
          <Button asChild variant="outline" size="sm" className="self-start">
            <a href="#e-posta">E-postanın içeriğini düzenle</a>
          </Button>
        )
      }
      height={720}
    />
  )
}
