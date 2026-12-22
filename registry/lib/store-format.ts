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
