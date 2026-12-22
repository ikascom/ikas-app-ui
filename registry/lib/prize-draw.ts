/**
 * Weighted prize draw for wheels and scratch cards. `OddsEditor` edits the prizes and tries them out; no React
 * here, because the real draw belongs on the server: a result drawn in the browser can be changed by the customer.
 */

export type Prize = {
  id: string
  /** What the customer reads, e.g. "%10 indirim". */
  label: string
  /** Relative chance, 0–100. Shares are worked out from the total, so the merchant never has to reach 100. */
  weight: number
  /** What one win costs the store on average. 0 for "no prize". Leave it out while it is unknown: the editor says so. */
  cost?: number
}

const weightOf = (prize: Prize) => Math.max(0, prize.weight) || 0
const totalWeight = (prizes: Prize[]) => prizes.reduce((sum, prize) => sum + weightOf(prize), 0)

/** Chance of one prize in one play, 0–1. */
export const prizeChance = (prizes: Prize[], prize: Prize) => weightOf(prize) / (totalWeight(prizes) || 1)

/** Draws one prize by weight; null when no prize has any. `random` returns a number from 0 up to 1. */
export function drawPrize(prizes: Prize[], random: () => number = Math.random): Prize | null {
  const chances = prizes.filter((prize) => weightOf(prize) > 0)
  let roll = random() * totalWeight(chances)
  for (const prize of chances) {
    roll -= weightOf(prize)
    if (roll < 0) return prize
  }
  // Only rounding gets here.
  return chances[chances.length - 1] ?? null
}

/** Plays the game many times and counts the wins by prize id. */
export function simulate(prizes: Prize[], plays: number, random: () => number = Math.random): Record<string, number> {
  const wins: Record<string, number> = {}
  for (const prize of prizes) wins[prize.id] = 0
  for (let play = 0; play < plays; play++) {
    const prize = drawPrize(prizes, random)
    if (prize) wins[prize.id]++
  }
  return wins
}
