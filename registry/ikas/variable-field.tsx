"use client"

import * as React from "react"
import { PlusIcon, TriangleAlertIcon } from "lucide-react"

import { TEMPLATE_TOKEN, fillParts, type TextVariable, type VariableValues } from "@/lib/template-text"
import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import { InputGroup, InputGroupTextarea } from "@/components/ui/input-group"

type TextControl = HTMLTextAreaElement | HTMLInputElement

/** Goes through the browser's own editing, so undo works and the field's `onChange` runs as if it were typed. */
function edit(field: TextControl, text: string) {
  field.focus()
  if (document.execCommand(text ? "insertText" : "delete", false, text)) return
  field.setRangeText(text, field.selectionStart ?? 0, field.selectionEnd ?? 0, "end")
  field.dispatchEvent(new Event("input", { bubbles: true }))
}

/**
 * Writes `{id}` at the caret of any text field and leaves the caret after it. Adds a space when the
 * token would stick to a word. `VariableField` uses it; call it yourself for a field you draw.
 */
function insertVariable(field: TextControl, id: string) {
  const start = field.selectionStart ?? field.value.length
  const token = `${/[\p{L}\p{N}.,;:!?}]$/u.test(field.value.slice(0, start)) ? " " : ""}{${id}}`
  const left = field.maxLength - (field.value.length - ((field.selectionEnd ?? start) - start))
  // The browser would cut it at the limit, and half a variable is sent as it is.
  if (field.maxLength >= 0 && token.length > left) return
  edit(field, token)
}

type VariableFieldLabels = {
  /** Accessible name of the button row. */
  insert: string
  /** Shown when `values` has nothing for these variables. Gets their labels. */
  missing: (labels: string[]) => string
  /** Shown for tokens that match no variable. Gets the tokens with their braces. */
  unknown: (tokens: string[]) => string
}

const defaultLabels: VariableFieldLabels = {
  insert: "Değişken ekle",
  missing: (labels) => `${labels.join(", ")} bilgisi yok, yeri boş kalır.`,
  unknown: (tokens) => (tokens.length === 1 ? `${tokens[0]} diye bir değişken yok, metinde olduğu gibi kalır.` : `${tokens.join(", ")} değişkenleri yok, metinde olduğu gibi kalır.`),
}

type VariableFieldProps = Omit<React.ComponentProps<"textarea">, "value" | "defaultValue" | "onChange" | "children"> & {
  /** The template, with variables written as `{id}`. */
  value: string
  /** Called with the new template on typing, inserting and deleting. */
  onValueChange: (value: string) => void
  /** Variables the text can use, in button order. */
  variables: TextVariable[]
  /** A sample record. Variables it has no value for are marked in the text and named under the field. */
  values?: VariableValues
  /** Smallest height in lines. The field grows with its text. */
  rows?: number
  /** Replaces the built-in Turkish texts. */
  labels?: Partial<VariableFieldLabels>
}

/**
 * Text with variables. Buttons write a variable where the caret is, variables are highlighted while typing,
 * and empty or mistyped ones are named. `className` goes to the wrapper, other props to the textarea.
 */
function VariableField({
  value,
  onValueChange,
  variables,
  values,
  rows = 3,
  labels: labelsProp,
  className,
  ref,
  placeholder,
  disabled,
  readOnly,
  onFocus,
  onKeyDown,
  "aria-describedby": describedBy,
  ...props
}: VariableFieldProps) {
  const labels = { ...defaultLabels, ...labelsProp }
  const noteId = React.useId()
  const field = React.useRef<HTMLTextAreaElement>(null)
  const visited = React.useRef(false)
  React.useImperativeHandle(ref, () => field.current as HTMLTextAreaElement)

  const parts = fillParts(value, variables, values)
  const missing = values ? variables.filter((variable) => parts.some((part) => part.missing && part.variable === variable.id)) : []
  const unknown = [...new Set(parts.filter((part) => part.unknown).map((part) => part.text))]
  const notes = [unknown.length > 0 && labels.unknown(unknown), missing.length > 0 && labels.missing(missing.map((variable) => variable.label))].filter((note) => note !== false && note !== "")

  function insert(id: string) {
    const node = field.current
    if (!node) return
    // Nobody has put the caret anywhere yet: write at the end, not at the browser's default start.
    if (!visited.current) node.setSelectionRange(value.length, value.length)
    insertVariable(node, id)
  }

  /** Backspace right after a variable removes all of it, so half a token is never sent. */
  function removeWhole(event: React.KeyboardEvent<HTMLTextAreaElement>) {
    const { selectionStart: start, selectionEnd: end } = event.currentTarget
    if (event.key !== "Backspace" || start !== end || readOnly || event.altKey || event.metaKey || event.ctrlKey || event.nativeEvent.isComposing) return
    const token = /\{[^{}\s]+\}$/.exec(value.slice(0, start))
    if (!token) return
    event.preventDefault()
    event.currentTarget.setSelectionRange(start - token[0].length, start)
    edit(event.currentTarget, "")
  }

  // The painted layer and the textarea must wrap at the same places, so they share every text metric.
  const metrics = "px-3 py-2 text-base leading-6 break-words whitespace-pre-wrap md:text-sm md:leading-6"

  return (
    <div data-slot="variable-field" className={cn("flex flex-col gap-2", className)}>
      <InputGroup role={undefined} className="items-stretch">
        <div className="relative">
          {/* Same text underneath: paints the variables without a rich editor, and gives the field its height. */}
          <div aria-hidden className={cn("text-transparent select-none", metrics)} style={{ minHeight: `calc(${rows} * 1.5rem + 1rem)` }}>
            {value.split(TEMPLATE_TOKEN).map((part, index) => {
              if (index % 2 === 0) return part
              const id = part.slice(1, -1)
              const known = variables.some((variable) => variable.id === id) && !missing.some((variable) => variable.id === id)
              return (
                <mark
                  key={index}
                  data-state={known ? "known" : "problem"}
                  className={cn(
                    "rounded-sm box-decoration-clone text-transparent",
                    known ? "bg-info-subtle shadow-[0_0_0_1px_var(--info-border)]" : "bg-warning-subtle shadow-[0_0_0_1px_var(--warning-border)]"
                  )}
                >
                  {part}
                </mark>
              )
            })}
            {value ? "\u200b" : placeholder}
          </div>
          <InputGroupTextarea
            ref={field}
            value={value}
            placeholder={placeholder}
            disabled={disabled}
            readOnly={readOnly}
            aria-describedby={[describedBy, notes.length > 0 && noteId].filter(Boolean).join(" ") || undefined}
            onChange={(event) => onValueChange(event.target.value)}
            onFocus={(event) => {
              visited.current = true
              onFocus?.(event)
            }}
            onKeyDown={(event) => {
              onKeyDown?.(event)
              if (!event.defaultPrevented) removeWhole(event)
            }}
            className={cn("absolute inset-0 size-full overflow-hidden", metrics)}
            {...props}
          />
        </div>
        {!readOnly && variables.length > 0 && (
          <div role="group" aria-label={labels.insert} data-align="block-end" className="flex w-full flex-wrap gap-1 rounded-b-[calc(var(--radius-lg)-1px)] border-t bg-muted/50 p-1.5">
            {variables.map((variable) => (
              // Pressing must not take the caret out of the text it is about to write into.
              <Button key={variable.id} type="button" variant="ghost" size="xs" disabled={disabled} onMouseDown={(event) => event.preventDefault()} onClick={() => insert(variable.id)} className="max-w-full">
                <PlusIcon data-icon="inline-start" />
                <span className="truncate">{variable.label}</span>
              </Button>
            ))}
          </div>
        )}
      </InputGroup>
      <div id={noteId} role="status" className="flex flex-col gap-1 text-[13px] text-warning-subtle-foreground empty:hidden">
        {notes.map((note, index) => (
          <p key={index} className="flex items-start gap-1.5">
            <TriangleAlertIcon aria-hidden className="mt-0.5 size-3.5 shrink-0" />
            <span className="min-w-0 break-words">{note}</span>
          </p>
        ))}
      </div>
    </div>
  )
}

export {
  VariableField,
  insertVariable,
  type VariableFieldLabels,
  type VariableFieldProps,
}
