/**
 * Text with `{variables}`: `VariableField` edits it, these functions fill it. No React here, so the
 * server that sends the message can fill it with exactly the text the merchant saw.
 */

/** A piece of text that comes from the record, written in the template as `{id}`. */
export type TextVariable = {
  /** Written between the braces: letters, digits and `_`, no spaces. */
  id: string
  /** Name on the button, e.g. "Müşteri adı". */
  label: string
  /** Used when the record has no value, e.g. "değerli müşterimiz". Without it the variable counts as missing. */
  fallback?: string
}

/** One record's values by variable id. An empty value is the same as none. */
export type VariableValues = Record<string, string | undefined>

/** One stretch of a filled template. */
export type FilledPart = {
  /** Plain text, the filled value, the variable's label when it is missing, or the token itself when it is unknown. */
  text: string
  /** Id of the variable this part came from. */
  variable?: string
  /** The record has no value for it and there is no fallback. */
  missing?: boolean
  /** No variable has this id, usually a typo. The recipient would see the braces. */
  unknown?: boolean
}

/** Splits a template so that the tokens land at the odd places. */
export const TEMPLATE_TOKEN = /(\{[^{}\s]+\})/

/** Cuts a template into plain text and filled variables, so the caller can draw the two differently. */
export function fillParts(template: string, variables: TextVariable[], values: VariableValues = {}): FilledPart[] {
  return template
    .split(TEMPLATE_TOKEN)
    .map((part, index): FilledPart => {
      // split() with one group puts the tokens at the odd places.
      if (index % 2 === 0) return { text: part }
      const id = part.slice(1, -1)
      const variable = variables.find((item) => item.id === id)
      if (!variable) return { text: part, variable: id, unknown: true }
      const value = values[id]?.trim()
      if (value) return { text: value, variable: id }
      if (!variable.fallback) return { text: variable.label, variable: id, missing: true }
      // A fallback is a phrase, so at the very start of the text it needs its capital.
      const opens = index === 1 && template.startsWith("{")
      return { text: opens ? variable.fallback.charAt(0).toLocaleUpperCase("tr") + variable.fallback.slice(1) : variable.fallback, variable: id }
    })
    .filter((part) => part.text !== "")
}

/** The finished text, as it is sent or printed. A missing value leaves its place empty; an unknown token stays as written. */
export function fillText(template: string, variables: TextVariable[], values: VariableValues = {}): string {
  return fillParts(template, variables, values)
    .map((part) => (part.missing ? "" : part.text))
    .join("")
}
