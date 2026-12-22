/**
 * Which reviews a store widget shows and in what form. No React here, so the server that answers the store script
 * and the preview in the panel follow the same rules.
 */

export type StoreReview = {
  id: string
  /** 1 to 5. */
  stars: number
  /** Shown as it was written. */
  text: string
  name: string
  /** ISO date: "2026-12-18". */
  date: string
  /** How many customers found it helpful. */
  helpful?: number
  /** Where it was written: "Örnek Pazaryeri". Leave out for the store's own reviews. */
  source?: string
  /** URL of the customer's photo. */
  photo?: string | null
}

export type ReviewDisplay = {
  layout: "list" | "grid" | "strip"
  /** Newest, most helpful or with a photo first. Ties go to the newest. */
  order: "new" | "helpful" | "photo"
  /** Fewest stars shown. Above 1 the widget tells the customer. */
  minStars: 1 | 3 | 4
  /** "Elif Yılmaz" becomes "E*** Y***". */
  maskNames: boolean
  /** Mixes in the store's own reviews. */
  includeOwn: boolean
}

/** How many reviews gave one, two, three, four and five stars. */
export type StarCounts = [one: number, two: number, three: number, four: number, five: number]

/** "Elif Yılmaz" → "E*** Y***". A name that is already masked stays as it is. */
export function maskName(name: string) {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .map((word) => `${Array.from(word)[0]}***`)
    .join(" ")
}

const time = (review: StoreReview) => Date.parse(review.date) || 0

/** The reviews to show, in order. It only picks and sorts; the reviews come back unchanged. */
export function selectReviews(reviews: StoreReview[], { minStars, includeOwn, order }: Pick<ReviewDisplay, "minStars" | "includeOwn" | "order">) {
  const rank = (review: StoreReview) => (order === "helpful" ? (review.helpful ?? 0) : order === "photo" && review.photo ? 1 : 0)
  return reviews.filter((review) => review.stars >= minStars && (includeOwn || review.source)).sort((a, b) => rank(b) - rank(a) || time(b) - time(a))
}

/** Counts per star. Give it every review, before `selectReviews`. */
export function countStars(reviews: Pick<StoreReview, "stars">[]): StarCounts {
  const counts: StarCounts = [0, 0, 0, 0, 0]
  for (const { stars } of reviews) counts[Math.min(5, Math.max(1, Math.round(stars))) - 1] += 1
  return counts
}

/** Total and average of all counted reviews. The average is 0 when there are none. */
export function reviewSummary(counts: StarCounts) {
  const total = counts.reduce((sum, count) => sum + count, 0)
  const points = counts.reduce((sum, count, index) => sum + count * (index + 1), 0)
  return { total, average: total ? points / total : 0 }
}
