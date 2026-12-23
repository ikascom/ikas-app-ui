/**
 * When, to whom and how often a storefront popup or bar shows. `DisplayRules` edits these; no React here, so the
 * storefront script reads the same type and a list rendered on the server can write the same sentence.
 */

/** instant: the page opened. delay: `seconds` later. scroll: `depth` percent down. exit: about to leave. */
export type DisplayTrigger = "instant" | "delay" | "scroll" | "exit"

export type DisplayRulesValue = {
  trigger: DisplayTrigger
  /** For `delay`. Kept while another trigger is chosen, so switching back loses nothing. */
  seconds: number
  /** Percent of the page, for `scroll`. */
  depth: number
  audience: "all" | "new" | "returning"
  frequency: "always" | "daily" | "once"
  device: "all" | "desktop" | "mobile"
}

const who = { all: "Tüm ziyaretçilere", new: "İlk kez gelenlere", returning: "Tekrar gelenlere" }
const where = { all: "", desktop: " bilgisayarda", mobile: " telefonda" }
const often = { always: "her ziyarette", daily: "günde bir kez", once: "yalnız bir kez" }

/** The rules as one sentence a merchant can check at a glance: in the editor, on a list, before publishing. */
export function describeRules({ trigger, seconds, depth, audience, frequency, device }: DisplayRulesValue) {
  const when = {
    instant: "sayfa açılınca",
    delay: `${seconds} saniye sonra`,
    scroll: `sayfanın %${depth} kadarını kaydırınca`,
    // A phone has no pointer that leaves the page; going back is the only sign.
    exit: device === "mobile" ? "geri tuşuna basınca" : "sayfadan çıkmak üzereyken",
  }[trigger]
  return `${who[audience]}${where[device]} ${when}, ${often[frequency]} gösterilir.`
}
