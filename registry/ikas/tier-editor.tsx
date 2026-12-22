"use client"

import * as React from "react"
import { AnimatePresence, motion } from "motion/react"
import { PlusIcon, Trash2Icon } from "lucide-react"

import { isCompleteTier, rewardText, sortTiers, tierProblem, tierProgress, type Tier, type TierReward } from "@/lib/cart-tiers"
import { INSTANT, SPRING, SPRING_EXIT, usePrefersReducedMotion } from "@/lib/motion"
import { formatMoney as defaultFormatMoney, parseAmount } from "@/lib/store-format"
import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import { InputGroup, InputGroupAddon, InputGroupInput } from "@/components/ui/input-group"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Slider } from "@/components/ui/slider"

const rewardNames: Record<TierReward, string> = { shipping: "Ücretsiz kargo", percent: "Yüzde indirim", gift: "Hediye ürün" }

type TierEditorLabels = {
  sample: string
  /** Accessible name of the slider. */
  sampleField: string
  /** `rewards` is the list of rewards as text. */
  earned: (rewards: string) => string
  nothingEarned: string
  next: (remaining: string, reward: string) => string
  allReached: string
  /** No tier, or none that is complete. */
  noTiers: string
  threshold: string
  reward: string
  rewards: Record<TierReward, string>
  /** The reward inside a sentence. */
  rewardText: (tier: Tier) => string
  /** Name of a row, read before the names of its fields. Counts from 1. */
  tier: (position: number) => string
  percent: string
  remove: string
  thresholdMissing: string
  duplicate: string
  percentMissing: string
  add: string
  /** On the add button once `max` is reached. */
  full: (max: number) => string
}

const defaultLabels: TierEditorLabels = {
  sample: "Örnek sepet",
  sampleField: "Örnek sepet tutarı",
  earned: (rewards) => `Müşteri ${rewards} kazandı.`,
  nothingEarned: "Müşteri henüz ödül kazanmadı.",
  next: (remaining, reward) => `${remaining} daha eklerse ${reward} kazanır.`,
  allReached: "Son kademeye ulaştı.",
  noTiers: "Henüz kademe yok. İlk kademeyi ekleyin.",
  threshold: "Sepet tutarı",
  reward: "Ödül",
  rewards: rewardNames,
  rewardText,
  tier: (position) => `${position}. kademe`,
  percent: "indirim oranı",
  remove: "sil",
  thresholdMissing: "Sepet tutarını girin.",
  duplicate: "Bu tutarda başka bir kademe var. Farklı bir tutar girin.",
  percentMissing: "İndirim oranını girin.",
  add: "Kademe ekle",
  full: (max) => `En çok ${max} kademe`,
}

type TierEditorProps = Omit<React.ComponentProps<"div">, "children" | "defaultValue"> & {
  /** The tiers. They are sorted by amount when the merchant leaves the list. */
  value: Tier[]
  /** Called on every edit, also while a tier is still incomplete. A tier added here gets an id that starts with "yeni-". */
  onValueChange: (value: Tier[]) => void
  /** Cart total being tried out. Without it the editor keeps its own, starting in the middle of the scale. */
  sampleTotal?: number
  /** Called while the sample cart changes, e.g. to move a storefront preview along. */
  onSampleTotalChange?: (total: number) => void
  /** Most tiers. */
  max?: number
  /** Kinds of reward your app can give. */
  rewards?: TierReward[]
  /** Sign in front of the amount fields. */
  currencySymbol?: string
  /** Writes amounts in the sample cart. Turkish lira by default. */
  formatMoney?: (value: number) => string
  /** Replaces the built-in Turkish texts. */
  labels?: Partial<TierEditorLabels>
}

const columns = "@lg:grid-cols-[8rem_minmax(0,1fr)_6.5rem_2.25rem]"

type AmountInputProps = Omit<React.ComponentProps<typeof InputGroupInput>, "value" | "onChange"> & { value: number | undefined; max: number; onAmount: (value: number) => void }

/** Keeps the text while it is typed, so "499," can go on to "499,90". */
function AmountInput({ value, max, onAmount, onBlur, ...props }: AmountInputProps) {
  const [draft, setDraft] = React.useState<string | null>(null)
  return (
    <InputGroupInput
      inputMode="decimal"
      value={draft ?? (value ? String(value).replace(".", ",") : "")}
      onChange={(event) => {
        const text = event.target.value
        setDraft(text)
        const parsed = parseAmount(text)
        onAmount(parsed !== null && parsed <= max ? parsed : 0)
      }}
      onBlur={(event) => {
        setDraft(null)
        onBlur?.(event)
      }}
      {...props}
    />
  )
}

/** Threshold → reward steps. The cart slider on top answers "what will my customer get?" before saving. */
function TierEditor({
  value,
  onValueChange,
  sampleTotal,
  onSampleTotalChange,
  max = 5,
  rewards = ["shipping", "percent", "gift"],
  currencySymbol = "₺",
  formatMoney = defaultFormatMoney,
  labels: labelsProp,
  className,
  ref,
  ...props
}: TierEditorProps) {
  const labels = { ...defaultLabels, ...labelsProp }
  const reduce = usePrefersReducedMotion()
  const id = React.useId()
  const root = React.useRef<HTMLDivElement>(null)
  React.useImperativeHandle(ref, () => root.current as HTMLDivElement)
  const list = React.useRef<HTMLDivElement>(null)
  const added = React.useRef(0)
  const focusNext = React.useRef<string | null>(null)

  const highest = Math.max(0, ...value.map((tier) => tier.threshold))
  const ceiling = Math.max(500, Math.ceil(Math.max(highest * 1.25, sampleTotal ?? 0) / 100) * 100)
  // About a hundred steps or more, on round amounts: 10 up to a few thousand, 100 above ten thousand.
  const step = 10 ** Math.max(1, Math.floor(Math.log10(ceiling)) - 2)
  const [ownTotal, setOwnTotal] = React.useState(() => Math.round(ceiling / 2 / step) * step)
  const total = Math.min(sampleTotal ?? ownTotal, ceiling)
  const { earned, next, remaining } = tierProgress(value, total)
  const hasTiers = value.some(isCompleteTier)

  // A new tier is typed into right away; a removed one hands the focus to its neighbour.
  React.useEffect(() => {
    if (!focusNext.current) return
    const target = root.current?.querySelector<HTMLElement>(`[data-focus="${CSS.escape(focusNext.current)}"]`)
    focusNext.current = null
    target?.focus()
    if (target instanceof HTMLInputElement) target.select()
  }, [value])

  const update = (tierId: string, patch: Partial<Tier>) => onValueChange(value.map((tier) => (tier.id === tierId ? { ...tier, ...patch } : tier)))

  // Not while typing and not between two fields: a row that moves under the pointer or the caret is lost.
  // Waits for the click that took the focus: rows moving between its two halves would swallow it.
  const settle = React.useEffectEvent(() => {
    const now = document.activeElement
    if (!list.current || list.current.contains(now) || now?.closest("[data-slot=select-content]")) return
    const sorted = sortTiers(value)
    if (sorted.some((tier, index) => tier !== value[index])) onValueChange(sorted)
  })
  const [left, setLeft] = React.useState(0)
  React.useEffect(() => {
    if (left === 0) return
    const timer = window.setTimeout(() => settle(), 200)
    return () => window.clearTimeout(timer)
  }, [left])
  function sortOnLeave(event: React.FocusEvent) {
    if (!list.current?.contains(event.relatedTarget)) setLeft((count) => count + 1)
  }

  function add() {
    let nextId: string
    do nextId = `yeni-${++added.current}`
    while (value.some((tier) => tier.id === nextId))
    focusNext.current = `threshold-${nextId}`
    const reward = rewards.includes("percent") ? "percent" : (rewards[0] ?? "shipping")
    onValueChange([...sortTiers(value), { id: nextId, threshold: highest + 250, reward, ...(reward === "percent" && { percent: 10 }) }])
  }

  function remove(index: number) {
    const rest = value.filter((_, at) => at !== index)
    const neighbour = rest[Math.min(index, rest.length - 1)]
    focusNext.current = neighbour ? `remove-${neighbour.id}` : "add"
    onValueChange(rest)
  }

  return (
    <div ref={root} data-slot="tier-editor" className={cn("@container flex w-full min-w-0 flex-col gap-4", className)} {...props}>
      <div className="flex flex-col gap-2 rounded-lg bg-muted px-3 pt-3 pb-3.5">
        <div aria-hidden className="flex items-baseline justify-between gap-3 text-[13px]">
          <span className="text-muted-foreground">{labels.sample}</span>
          <span className="font-medium tabular-nums">{formatMoney(total)}</span>
        </div>
        <Slider
          value={[total]}
          onValueChange={([amount]) => {
            setOwnTotal(amount)
            onSampleTotalChange?.(amount)
          }}
          max={ceiling}
          step={step}
          labels={[labels.sampleField]}
          valueText={formatMoney}
          marks={[...new Set(value.map((tier) => tier.threshold))].filter((threshold) => threshold > 0)}
        />
        <p aria-live="polite" className="flex flex-col text-[13px]">
          <span className="font-medium">{earned.length > 0 ? labels.earned(earned.map(labels.rewardText).join(", ")) : labels.nothingEarned}</span>
          <span className="text-muted-foreground">{next ? labels.next(formatMoney(remaining), labels.rewardText(next)) : hasTiers ? labels.allReached : labels.noTiers}</span>
        </p>
      </div>

      <div className="flex flex-col">
        {value.length > 0 && (
          <div aria-hidden className={cn("hidden gap-2 pb-1.5 text-[13px] text-muted-foreground @lg:grid", columns)}>
            <span>{labels.threshold}</span>
            <span>{labels.reward}</span>
          </div>
        )}
        <div ref={list} onBlur={sortOnLeave}>
          <AnimatePresence initial={false}>
            {value.map((tier, index) => {
              const problem = tierProblem(value, tier)
              const errorId = `${id}-${tier.id}-error`
              const name = labels.tier(index + 1)
              const wrongAmount = problem === "threshold" || problem === "duplicate"
              const invalid = (when: boolean) => ({ "aria-invalid": when || undefined, "aria-describedby": when ? errorId : undefined })
              return (
                <motion.div
                  key={tier.id}
                  initial={{ height: 0, opacity: 0 }}
                  animate={{ height: "auto", opacity: 1, transition: reduce ? INSTANT : SPRING }}
                  exit={{ height: 0, opacity: 0, transition: reduce ? INSTANT : SPRING_EXIT }}
                  // The padding keeps focus rings inside the clipped row.
                  className="-mx-1 overflow-hidden px-1"
                >
                  {/* Narrow: amount and remove button on the first line, the reward under them. Wide: one line per tier. */}
                  <div role="group" aria-label={name} className={cn("grid grid-cols-[minmax(0,1fr)_6rem_2.25rem] items-center gap-2 border-b py-3 @lg:border-0 @lg:py-1", columns)}>
                    <InputGroup className="col-span-2 @lg:col-span-1">
                      <InputGroupAddon>{currencySymbol}</InputGroupAddon>
                      <AmountInput
                        aria-label={`${name}: ${labels.threshold.toLocaleLowerCase("tr")}`}
                        {...invalid(wrongAmount)}
                        data-focus={`threshold-${tier.id}`}
                        value={tier.threshold}
                        max={9_999_999}
                        onAmount={(threshold) => update(tier.id, { threshold })}
                      />
                    </InputGroup>
                    <Select value={tier.reward} onValueChange={(reward: TierReward) => update(tier.id, { reward, ...(reward === "percent" && { percent: tier.percent ?? 10 }) })}>
                      <SelectTrigger className={cn("row-start-2 w-full @lg:row-start-auto", tier.reward !== "percent" && "col-span-2 @lg:col-span-1")} aria-label={`${name}: ${labels.reward.toLocaleLowerCase("tr")}`}>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent position="popper">
                        {/* A saved reward the app no longer offers stays visible until it is changed. */}
                        {(rewards.includes(tier.reward) ? rewards : [...rewards, tier.reward]).map((reward) => (
                          <SelectItem key={reward} value={reward}>
                            {labels.rewards[reward]}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    {tier.reward === "percent" && (
                      <InputGroup className="row-start-2 @lg:row-start-auto">
                        <InputGroupAddon>%</InputGroupAddon>
                        <AmountInput
                          aria-label={`${name}: ${labels.percent}`}
                          {...invalid(problem === "percent")}
                          value={tier.percent}
                          max={100}
                          onAmount={(percent) => update(tier.id, { percent })}
                        />
                      </InputGroup>
                    )}
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      className="col-start-3 row-start-1 @lg:col-start-4"
                      aria-label={`${name}: ${labels.remove}`}
                      data-focus={`remove-${tier.id}`}
                      onClick={() => remove(index)}
                    >
                      <Trash2Icon data-anim="wiggle" />
                    </Button>
                    {problem && (
                      <p id={errorId} className="col-span-full text-[13px] text-danger-subtle-foreground">
                        {{ threshold: labels.thresholdMissing, duplicate: labels.duplicate, percent: labels.percentMissing }[problem]}
                      </p>
                    )}
                  </div>
                </motion.div>
              )
            })}
          </AnimatePresence>
        </div>
        <Button type="button" variant="ghost" size="sm" className="mt-1 self-start" data-focus="add" disabled={value.length >= max} onClick={add}>
          <PlusIcon data-icon="inline-start" />
          {value.length >= max ? labels.full(max) : labels.add}
        </Button>
      </div>
    </div>
  )
}

export { TierEditor, type TierEditorLabels, type TierEditorProps }
