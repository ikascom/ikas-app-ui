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
 * Reads what a merchant typed or pasted: "499,90", "1.500,00", "1.500" and "499.90". Null when there is no number.
 * Never strip the signs by hand: "499,90" would become 49990.
 */
export function parseAmount(text: string) {
  const clean = text.replace(/[^\d.,]/g, "")
  if (!/\d/.test(clean)) return null
  // A single dot before one or two last digits is a decimal point; any other dot groups thousands.
  const plain = clean.includes(",") ? clean.replace(/\./g, "").replace(",", ".") : /^\d+\.\d{0,2}$/.test(clean) ? clean : clean.replace(/\./g, "")
  const value = Number.parseFloat(plain)
  return Number.isFinite(value) ? Math.round(value * 100) / 100 : null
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
