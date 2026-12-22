/**
 * Text helpers shared by the components that show products and prices, so an amount
 * reads the same everywhere. Components take a `formatMoney` prop for other currencies.
 */

/** "₺449" or "₺449,90": the kuruş part only when there is one. */
export function formatMoney(value: number, currency = "TRY", locale = "tr-TR") {
  return new Intl.NumberFormat(locale, {
    style: "currency",
    currency,
    minimumFractionDigits: Number.isInteger(value) ? 0 : 2,
    maximumFractionDigits: 2,
  }).format(value)
}

/**
 * Non-negative amounts with up to two decimals. A single thousands group uses the Turkish separator
 * ("1.500"); English grouping is unambiguous with decimals ("1,500.00") or multiple groups.
 * Reject malformed numbers instead of guessing a different cart threshold.
 */
export function parseAmount(text: string): number | null {
  const clean = text.trim().replace(/^\p{Sc}\s*|\s*\p{Sc}$/gu, "")
  let plain: string
  if (/^[1-9]\d{0,2}(?:\.\d{3})+(?:,\d{0,2})?$/.test(clean)) {
    plain = clean.replace(/\./g, "").replace(",", ".")
  } else if (/^[1-9]\d{0,2}(?:,\d{3})+(?:\.\d{0,2})?$/.test(clean) && (clean.includes(".") || clean.split(",").length > 2)) {
    plain = clean.replace(/,/g, "")
  } else if (/^(?:\d+(?:[.,]\d{0,2})?|[.,]\d{1,2})$/.test(clean)) {
    plain = clean.replace(",", ".")
  } else return null

  const value = Number(plain)
  return value <= Number.MAX_SAFE_INTEGER / 100 ? value : null
}

/** "1.240" */
export const formatCount = (value: number) => new Intl.NumberFormat("tr-TR").format(value)

/** Turkish-aware search key: "gomlek" finds "Gömlek", "ISI" finds "ısı". Fold both sides before comparing. */
export function foldText(text: string) {
  return text
    .toLocaleLowerCase("tr")
    .replace(/ı/g, "i")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
}
