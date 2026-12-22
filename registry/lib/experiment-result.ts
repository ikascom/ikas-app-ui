/**
 * What an A/B test's numbers allow you to say. `ExperimentVerdict` shows it; no React here, so the server can
 * reach the same verdict, e.g. to write to the merchant when a test is over.
 */

/** One version of the test. */
export type ExperimentArm = {
  id: string
  /** Shown to the merchant, e.g. "Yeni başlık". */
  name: string
  /** Different visitors who saw this version. */
  visitors: number
  /** How many of those visitors ordered. Count a visitor with two orders once. */
  orders: number
}

export type ExperimentNumbers = {
  /** The current version first, the challenger second. */
  arms: [ExperimentArm, ExperimentArm]
  /** Full days the test has run. */
  day: number
  /** No verdict before this day: weekdays and weekends shop differently. */
  minDays?: number
  /** Planned end. Decide it before the test starts and do not extend it afterwards. */
  maxDays?: number
}

export type ExperimentResult = {
  /**
   * `early`: before `minDays`. `too-few`: not enough orders to compare. `undecided`: the difference may still be
   * chance. `winner`: one version is ahead. `no-winner`: the planned end came without a clear difference.
   */
  outcome: "early" | "too-few" | "undecided" | "winner" | "no-winner"
  /** Nothing is gained by waiting: there is a winner, or the planned end is reached. */
  final: boolean
  /** The version with the higher rate so far; null when they are level. Only a `winner` outcome makes it one. */
  leader: ExperimentArm | null
}

/**
 * A test that is looked at every day finds a "winner" by chance far more often than 1 time in 20 if every look uses
 * the usual 1.96. This is the O'Brien-Fleming type boundary for looking as often as you like: 2.2414 at the planned
 * end and higher before it (divided by the square root of the share of the time that has passed), which keeps the
 * chance of a false winner over the whole test near 5%. It solves 4 * (1 - Φ(c)) = 0.05.
 */
const BOUNDARY = 2.2414
/** The normal approximation needs about this many expected orders, and visitors without one, per version. */
const MIN_EXPECTED = 10

const visits = (arm: ExperimentArm) => Math.max(0, arm.visitors) || 0
const buyers = (arm: ExperimentArm) => Math.min(visits(arm), Math.max(0, arm.orders) || 0)
/** Share of the visitors who ordered, 0–1. 0 without visitors. */
export const conversionRate = (arm: ExperimentArm) => (visits(arm) ? buyers(arm) / visits(arm) : 0)

/**
 * What the numbers allow you to say. Two-sided two-proportion z-test with a pooled rate, checked against a boundary
 * that allows daily looks. Assumes that visits come in evenly over the days.
 */
export function experimentResult({ arms, day, minDays = 7, maxDays = 28 }: ExperimentNumbers): ExperimentResult {
  const [current, challenger] = arms
  const end = Math.max(1, minDays, maxDays)
  const difference = conversionRate(challenger) - conversionRate(current)
  const leader = difference === 0 ? null : difference > 0 ? challenger : current
  if (day < minDays) return { outcome: "early", final: false, leader }

  const over = day >= end
  const [a, b] = [visits(current), visits(challenger)]
  const pooled = a + b ? (buyers(current) + buyers(challenger)) / (a + b) : 0
  if (Math.min(a, b) * Math.min(pooled, 1 - pooled) < MIN_EXPECTED) return { outcome: "too-few", final: over, leader }

  const z = Math.abs(difference) / Math.sqrt(pooled * (1 - pooled) * (1 / a + 1 / b))
  if (z >= BOUNDARY / Math.sqrt(Math.min(1, Math.max(1, day) / end))) return { outcome: "winner", final: true, leader }
  return { outcome: over ? "no-winner" : "undecided", final: over, leader }
}
