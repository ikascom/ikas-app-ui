import { formatCount } from "@/lib/store-format"

/**
 * Conditions joined with "and" / "or". `RuleBuilder` edits them; no React here, so the server that applies the
 * rule gives the same answer the merchant saw while building it.
 */

/** Something a condition can look at: an amount or one choice from a list. */
export type RuleField = { id: string; label: string } & (
  | {
      type: "number"
      /** Sign in front of the number: "₺". */
      prefix?: string
      /** Word after the number: "adet", "gün". */
      unit?: string
      /** Value a new condition starts with. */
      start?: number
    }
  | { type: "choice"; options: { value: string; label: string }[] }
)

/** `min`: at least. `max`: at most. `is` / `not`: for a choice. */
export type RuleOperator = "min" | "max" | "is" | "not"

export type RuleCondition = {
  id: string
  kind: "condition"
  /** Id of a `RuleField`. */
  field: string
  operator: RuleOperator
  /** A number with a point for its decimals ("499.9"), or the option's `value`. Empty while the merchant has not filled it in. */
  value: string
}

export type RuleGroup = {
  id: string
  kind: "group"
  /** `all`: every item has to hold. `any`: one is enough. */
  join: "all" | "any"
  items: (RuleCondition | RuleGroup)[]
}

/** The record a rule is checked against: field id → value. A choice holds the option's `value`. */
export type RuleRecord = Record<string, string | number | null | undefined>

/** A missing value reaches no amount and is none of the choices, so only `not` holds for it. An unfinished condition never holds. */
export function testCondition({ field, operator, value }: RuleCondition, record: RuleRecord): boolean {
  if (value === "") return false
  const actual = record[field]
  if (operator === "is") return actual != null && String(actual) === value
  if (operator === "not") return actual == null || String(actual) !== value
  if (actual == null || actual === "") return false
  return operator === "min" ? Number(actual) >= Number(value) : Number(actual) <= Number(value)
}

/** No condition anywhere in it. */
export const isEmptyRule = (rule: RuleCondition | RuleGroup): boolean => rule.kind === "group" && rule.items.every(isEmptyRule)

/** Does the record fit? A rule without conditions lets everything through; an empty group inside a rule says nothing and is left out. */
export function testRule(rule: RuleCondition | RuleGroup, record: RuleRecord): boolean {
  if (rule.kind === "condition") return testCondition(rule, record)
  const items = rule.items.filter((item) => !isEmptyRule(item))
  if (items.length === 0) return true
  return rule.join === "all" ? items.every((item) => testRule(item, record)) : items.some((item) => testRule(item, record))
}

/** What is wrong with one condition: its field or option is no longer offered, or it has no value. Null when nothing is. */
export function conditionProblem({ field: id, operator, value }: RuleCondition, fields: RuleField[]): "field" | "value" | null {
  const field = fields.find((item) => item.id === id)
  if (!field) return "field"
  if (field.type === "choice") return (operator === "is" || operator === "not") && field.options.some((option) => option.value === value) ? null : "value"
  return (operator === "min" || operator === "max") && /^\d+(\.\d+)?$/.test(value) ? null : "value"
}

/**
 * False while a condition is unfinished or points at something you no longer offer, or a group inside the rule is
 * empty. A rule without any condition is complete. Check it before saving, on the server too.
 */
export const isCompleteRule = (rule: RuleCondition | RuleGroup, fields: RuleField[]): boolean =>
  rule.kind === "condition" ? conditionProblem(rule, fields) === null : rule.items.every((item) => (item.kind === "condition" || item.items.length > 0) && isCompleteRule(item, fields))

/** The words of the sentence. Replace them for another language. */
export type RuleWords = {
  min: (field: string, value: string) => string
  max: (field: string, value: string) => string
  is: (field: string, value: string) => string
  not: (field: string, value: string) => string
  /** Between the items of an `all` group. */
  all: string
  any: string
  /** In place of a value that is not filled in yet. */
  missing: string
}

export const ruleWords: RuleWords = {
  min: (field, value) => `${field} en az ${value}`,
  max: (field, value) => `${field} en çok ${value}`,
  is: (field, value) => `${field}: ${value}`,
  not: (field, value) => `${field}: ${value} değil`,
  all: "ve",
  any: "veya",
  missing: "?",
}

const cents = new Intl.NumberFormat("tr-TR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })

/** A value as the merchant reads it: "₺1.500", "₺499,90", "3 adet", "Kart". Empty when there is none. */
export function ruleValueText(field: RuleField, value: string | number | null | undefined): string {
  if (value == null || value === "") return ""
  if (field.type === "choice") return field.options.find((option) => option.value === String(value))?.label ?? ""
  const number = Number(value)
  // Behind a sign it is money, and money has two decimals or none.
  const text = !Number.isFinite(number) ? value : field.prefix && !Number.isInteger(number) ? cents.format(number) : formatCount(number)
  return `${field.prefix ?? ""}${text}${field.unit ? ` ${field.unit}` : ""}`
}

/** A stretch of the sentence. `join` is set on the "and" / "or" words: the id of the group they belong to. */
export type RulePart = { text: string; join?: string }

/** The sentence in pieces, so the joining words can be drawn differently from the conditions. */
export function ruleParts(rule: RuleCondition | RuleGroup, fields: RuleField[], words: RuleWords = ruleWords): RulePart[] {
  if (rule.kind === "condition") {
    const field = fields.find((item) => item.id === rule.field)
    return [{ text: words[rule.operator](field?.label ?? words.missing, (field && ruleValueText(field, rule.value)) || words.missing) }]
  }
  return rule.items
    .filter((item) => !isEmptyRule(item))
    .flatMap((item, index) => {
      const inner = ruleParts(item, fields, words)
      const parts = item.kind === "group" && item.items.length > 1 ? [{ text: "(" }, ...inner, { text: ")" }] : inner
      return index === 0 ? parts : [{ text: words[rule.join], join: rule.id }, ...parts]
    })
}

/** The whole rule as a sentence: "Sepet tutarı en az ₺500 ve (Şehir: İstanbul veya Şehir: Ankara)". Empty for an empty rule. */
export const describeRule = (rule: RuleCondition | RuleGroup, fields: RuleField[], words: RuleWords = ruleWords): string =>
  ruleParts(rule, fields, words)
    .map((part) => (part.join ? ` ${part.text} ` : part.text))
    .join("")
