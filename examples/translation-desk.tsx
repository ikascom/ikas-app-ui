"use client"

import * as React from "react"
import { CheckIcon, LanguagesIcon, RotateCwIcon } from "lucide-react"
import { toast } from "sonner"

import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { Textarea } from "@/components/ui/textarea"
import { AnimatedBadge, type AnimatedBadgeStatus } from "@/components/ikas/animated-badge"
import { Banner } from "@/components/ikas/banner"
import { TextDiff } from "@/components/ikas/change-review"
import { EmptyState } from "@/components/ikas/empty-state"
import { Page, PageHeader } from "@/components/ikas/page"
import { ProgressBar } from "@/components/ikas/progress-bar"
import { SegmentedControl } from "@/components/ikas/segmented-control"
import { UnsavedBar } from "@/components/ikas/unsaved-bar"

type Entry = {
  id: string
  field: string
  source: string
  /** The source the translation was made from, when it has changed since. */
  previousSource?: string
  /** The merchant said the translation fits the new source. */
  checked?: boolean
  target: string
  /** Who wrote the translation. */
  by: "auto" | "hand"
}

const initial: Entry[] = [
  { id: "title", field: "Ürün adı", source: "Keten gömlek", target: "Linen shirt", by: "hand" },
  {
    id: "description",
    field: "Açıklama",
    source: "%100 keten kumaştan dokundu. 30 derecede makinede yıkanır.",
    previousSource: "%100 keten kumaştan dokundu. Elde yıkanır.",
    target: "Woven from 100% linen. Hand wash only.",
    by: "hand",
  },
  { id: "fit", field: "Kalıp bilgisi", source: "Bol kesim. Arada kaldıysanız küçük bedeni seçin.", target: "Relaxed fit. If you are between sizes, choose the smaller one.", by: "auto" },
  { id: "care", field: "Bakım notu", source: "Ters çevirip yıkayın, nemliyken ütüleyin.", target: "", by: "auto" },
  { id: "seo-title", field: "Arama başlığı", source: "Yazlık keten gömlek, üç renk", target: "", by: "auto" },
  { id: "seo-description", field: "Arama açıklaması", source: "Yaz için nefes alan keten gömlekler. Beyaz, haki ve kum renkleriyle.", target: "", by: "auto" },
]

const answers: Record<string, string> = {
  description: "Woven from 100% linen. Machine wash at 30 degrees.",
  care: "Wash inside out and iron while damp.",
  "seo-title": "Summer linen shirt in three colors",
  "seo-description": "Breathable linen shirts for summer in white, khaki and sand.",
}

const wait = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms))

/** Stands in for the translation service behind your server. One text fails the first time, to show the retry. */
async function translate(entry: Entry, attempt: number) {
  await wait(900)
  if (entry.id === "seo-title" && attempt === 1) throw new Error("Çeviri hizmeti yanıt vermedi.")
  return answers[entry.id] ?? entry.source
}

/** Stands in for your own endpoint. */
async function saveTranslations(entries: Entry[]) {
  await wait(800)
  return entries.length
}

const without = (record: Record<string, string>, id: string) => Object.fromEntries(Object.entries(record).filter(([key]) => key !== id))

const isEmpty = (entry: Entry) => entry.target.trim() === ""
const isOutdated = (entry: Entry) => !isEmpty(entry) && entry.previousSource !== undefined && !entry.checked
const isPending = (entry: Entry) => isEmpty(entry) || isOutdated(entry)

function badgeOf(entry: Entry, working: boolean): { label: string; status: AnimatedBadgeStatus } {
  if (working) return { label: "Çevriliyor", status: "loading" }
  if (isEmpty(entry)) return { label: "Çeviri yok", status: "neutral" }
  if (isOutdated(entry)) return { label: "Kaynağı değişti", status: "warning" }
  return entry.by === "hand" ? { label: "Elle yazıldı", status: "success" } : { label: "Otomatik", status: "info" }
}

export default function TranslationDeskExample() {
  const [saved, setSaved] = React.useState(initial)
  const [entries, setEntries] = React.useState(initial)
  const [saving, setSaving] = React.useState(false)
  const [filter, setFilter] = React.useState<"all" | "pending">("all")
  /** Rows of the pending view. A row stays while it is worked on, instead of leaving at the first letter. */
  const [kept, setKept] = React.useState<string[]>([])
  const [working, setWorking] = React.useState<string[]>([])
  const [progress, setProgress] = React.useState<{ done: number; total: number } | null>(null)
  const [failures, setFailures] = React.useState<Record<string, string>>({})
  /** What the service filled in, by id. In the page and not in a toast, which would cover the save bar. */
  const [filled, setFilled] = React.useState<Record<string, string>>({})
  /** New translations for texts that already have one. They wait here until the merchant takes them. */
  const [proposals, setProposals] = React.useState<Record<string, string>>({})

  const latest = React.useRef(entries)
  const attempts = React.useRef<Record<string, number>>({})
  /** Goes up when the running translations are no longer wanted. */
  const round = React.useRef(0)
  const list = React.useRef<HTMLDivElement>(null)

  React.useEffect(() => {
    latest.current = entries
  }, [entries])
  React.useEffect(
    () => () => {
      round.current += 1
    },
    []
  )

  const empty = entries.filter(isEmpty)
  const pending = entries.filter(isPending)
  const visible = filter === "all" ? entries : entries.filter((entry) => isPending(entry) || kept.includes(entry.id))
  const savedOf = (id: string) => saved.find((entry) => entry.id === id)
  const changed = entries.filter((entry) => entry.target !== savedOf(entry.id)?.target || Boolean(entry.checked) !== Boolean(savedOf(entry.id)?.checked))
  // Only what is still exactly as the service wrote it.
  const undoable = entries.filter((entry) => entry.by === "auto" && !isEmpty(entry) && entry.target === filled[entry.id])
  // A text the merchant wrote in the meantime needs no retry.
  const failed = empty.filter((entry) => failures[entry.id])

  const patch = (id: string, change: Partial<Entry>) => setEntries((current) => current.map((entry) => (entry.id === id ? { ...entry, ...change } : entry)))
  const drop = (id: string) => setProposals((current) => without(current, id))
  /** The pressed button goes away with its row's state; the keyboard goes on from the row. */
  const focusRow = (id: string) => document.getElementById(`row-${id}`)?.focus({ preventScroll: true })

  function type(id: string, target: string) {
    const before = savedOf(id)
    // Typing the saved text back is not a change.
    patch(id, before && target === before.target ? { target, by: before.by, checked: before.checked } : { target, by: "hand", checked: target.trim() !== "" })
    drop(id)
  }

  function request(entry: Entry) {
    attempts.current[entry.id] = (attempts.current[entry.id] ?? 0) + 1
    return translate(entry, attempts.current[entry.id])
  }

  const fail = (id: string, reason: unknown) => setFailures((current) => ({ ...current, [id]: reason instanceof Error && reason.message ? reason.message : "Metin çevrilemedi." }))

  async function fillEmpty(targets: Entry[]) {
    const mine = round.current
    setFailures({})
    setProgress({ done: 0, total: targets.length })
    for (const [index, entry] of targets.entries()) {
      setWorking((current) => [...current, entry.id])
      try {
        const target = await request(entry)
        if (round.current !== mine) return
        // Written by hand while this one was on its way: the merchant's words stay.
        const now = latest.current.find((item) => item.id === entry.id)
        if (now && isEmpty(now)) {
          setFilled((current) => ({ ...current, [entry.id]: target }))
          patch(entry.id, { target, by: "auto", checked: true })
        }
      } catch (reason) {
        if (round.current !== mine) return
        fail(entry.id, reason)
      }
      setWorking((current) => current.filter((id) => id !== entry.id))
      setProgress({ done: index + 1, total: targets.length })
    }
    setProgress(null)
  }

  function undoFill() {
    const ids = undoable.map((entry) => entry.id)
    setEntries((current) => current.map((entry) => (ids.includes(entry.id) ? { ...entry, target: "", checked: false } : entry)))
    setFilled({})
    list.current?.focus({ preventScroll: true })
  }

  async function propose(entry: Entry) {
    const mine = round.current
    setFailures((current) => without(current, entry.id))
    setWorking((current) => [...current, entry.id])
    try {
      const target = await request(entry)
      if (round.current !== mine) return
      // Edited meanwhile: the text is no longer the one the suggestion was asked for.
      if (latest.current.find((item) => item.id === entry.id)?.target === entry.target) setProposals((current) => ({ ...current, [entry.id]: target }))
    } catch (reason) {
      if (round.current !== mine) return
      fail(entry.id, reason)
    }
    setWorking((current) => current.filter((id) => id !== entry.id))
  }

  function settle(entry: Entry, target = entry.target) {
    patch(entry.id, { target, by: target === entry.target ? entry.by : "auto", checked: true })
    drop(entry.id)
    focusRow(entry.id)
  }

  function discard() {
    round.current += 1
    setEntries(saved)
    setWorking([])
    setProgress(null)
    setFailures({})
    setFilled({})
    setProposals({})
    list.current?.focus({ preventScroll: true })
  }

  async function save() {
    // What is typed while this runs stays unsaved.
    const sent = entries
    const accept = (entry: Entry): Entry => (entry.checked ? { ...entry, previousSource: undefined, checked: undefined } : entry)
    setSaving(true)
    try {
      await saveTranslations(sent)
      const accepted = sent.filter((entry) => entry.checked).map((entry) => entry.id)
      setSaved(sent.map(accept))
      setEntries((current) => current.map((entry) => (accepted.includes(entry.id) ? accept(entry) : entry)))
      setKept([])
      setFilled({})
      toast.success("Çeviriler kaydedildi")
      list.current?.focus({ preventScroll: true })
    } catch {
      toast.error("Çeviriler kaydedilemedi", { description: "Yazdıklarınız duruyor, yeniden kaydedin.", position: "top-center" })
    }
    setSaving(false)
  }

  return (
    <Page className="pb-28">
      <PageHeader
        title="Çeviri masası"
        description="Keten gömlek ürününün Türkçe metinleri ve İngilizce çevirileri."
        back={{
          label: "Ürünlere dön",
          onClick: () => (changed.length > 0 ? toast.warning("Kaydedilmemiş çeviriler var", { description: "Önce kaydedin ya da vazgeçin.", position: "top-center" }) : toast("Ürünlere dönülüyor")),
        }}
      />

      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-3">
        <SegmentedControl
          aria-label="Metinleri süz"
          value={filter}
          onValueChange={(value) => {
            setFilter(value)
            setKept(pending.map((entry) => entry.id))
          }}
          options={[
            { value: "all", label: "Tümü", badge: entries.length },
            { value: "pending", label: "Bekleyen", badge: pending.length },
          ]}
        />
        <div className="flex flex-wrap items-center gap-3 max-sm:w-full">
          <p id="fill-hint" className="text-[13px] text-muted-foreground">
            {empty.length > 0 ? `${empty.length} boş metin dolar, yazdıklarınız değişmez.` : "Boş metin kalmadı."}
          </p>
          <Button
            type="button"
            aria-describedby="fill-hint"
            className="max-sm:w-full"
            disabled={empty.length === 0 && !progress}
            loading={progress !== null}
            onClick={() => {
              setFilled({})
              fillEmpty(empty)
            }}
          >
            <LanguagesIcon data-icon="inline-start" />
            Boşları çevir
          </Button>
        </div>
      </div>

      {progress && <ProgressBar label="Boş metinler çevriliyor" value={progress.done} max={progress.total} valueFormat={(value, max) => `${value} / ${max}`} />}

      {!progress && failed.length > 0 && (
        <Banner
          status="danger"
          title={`${failed.length} metin çevrilemedi`}
          actions={
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => {
                // The banner leaves while it runs.
                list.current?.focus({ preventScroll: true })
                fillEmpty(failed)
              }}
            >
              <RotateCwIcon data-icon="inline-start" data-anim="spin" />
              Tekrar dene
            </Button>
          }
        >
          {failed.map((entry) => entry.field).join(", ")} boş kaldı. Tekrar deneyin ya da kendiniz yazın.
        </Banner>
      )}

      {!progress && failed.length === 0 && undoable.length > 0 && (
        <Banner
          status="success"
          variant="surface"
          title={`${undoable.length} boş metin çevrildi`}
          actions={
            <Button type="button" variant="outline" size="sm" onClick={undoFill}>
              Geri al
            </Button>
          }
        >
          Okuyup düzeltebilirsiniz. Kaydedince mağazanızda görünür.
        </Banner>
      )}

      <Card ref={list} tabIndex={-1} role="region" aria-label="Çeviriler" className="@container gap-0 py-0 outline-none">
        {visible.length === 0 ? (
          <EmptyState
            media={<CheckIcon />}
            title="Bekleyen metin yok"
            description="Bu ürünün bütün metinleri çevrildi ve güncel."
            actions={
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => {
                  setFilter("all")
                  list.current?.focus({ preventScroll: true })
                }}
              >
                Tüm metinleri göster
              </Button>
            }
          />
        ) : (
          <>
            <div aria-hidden className="hidden grid-cols-2 border-b bg-muted/50 text-[13px] text-muted-foreground *:px-5 *:py-2 @2xl:grid">
              <span>Türkçe</span>
              <span className="border-l">İngilizce</span>
            </div>
            <ul className="divide-y">
              {visible.map((entry) => {
                const busy = working.includes(entry.id)
                const badge = badgeOf(entry, busy)
                const proposal = proposals[entry.id]
                const error = isPending(entry) && !busy ? failures[entry.id] : undefined
                return (
                  <li
                    key={entry.id}
                    id={`row-${entry.id}`}
                    tabIndex={-1}
                    aria-label={entry.field}
                    className="grid outline-none focus-visible:bg-muted/40 @2xl:grid-cols-2"
                  >
                    <div className="flex min-w-0 flex-col gap-1.5 px-4 pt-4 pb-3 @2xl:px-5 @2xl:pb-4">
                      <div className="flex min-h-7 items-center">
                        <h2 className="text-[13px] font-medium">{entry.field}</h2>
                      </div>
                      {/* The change stays in sight while the translation is being fixed, until it is saved. */}
                      {entry.previousSource !== undefined ? (
                        <TextDiff before={entry.previousSource} after={entry.source} className="text-sm leading-relaxed" />
                      ) : (
                        <p className="text-sm leading-relaxed break-words">{entry.source}</p>
                      )}
                    </div>

                    <div className="flex min-w-0 flex-col gap-2 px-4 pb-4 @2xl:border-l @2xl:px-5 @2xl:pt-4">
                      <div className="flex min-h-7 flex-wrap items-center justify-between gap-2">
                        <AnimatedBadge size="sm" status={badge.status} media={busy ? "icon" : "none"}>
                          {badge.label}
                        </AnimatedBadge>
                        {isOutdated(entry) && proposal === undefined && (
                          <span className="-mr-2.5 flex flex-wrap items-center gap-1">
                            <Button type="button" variant="ghost" size="xs" loading={busy} onClick={() => propose(entry)}>
                              Yeni çeviri öner
                            </Button>
                            <Button type="button" variant="ghost" size="xs" onClick={() => settle(entry)}>
                              Çeviri hâlâ doğru
                            </Button>
                          </span>
                        )}
                      </div>
                      <Textarea
                        aria-label={`${entry.field}, İngilizce`}
                        aria-describedby={error ? `error-${entry.id}` : undefined}
                        lang="en"
                        rows={2}
                        value={entry.target}
                        placeholder="Çeviriyi yazın"
                        onChange={(event) => type(entry.id, event.target.value)}
                      />
                      {error && (
                        <p id={`error-${entry.id}`} className="text-[13px] text-danger-subtle-foreground">
                          {error}
                        </p>
                      )}
                      {proposal !== undefined && (
                        <div role="group" aria-label={`${entry.field} için önerilen çeviri`} className="flex animate-in flex-col gap-2 rounded-lg bg-muted p-3 duration-150 fade-in-0">
                          <p className="text-[13px] text-muted-foreground">Önerilen çeviri</p>
                          <TextDiff before={entry.target} after={proposal} className="text-sm leading-relaxed" />
                          <div className="flex flex-wrap justify-end gap-2">
                            <Button type="button" variant="ghost" size="sm" onClick={() => settle(entry)}>
                              Eskisi kalsın
                            </Button>
                            <Button type="button" variant="outline" size="sm" onClick={() => settle(entry, proposal)}>
                              Öneriyi kullan
                            </Button>
                          </div>
                        </div>
                      )}
                    </div>
                  </li>
                )
              })}
            </ul>
          </>
        )}
      </Card>

      {/* Always in the page, so it is read out when it changes. */}
      <span role="status" className="sr-only">
        {progress ? `Çevriliyor, ${progress.done} / ${progress.total}` : Object.keys(proposals).length > 0 ? "Yeni çeviri önerildi" : ""}
      </span>

      <UnsavedBar open={changed.length > 0} message={`${changed.length} çeviri değişti`} saving={saving} onSave={save} onDiscard={discard} />
    </Page>
  )
}
