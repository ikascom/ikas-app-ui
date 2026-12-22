"use client"

import * as React from "react"
import { CheckIcon } from "lucide-react"

import { cn } from "@/lib/utils"
import { formatMoney as defaultFormatMoney } from "@/lib/store-format"
import { AnimatedNumber } from "@/components/ikas/animated-number"
import { EmptyState } from "@/components/ikas/empty-state"
import { SegmentedControl } from "@/components/ikas/segmented-control"
import { SortableStack, SortableStackGroup, SortableStackHandle, SortableStackItem, SortableStackItemContent, SortableStackUndo } from "@/components/ikas/sortable-stack"

/** A sample cart to try the rules on. Extend it with whatever your rules look at, e.g. `itemCount`. */
type PriorityCart = {
  id: string
  /** Short name in the cart switch. */
  label: string
  /** What is in it, in one line. */
  description: string
  /** Amount to pay before any discount. */
  total: number
}

type PriorityRule<C extends PriorityCart = PriorityCart> = {
  id: string
  name: string
  /** Why the rule does not fit this cart, in words the merchant reads as is. Null when it fits. */
  mismatch: (cart: C) => string | null
  /** Amount the rule takes off. `left` is what is still to pay after the rules before it. */
  discount: (cart: C, left: number) => number
}

/** What happens when several rules fit: the first in order, the one that saves most, or all of them one after another. */
type PriorityPolicy = "first" | "best" | "all"

type PriorityResult<C extends PriorityCart = PriorityCart> = {
  /** Rules that count, in order, with the amount each takes off. */
  applied: { rule: PriorityRule<C>; amount: number }[]
  /** Left to pay. */
  total: number
}

const round = (value: number) => Math.round(value * 100) / 100

/** Which rules count for a cart and what is left to pay. The same answer the component shows. */
function resolvePriority<C extends PriorityCart>(rules: PriorityRule<C>[], cart: C, policy: PriorityPolicy): PriorityResult<C> {
  const take = (rule: PriorityRule<C>, left: number) => round(Math.min(left, Math.max(0, rule.discount(cart, left))))
  let chosen = rules.filter((rule) => rule.mismatch(cart) === null)
  if (policy === "first") chosen = chosen.slice(0, 1)
  // Strictly more, so the one higher in the list wins a tie.
  if (policy === "best" && chosen.length > 1) chosen = [chosen.reduce((best, rule) => (take(rule, cart.total) > take(best, cart.total) ? rule : best))]
  let left = cart.total
  const applied = chosen.map((rule) => {
    const amount = take(rule, left)
    left = round(left - amount)
    return { rule, amount }
  })
  return { applied, total: left }
}

type PriorityResolverLabels = {
  policy: string
  policies: Record<PriorityPolicy, { label: string; description: string }>
  /** Name of the sortable list. */
  rules: string
  /** Name of the cart switch. */
  cart: string
  applied: string
  /** Fits, but nothing was left to take off. */
  nothingLeft: string
  /** Fits, but loses to a rule above it. */
  behind: (winner: string) => string
  /** Fits, but the winner takes off more. In a tie `behind` is used. */
  lower: (winner: string) => string
  /** Read out when the result changes. */
  result: (total: string, applied: string[]) => string
  emptyTitle: string
  emptyDescription: string
}

const defaultLabels: PriorityResolverLabels = {
  policy: "Birden çok kampanya uyarsa",
  policies: {
    first: { label: "İlk uyan", description: "Yukarıdan aşağı bakılır, uyan ilk kampanya uygulanır." },
    best: { label: "En kazançlısı", description: "Uyanlar içinden müşteriye en çok kazandıran uygulanır. Sıra yalnız eşitlikte önemlidir." },
    all: { label: "Hepsi birlikte", description: "Uyan her kampanya sırayla, kalan tutar üzerinden uygulanır." },
  },
  rules: "Kampanya önceliği",
  cart: "Örnek sepet",
  applied: "Uygulanır",
  nothingLeft: "Uyuyor ama indirilecek tutar kalmadı",
  behind: (winner) => `Uyuyor ama ${winner} önce geliyor`,
  lower: (winner) => `Uyuyor ama ${winner} daha çok kazandırıyor`,
  result: (total, applied) => (applied.length > 0 ? `Ödenecek ${total}. Uygulanan: ${applied.join(", ")}.` : `Ödenecek ${total}. Hiçbir kampanya uymuyor.`),
  emptyTitle: "Sıralanacak kampanya yok",
  emptyDescription: "En az iki kampanya yayında olduğunda öncelikleri burada belirlenir.",
}

type PriorityResolverProps<C extends PriorityCart> = Omit<React.ComponentProps<"div">, "children"> & {
  /** Rules, the most important first. */
  rules: PriorityRule<C>[]
  /** Called with the rules in their new order. */
  onRulesChange: (rules: PriorityRule<C>[]) => void
  /** Sample carts to try the order on. Without any, only the order is shown. */
  carts: C[]
  /** What happens when several rules fit. */
  policy: PriorityPolicy
  /** Leave out when your app supports one policy only: the switch goes away, its explanation stays. */
  onPolicyChange?: (policy: PriorityPolicy) => void
  /** Writes amounts. Defaults to Turkish lira. */
  formatMoney?: (value: number) => string
  /** Replaces the built-in Turkish texts. */
  labels?: Partial<PriorityResolverLabels>
}

const policyOrder: PriorityPolicy[] = ["first", "best", "all"]

/** Several campaigns, one cart: which one counts, and in plain words why the others do not. */
function PriorityResolver<C extends PriorityCart>({
  rules,
  onRulesChange,
  carts,
  policy,
  onPolicyChange,
  formatMoney = defaultFormatMoney,
  labels: labelsProp,
  className,
  ...props
}: PriorityResolverProps<C>) {
  const labels = { ...defaultLabels, ...labelsProp }
  const [cartId, setCartId] = React.useState(carts[0]?.id)
  const cart = carts.find((item) => item.id === cartId) ?? carts[0]
  const result = cart && resolvePriority(rules, cart, policy)

  function verdict(rule: PriorityRule<C>) {
    if (!cart || !result) return null
    const text = rule.mismatch(cart)
    if (text !== null) return { text, fits: false, amount: 0 }
    const amount = result.applied.find((item) => item.rule.id === rule.id)?.amount
    if (amount !== undefined) return { text: amount > 0 ? labels.applied : labels.nothingLeft, fits: true, amount }
    const [winner] = result.applied
    const less = policy === "best" && resolvePriority([rule], cart, "first").applied[0].amount < winner.amount
    return { text: less ? labels.lower(winner.rule.name) : labels.behind(winner.rule.name), fits: true, amount: 0 }
  }

  if (rules.length === 0)
    return (
      <div data-slot="priority-resolver" className={cn("w-full", className)} {...props}>
        <EmptyState title={labels.emptyTitle} description={labels.emptyDescription} />
      </div>
    )

  return (
    <div data-slot="priority-resolver" className={cn("@container flex w-full min-w-0 flex-col gap-5", className)} {...props}>
      <div className="flex flex-col gap-2">
        {onPolicyChange && (
          <SegmentedControl
            mode="radio"
            // Three words fit a phone once the segments share the width.
            className="@max-sm:w-full @max-sm:*:flex-1 @max-sm:*:px-1.5 @max-sm:*:text-[13px]"
            aria-label={labels.policy}
            value={policy}
            onValueChange={onPolicyChange}
            options={policyOrder.map((value) => ({ value, label: labels.policies[value].label }))}
          />
        )}
        <p className="text-[13px] text-muted-foreground">{labels.policies[policy].description}</p>
      </div>

      <SortableStack items={rules} onItemsChange={onRulesChange} getItemLabel={(rule) => rule.name} label={labels.rules}>
        {(ordered) => (
          <>
            <SortableStackGroup className="gap-2">
              {ordered.map((rule, index) => {
                const outcome = verdict(rule)
                const wins = outcome !== null && outcome.amount > 0
                return (
                  <SortableStackItem key={rule.id} id={rule.id} className={cn("gap-2 border py-2.5 pr-4 pl-1.5", wins && "border-success/50 bg-success-subtle hover:bg-success-subtle")}>
                    <SortableStackHandle />
                    <span className={cn("w-5 text-[13px] tabular-nums", wins ? "text-success-subtle-foreground" : "text-muted-foreground")}>{index + 1}</span>
                    <SortableStackItemContent className="flex flex-col gap-0.5">
                      <span className={cn("text-sm font-medium break-words", outcome?.fits === false && "text-muted-foreground")}>{rule.name}</span>
                      {outcome && (
                        <span className={cn("flex items-start gap-1.5 text-[13px]", wins ? "text-success-subtle-foreground" : "text-muted-foreground")}>
                          {wins && <CheckIcon aria-hidden className="mt-0.5 size-3.5 shrink-0" />}
                          {outcome.text}
                        </span>
                      )}
                    </SortableStackItemContent>
                    {wins && <span className="text-sm font-medium text-success-subtle-foreground tabular-nums">−{formatMoney(outcome.amount)}</span>}
                  </SortableStackItem>
                )
              })}
            </SortableStackGroup>
            {ordered.length > 1 && <SortableStackUndo className="mt-2" />}
          </>
        )}
      </SortableStack>

      {cart && result && (
        <div className="flex flex-col gap-3 rounded-lg bg-muted p-4">
          {carts.length > 1 && (
            <SegmentedControl size="sm" mode="radio" aria-label={labels.cart} value={cart.id} onValueChange={setCartId} options={carts.map((item) => ({ value: item.id, label: item.label }))} />
          )}
          <div className="flex items-end justify-between gap-4">
            <span className="text-[13px] text-muted-foreground">{cart.description}</span>
            <span aria-hidden className="flex shrink-0 items-baseline gap-2">
              {result.total < cart.total && <s className="text-[13px] text-muted-foreground tabular-nums">{formatMoney(cart.total)}</s>}
              <AnimatedNumber value={result.total} format={formatMoney} className="text-lg font-semibold" />
            </span>
            <span role="status" className="sr-only">
              {labels.result(
                formatMoney(result.total),
                result.applied.filter((item) => item.amount > 0).map((item) => item.rule.name)
              )}
            </span>
          </div>
        </div>
      )}
    </div>
  )
}

export {
  PriorityResolver,
  resolvePriority,
  type PriorityCart,
  type PriorityPolicy,
  type PriorityResolverLabels,
  type PriorityResolverProps,
  type PriorityResult,
  type PriorityRule,
}
