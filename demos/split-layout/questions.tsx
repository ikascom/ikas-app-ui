"use client"

import * as React from "react"
import { BackpackIcon, CheckIcon, CoffeeIcon, EyeOffIcon, GlassesIcon, InboxIcon, ShirtIcon, SparklesIcon, WatchIcon } from "lucide-react"
import { toast } from "sonner"

import { cn } from "@/lib/utils"
import { formatMoney } from "@/lib/store-format"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Textarea } from "@/components/ui/textarea"
import { EmptyState } from "@/components/ikas/empty-state"
import { MediaThumb } from "@/components/ikas/media-thumb"
import { PageHeader } from "@/components/ikas/page"
import { SegmentedControl } from "@/components/ikas/segmented-control"
import { SplitLayout, SplitList, SplitListItem } from "@/components/ikas/split-layout"

type State = "waiting" | "published" | "hidden"
type Product = { icon: React.ReactNode; title: string; price: number; stock: number; facts: { label: string; /** Null: the store never filled it in. */ value: string | null }[] }
type Question = { id: string; product: string; customer: string; time: string; text: string; draft: string; state: State; /** Labels of the facts the draft was written from. */ from?: string[] }

const products: Record<string, Product> = {
  gomlek: { icon: <ShirtIcon />, title: "Keten gömlek", price: 899, stock: 42, facts: [{ label: "Kumaş", value: "%100 keten" }, { label: "Ağırlık", value: "160 g/m²" }, { label: "Kalıp", value: "Bol" }] },
  canta: { icon: <BackpackIcon />, title: "Günlük sırt çantası", price: 1299, stock: 18, facts: [{ label: "Ölçü", value: "44 × 30 × 14 cm" }, { label: "Ağırlık", value: "780 g" }, { label: "Garanti", value: "2 yıl" }] },
  saat: { icon: <WatchIcon />, title: "Deri kayışlı saat", price: 2450, stock: 27, facts: [{ label: "Kasa", value: "40 mm" }, { label: "Kayış boyu", value: null }, { label: "Su geçirmezlik", value: "3 ATM" }] },
  gozluk: { icon: <GlassesIcon />, title: "Yuvarlak güneş gözlüğü", price: 749, stock: 64, facts: [{ label: "Cam", value: "UV400" }, { label: "Çerçeve", value: "Metal" }] },
  kupa: { icon: <CoffeeIcon />, title: "Seramik kupa", price: 219, stock: 0, facts: [{ label: "Hacim", value: "320 ml" }, { label: "Bakım", value: "Bulaşık makinesinde yıkanabilir" }] },
}

const initial: Question[] = [
  { id: "q1", product: "gomlek", customer: "Elif Y.", time: "12 dk önce", text: "Kumaşı kalın mı? Yazın giymek istiyorum, terletir mi?", draft: "Merhaba, kumaşı 160 g/m² keten, yani ince ve hava alır. Kalıbı bol olduğu için sıcakta rahat olur.", state: "waiting", from: ["Kumaş", "Ağırlık", "Kalıp"] },
  { id: "q2", product: "canta", customer: "Mert K.", time: "48 dk önce", text: "Bunu uçakta kabine alıyorlar mı, ölçüsü tam kaç?", draft: "Merhaba, 44 × 30 × 14 cm. Sınırlar havayoluna göre değişiyor, biletinizdeki ölçüyle karşılaştırmanızı öneririz.", state: "waiting", from: ["Ölçü"] },
  { id: "q3", product: "saat", customer: "Zeynep D.", time: "2 sa önce", text: "Bileğim ince, 14 santim. Kayışı olur mu?", draft: "", state: "waiting" },
  { id: "q4", product: "gozluk", customer: "Can Ö.", time: "Dün", text: "Camları güneşten koruyor mu?", draft: "Evet, camları UV400, güneşin zararlı ışınlarını keser.", state: "published", from: ["Cam"] },
  { id: "q5", product: "kupa", customer: "Ayşe Ç.", time: "Dün", text: "Bulaşık makinesine girer mi?", draft: "Evet, bulaşık makinesinde yıkayabilirsiniz.", state: "published", from: ["Bakım"] },
]

const filters: Record<State, string> = { waiting: "Bekleyen", published: "Yayında", hidden: "Gizli" }

/** Stands in for your API. */
const save = () => new Promise((resolve) => setTimeout(resolve, 600))

/** Product questions, answered one after another. Finishing one opens the next. */
export default function SplitLayoutQuestions() {
  const [questions, setQuestions] = React.useState(initial)
  const [filter, setFilter] = React.useState<State>("waiting")
  const [activeId, setActiveId] = React.useState<string | null>("q1")
  const [detailOpen, setDetailOpen] = React.useState(false)
  const [saving, setSaving] = React.useState<State | null>(null)

  const visible = questions.filter((question) => question.state === filter)
  const active = visible.find((question) => question.id === activeId) ?? visible[0]
  const patch = (id: string, change: Partial<Question>) => setQuestions((list) => list.map((question) => (question.id === id ? { ...question, ...change } : question)))

  async function finish(question: Question, state: State, message: string) {
    setSaving(state)
    await save()
    setSaving(null)
    const at = visible.findIndex((item) => item.id === question.id)
    setActiveId((visible[at + 1] ?? visible[at - 1])?.id ?? null)
    patch(question.id, { state })
    toast.success(message, {
      action: {
        label: "Geri al",
        onClick: () => {
          patch(question.id, { state: question.state })
          setFilter(question.state)
          setActiveId(question.id)
        },
      },
    })
  }

  return (
    <div className="flex w-full max-w-5xl flex-col gap-6">
      <PageHeader
        title="Sorular"
        description="Yayınladığınız cevaplar ürün sayfasında görünür."
        actions={
          <SegmentedControl
            aria-label="Soruları süz"
            value={filter}
            onValueChange={(next) => {
              setFilter(next)
              setDetailOpen(false)
            }}
            options={(Object.keys(filters) as State[]).map((value) => ({ value, label: filters[value], badge: questions.filter((question) => question.state === value).length }))}
          />
        }
      />
      <SplitLayout
        height={560}
        listLabel="Sorular"
        detailLabel="Seçili soru"
        backLabel="Sorulara dön"
        recordId={active?.id}
        detailOpen={detailOpen}
        onBack={() => setDetailOpen(false)}
        list={
          visible.length === 0 ? (
            <EmptyState size="inline" title={filter === "waiting" ? "Bekleyen soru yok" : "Burada soru yok"} />
          ) : (
            <SplitList>
              {visible.map((question) => (
                <SplitListItem
                  key={question.id}
                  selected={question === active}
                  onClick={() => {
                    setActiveId(question.id)
                    setDetailOpen(true)
                  }}
                >
                  <MediaThumb>{products[question.product].icon}</MediaThumb>
                  <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                    <span className="flex items-baseline justify-between gap-2">
                      <span className="truncate text-sm font-medium">{products[question.product].title}</span>
                      <span className="shrink-0 text-xs text-muted-foreground">{question.time.replace(" önce", "")}</span>
                    </span>
                    <span className="line-clamp-2 text-[13px] text-muted-foreground">{question.text}</span>
                  </span>
                </SplitListItem>
              ))}
            </SplitList>
          )
        }
        detail={
          active ? (
            <Answer
              question={active}
              product={products[active.product]}
              saving={saving}
              onDraftChange={(draft) => patch(active.id, { draft })}
              onPublish={() => finish(active, "published", "Cevap ürün sayfasında yayınlandı")}
              onHide={() => finish(active, "hidden", "Soru gizlendi")}
            />
          ) : (
            <div className="flex flex-1 items-center">
              <EmptyState media={<InboxIcon />} title={filter === "waiting" ? "Tüm sorular cevaplandı" : "Açık soru yok"} description="Yeni soru geldiğinde burada açılır." />
            </div>
          )
        }
      />
    </div>
  )
}

type AnswerProps = {
  question: Question
  product: Product
  saving: State | null
  onDraftChange: (draft: string) => void
  onPublish: () => void
  onHide: () => void
}

function Answer({ question, product, saving, onDraftChange, onPublish, onHide }: AnswerProps) {
  const id = React.useId()
  const empty = question.draft.trim() === ""
  return (
    <div className="flex flex-1 flex-col gap-5 p-4 @2xl:p-6">
      <div className="flex flex-wrap items-center gap-4">
        <MediaThumb size="lg">{product.icon}</MediaThumb>
        <div className="flex min-w-0 flex-1 flex-col gap-0.5">
          <h2 className="text-[15px] font-semibold">{product.title}</h2>
          <span className="text-sm tabular-nums">{formatMoney(product.price)}</span>
          <span className={cn("text-[13px]", product.stock ? "text-muted-foreground" : "text-danger-subtle-foreground")}>{product.stock ? `${product.stock} adet stokta` : "Stokta yok"}</span>
        </div>
        <Button type="button" variant="outline" size="sm" className="self-start" onClick={() => toast("Ürün sayfası açılıyor")}>
          Ürünü gör
        </Button>
      </div>
      <div className="flex flex-col gap-1">
        <span className="text-[13px] text-muted-foreground">
          {question.customer}, {question.time.toLocaleLowerCase("tr")} sordu
        </span>
        <blockquote className="text-lg leading-snug font-medium text-pretty">{question.text}</blockquote>
      </div>
      <div className="flex flex-col gap-2">
        <label htmlFor={id} className="text-sm font-medium">
          Cevabınız
        </label>
        <Textarea id={id} className="min-h-24" value={question.draft} placeholder="Cevabı yazın" onChange={(event) => onDraftChange(event.target.value)} />
        {/* What the store knows about the product: the source of the draft, or the gap that stopped it. */}
        <dl className="flex flex-wrap gap-x-6 gap-y-2 pt-1 text-[13px]">
          {product.facts.map((fact) => (
            <div key={fact.label} className="flex flex-col">
              <dt className="flex items-center gap-1 text-muted-foreground">
                {fact.label}
                {question.from?.includes(fact.label) && (
                  <>
                    <SparklesIcon aria-hidden className="size-3" />
                    <span className="sr-only">, taslakta kullanıldı</span>
                  </>
                )}
              </dt>
              <dd className={cn(fact.value === null && "text-warning-subtle-foreground")}>{fact.value ?? "Girilmemiş, taslak yazılamadı"}</dd>
            </div>
          ))}
        </dl>
      </div>
      <div className="mt-auto flex flex-wrap items-center justify-between gap-2 border-t pt-4">
        {question.state === "hidden" ? (
          <Badge>Ürün sayfasında görünmüyor</Badge>
        ) : (
          <Button type="button" variant="ghost" disabled={saving === "published"} loading={saving === "hidden"} onClick={onHide}>
            <EyeOffIcon data-icon="inline-start" />
            Gizle
          </Button>
        )}
        {question.state === "published" ? (
          <Button type="button" variant="outline" disabled={empty} onClick={() => toast.success("Cevap güncellendi")}>
            Cevabı güncelle
          </Button>
        ) : (
          <Button type="button" disabled={empty || saving === "hidden"} loading={saving === "published"} onClick={onPublish}>
            <CheckIcon data-icon="inline-start" />
            Cevabı yayınla
          </Button>
        )}
      </div>
    </div>
  )
}
