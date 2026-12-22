/**
 * Cart goals: "from this cart total on, the customer gets this". `TierEditor` edits them; no React here, so the
 * storefront widget and the server that gives the reward follow the same rule.
 */

export type TierReward = "shipping" | "percent" | "gift"

export type Tier = {
  id: string
  /** Cart total that unlocks the reward. 0 while the field is empty. */
  threshold: number
  reward: TierReward
  /** Discount rate for `percent`, 1–100. */
  percent?: number
}

export type TierProblem = "threshold" | "duplicate" | "percent"

/** The reward inside a sentence: "ücretsiz kargo", "%10 indirim", "hediye ürün". */
export function rewardText(tier: Tier) {
  if (tier.reward === "percent") return `%${tier.percent ?? 0} indirim`
  return tier.reward === "shipping" ? "ücretsiz kargo" : "hediye ürün"
}

/** Lowest first; tiers without an amount wait at the end. */
export const sortTiers = (tiers: Tier[]) => [...tiers].sort((a, b) => (a.threshold || Infinity) - (b.threshold || Infinity) || 0)

const validAmount = (amount: number) => Number.isFinite(amount) && amount > 0
const validRate = (tier: Tier) => tier.reward !== "percent" || (tier.percent !== undefined && tier.percent > 0 && tier.percent <= 100)

/** Has an amount and, for a discount, a valid rate. */
export const isCompleteTier = (tier: Tier) => validAmount(tier.threshold) && validRate(tier)

export type TierProgress = {
  /** Tiers the cart has passed, lowest first. */
  reached: Tier[]
  /** What the customer gets: one tier per kind of reward, and of several discounts only the highest. */
  earned: Tier[]
  next?: Tier
  /** Amount missing for `next`, 0 when there is none. */
  remaining: number
}

/**
 * What a cart of this size has earned and what comes next. The editor, the storefront widget and the server that
 * gives the reward should all use this one rule. Tiers without an amount or a rate are left out; the order does not matter.
 */
export function tierProgress(tiers: Tier[], total: number): TierProgress {
  const sorted = sortTiers(tiers.filter(isCompleteTier))
  const reached = sorted.filter((tier) => tier.threshold <= total)
  const next = sorted.find((tier) => tier.threshold > total)
  // A rate left over from an earlier choice says nothing about shipping or a gift.
  const rate = (tier: Tier) => (tier.reward === "percent" ? (tier.percent ?? 0) : 0)
  const better = (tier: Tier, other: Tier) => rate(tier) > rate(other) || (rate(tier) === rate(other) && reached.indexOf(tier) < reached.indexOf(other))
  const earned = reached.filter((tier) => reached.every((other) => other === tier || other.reward !== tier.reward || better(tier, other)))
  return { reached, earned, next, remaining: next ? next.threshold - total : 0 }
}

/** What is wrong with one tier, null when nothing is. */
export function tierProblem(tiers: Tier[], tier: Tier): TierProblem | null {
  if (!validAmount(tier.threshold)) return "threshold"
  if (tiers.some((other) => other.id !== tier.id && other.threshold === tier.threshold)) return "duplicate"
  return validRate(tier) ? null : "percent"
}

/** False while an amount is missing or used twice, or a discount has no rate. Check it before saving. */
export const isValidTiers = (tiers: Tier[]) => tiers.every((tier) => !tierProblem(tiers, tier))
