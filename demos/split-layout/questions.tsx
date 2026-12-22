"use client"

import * as React from "react"
import { CheckIcon, EyeOffIcon, InboxIcon, SparklesIcon } from "lucide-react"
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
import { photos } from "@/demos/_photos"

type State = "waiting" | "published" | "hidden"
type Product = { image: string; title: string; price: number; stock: number; facts: { label: string; /** Null: the store never filled it in. */ value: string | null }[] }
type Question = { id: string; product: string; customer: string; time: string; text: string; draft: string; state: State; /** Labels of the facts the draft was written from. */ from?: string[] }

const products: Record<string, Product> = {
  kapusonlu: { image: photos.hoodieBlue, title: "Oversize kapüşonlu", price: 1349, stock: 42, facts: [{ label: "Kumaş", value: "%80 pamuk, %20 polyester" }, { label: "Ağırlık", value: "380 g/m²" }, { label: "Kalıp", value: "Bol" }] },
  valiz: { image: photos.suitcase, title: "Kabin boy valiz", price: 4499, stock: 18, facts: [{ label: "Ölçü", value: "55 × 36 × 22 cm" }, { label: "Ağırlık", value: "2,9 kg" }, { label: "Garanti", value: "2 yıl" }] },
  kilif: { image: photos.laptopSleeve, title: "Laptop kılıfı", price: 899, stock: 27, facts: [{ label: "Dış ölçü", value: "37 × 27 cm" }, { label: "İç ölçü", value: null }, { label: "Malzeme", value: "Keçe astar" }] },
  sapka: { image: photos.capPink, title: "Nakışlı şapka", price: 799.5, stock: 64, facts: [{ label: "Beden", value: "Tek beden, ayarlanabilir" }, { label: "Kumaş", value: "%100 pamuk" }] },
  kartlik: { image: photos.cardHolder, title: "Deri kartlık", price: 649, stock: 0, facts: [{ label: "Bölme", value: "6 kart, 1 orta cep" }, { label: "Malzeme", value: "Dana derisi" }] },
}

const initial: Question[] = [
  { id: "q1", product: "kapusonlu", customer: "Elif Y.", time: "12 dk önce", text: "Kumaşı kalın mı? Kışın mont altına giymek istiyorum, çok kabarık durur mu?", draft: "Merhaba, kumaşı 380 g/m², yani kalın ve sıcak tutar. Kalıbı bol olduğu için mont altında bir beden küçüğü daha rahat olur.", state: "waiting", from: ["Kumaş", "Ağırlık", "Kalıp"] },
  { id: "q2", product: "valiz", customer: "Mert K.", time: "48 dk önce", text: "Bunu uçakta kabine alıyorlar mı, ölçüsü tam kaç?", draft: "Merhaba, tekerlekleriyle birlikte 55 × 36 × 22 cm. Sınırlar havayoluna göre değişiyor, biletinizdeki ölçüyle karşılaştırmanızı öneririz.", state: "waiting", from: ["Ölçü"] },
  { id: "q3", product: "kilif", customer: "Zeynep D.", time: "2 sa önce", text: "16 inç bilgisayarım sığar mı?", draft: "", state: "waiting" },
  { id: "q4", product: "sapka", customer: "Can Ö.", time: "Dün", text: "Arkası ayarlanıyor mu?", draft: "Evet, arkasındaki tokayla ayarlanıyor, tek beden.", state: "published", from: ["Beden"] },
  { id: "q5", product: "kartlik", customer: "Ayşe Ç.", time: "Dün", text: "Kaç kart alıyor?", draft: "Altı kart alıyor, ortasında katlanmış para için bir cebi daha var.", state: "published", from: ["Bölme"] },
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
                  <MediaThumb src={products[question.product].image} />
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
        <MediaThumb size="lg" src={product.image} />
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
