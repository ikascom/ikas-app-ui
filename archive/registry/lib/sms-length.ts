/**
 * How many SMS a text is billed as. `TemplateEditor` shows it while the merchant types; no React here, so the
 * server that sends and bills counts with the same rule.
 *
 * An SMS carries 140 bytes. Text made only of the GSM alphabet takes 7 bits a character, so 160 fit; one character
 * outside it (ş, ğ, ı, İ, ç, an emoji, a curly quote) moves the whole text to 16 bits, so 70 fit. A longer text goes
 * out in parts, and 6 bytes of every part say which part it is: 153 or 67 characters are left.
 */

/** GSM 7-bit default alphabet (3GPP TS 23.038). Has ö ü Ö Ü and a capital Ç, but no ç ş ğ ı İ. */
const GSM = new Set("@£$¥èéùìòÇ\nØø\rÅåΔ_ΦΓΛΩΠΨΣΘΞÆæßÉ !\"#¤%&'()*+,-./0123456789:;<=>?¡ABCDEFGHIJKLMNOPQRSTUVWXYZÄÖÑÜ§¿abcdefghijklmnopqrstuvwxyzäöñüà")
/** The alphabet's second page: an escape sign goes before each of these, so they take two places. */
const GSM_WIDE = new Set("\f^{}\\[~]|€")

export type SmsLength = {
  /** `gsm-7` is the long one. One character outside the GSM alphabet makes the whole text `ucs-2`. */
  encoding: "gsm-7" | "ucs-2"
  /** Places the text takes. € and [ ] { } take two in `gsm-7`; an emoji takes two or more in `ucs-2`. */
  units: number
  /** SMS the text is sent and billed as. 0 for an empty text. */
  parts: number
  /** Places in one SMS at this length: 160 or 70 for a single one, 153 or 67 when there are several. */
  perPart: number
  /** Places left before the next SMS starts. */
  left: number
  /** The characters that made the text `ucs-2`, each once, in the order they appear. */
  special: string[]
}

/**
 * Counts the text exactly as it will be sent, so fill the variables first. Assumes the plain GSM alphabet: a
 * provider that uses the Turkish shift tables or swaps Turkish letters for plain ones counts differently.
 */
export function smsLength(text: string): SmsLength {
  // Spreading keeps an emoji's two halves together; they cannot go into different parts, and neither can an escape and its sign.
  const characters = [...text]
  const special = [...new Set(characters.filter((character) => !GSM.has(character) && !GSM_WIDE.has(character)))]
  const plain = special.length === 0
  const sizes = characters.map((character) => (plain ? (GSM_WIDE.has(character) ? 2 : 1) : character.length))
  const units = sizes.reduce((sum, size) => sum + size, 0)
  const single = plain ? 160 : 70
  const encoding = plain ? "gsm-7" : "ucs-2"
  if (units <= single) return { encoding, units, parts: units === 0 ? 0 : 1, perPart: single, left: single - units, special }

  const perPart = plain ? 153 : 67
  let parts = 1
  let used = 0
  for (const size of sizes) {
    if (used + size > perPart) {
      parts += 1
      used = 0
    }
    used += size
  }
  return { encoding, units, parts, perPart, left: perPart - used, special }
}
