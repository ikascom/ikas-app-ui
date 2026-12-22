/**
 * An e-mail as the merchant writes it, and what to check before it is sent. No React here: `EmailEditor` edits it, and
 * the server that sends it checks it again, fills the variables and turns the blocks into e-mail HTML.
 */
import { buttonLinkProblem, emptyBlockText, type CampaignBlock, type CampaignDesign } from "@/lib/campaign-content"
import { normalizeHex } from "@/lib/store-color"
import { fillParts, fillText, type TextVariable, type VariableValues } from "@/lib/template-text"

export type Email = CampaignDesign & {
  /** Only the merchant sees it. */
  name: string
  /** May hold variables, like every text in `blocks`. */
  subject: string
  /** The line inboxes show next to the subject. */
  preheader: string
  blocks: CampaignBlock[]
}

const plain = (color: string) => normalizeHex(color) ?? color

/** An empty e-mail to start from. */
export const blankEmail: Email = {
  name: "Yeni e-posta",
  subject: "",
  preheader: "",
  blocks: [],
  theme: { background: plain("white"), text: plain("black"), accent: plain("black") },
  radius: 8,
}

/** Longer subjects are cut on most phones. */
export const SUBJECT_MAX = 50

export type EmailCheck = {
  id: "subject" | "content" | "link" | "variables" | "image"
  ok: boolean
  /** Turkish sentence for the merchant. Write your own by `id` for another language. */
  text: string
  /** Stops saving and sending while it is not ok. The others ask for a second look. */
  blocking?: boolean
}

/**
 * What to look at before sending. The subject is measured as it reads for `values`; without them the fallbacks are used.
 * Run it on the server too: an e-mail with an open `blocking` check must not be sent.
 */
export function checkEmail({ subject, preheader, blocks }: Pick<Email, "subject" | "preheader" | "blocks">, variables: TextVariable[], values?: VariableValues): EmailCheck[] {
  const read = fillText(subject, variables, values)
  const length = [...read].length
  // Only variables, and this customer has none of them.
  const blank = subject.trim() !== "" && read.trim() === ""
  const empty = emptyBlockText(blocks)
  const lost = buttonLinkProblem(blocks)
  const unknown = [subject, preheader, ...blocks.map((block) => block.text)].flatMap((text) => fillParts(text, variables)).find((part) => part.unknown)

  const checks: EmailCheck[] = [
    {
      id: "subject",
      ok: read.trim() !== "" && length <= SUBJECT_MAX,
      blocking: read.trim() === "",
      text: blank ? "Bilgisi eksik müşteride konu boş kalıyor, değişkenin yanına yazı ekleyin" : read.trim() === "" ? "Konu boş" : length > SUBJECT_MAX ? `Konu ${length} karakter, telefonda sonu kesilir` : "Konu telefonda tam görünür",
    },
    { id: "content", ok: blocks.length > 0 && !empty, blocking: true, text: blocks.length === 0 ? "E-posta boş, en az bir öğe ekleyin" : (empty ?? "Boş alan yok") },
  ]
  if (blocks.some((block) => block.kind === "button")) checks.push({ id: "link", ok: !lost, blocking: true, text: lost ?? "Butonların hepsi bir yere gidiyor" })
  if (unknown) checks.push({ id: "variables", ok: false, blocking: true, text: `${unknown.text} diye bir değişken yok, müşteri olduğu gibi görür` })
  if (blocks.some((block) => block.kind === "image" && !block.image)) checks.push({ id: "image", ok: false, text: "Görsel seçilmedi, yeri boş kalır" })
  return checks
}
