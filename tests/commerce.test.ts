import { describe, expect, it } from "vitest"
import { parseAmount } from "@/lib/store-format"
import { isValidTiers, tierProgress, type Tier } from "@/lib/cart-tiers"
import { scheduleStatus } from "@/lib/schedule-status"
import { blankCampaign, checkCampaign } from "@/lib/campaign-content"

describe("pasted amounts", () => {
  it.each([
    ["1.500,00", 1500], ["1,500.00", 1500], ["1.500", 1500], ["1,500,000.50", 1500000.5],
    ["₺1.234.567,89", 1234567.89], ["499.90", 499.9], [".50", 0.5], [",50", 0.5],
    ["499,", 499], ["0", 0], ["0,01", 0.01],
  ] as const)("reads %s", (text, expected) => expect(parseAmount(text)).toBe(expected))

  it.each(["", " ", "-", "-5", "1e3", "1,2,3", "1.2.3", "1,23.45", "1.23,45", "0.005", "1,2345", "1.2345", "1..", "9".repeat(400)])(
    "rejects %s without silently changing its magnitude", (text) => expect(parseAmount(text)).toBeNull()
  )
})

describe("cart rewards", () => {
  const discount: Tier = { id: "a", threshold: 1500, reward: "percent", percent: 10 }
  it("grants the reward at the threshold, never one cent before", () => {
    expect(tierProgress([discount], 1499.99).earned).toEqual([])
    expect(tierProgress([discount], 1500).earned).toEqual([discount])
  })
  it("keeps the highest rate and the first shipping reward regardless of order", () => {
    const best = { ...discount, id: "b", threshold: 2000, percent: 20 }
    const shipping: Tier = { id: "c", threshold: 500, reward: "shipping" }
    const tiers = [best, { ...shipping, id: "d", threshold: 600 }, discount, shipping]
    expect(tierProgress(tiers, 2000).earned).toEqual([shipping, best])
    expect(tiers[0]).toBe(best)
    expect(isValidTiers([discount, { ...discount, id: "duplicate" }])).toBe(false)
  })
  it.each([{ percent: 0 }, { percent: 101 }, { threshold: Infinity }, { threshold: NaN }])("excludes invalid tiers %o", (patch) => {
    const tiers = [{ ...discount, ...patch }]
    expect(isValidTiers(tiers)).toBe(false)
    expect(tierProgress(tiers, 5000)).toEqual({ reached: [], earned: [], next: undefined, remaining: 0 })
  })
})

describe("publishing", () => {
  const now = new Date("2027-01-08T09:24:00+03:00")
  const later = new Date(now.getTime() + 1000)
  const bad = new Date(NaN)
  it.each([
    [null, null, now, "live"], [now, later, now, "live"], [later, null, now, "scheduled"],
    [null, now, now, "ended"], [now, now, now, "invalid"], [later, now, now, "invalid"],
    [bad, null, now, "invalid"], [null, bad, now, "invalid"], [null, null, bad, "invalid"],
  ] as const)("checks start %s, end %s at %s", (start, end, clock, expected) => {
    expect(scheduleStatus({ start, end }, clock).state).toBe(expected)
  })
  it("a countdown must still be running when the campaign actually starts", () => {
    const campaign = { ...blankCampaign, blocks: [{ id: "a", kind: "countdown" as const, text: "Son gün", size: 24, endsAt: later.toISOString() }] }
    const countdown = (at: Date) => checkCampaign(campaign, at).find((check) => check.id === "countdown")
    expect(countdown(now)?.ok).toBe(true)
    expect(countdown(later)).toMatchObject({ ok: false, blocking: true })
  })
})
