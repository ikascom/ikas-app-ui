"use client"

import * as React from "react"

import { smsLength, type SmsLength } from "@/lib/sms-length"
import { formatCount } from "@/lib/store-format"
import { fillText, type TextVariable, type VariableValues } from "@/lib/template-text"
import { cn } from "@/lib/utils"
import { Field, FieldError, FieldLabel } from "@/components/ui/field"
import { VariableField, type VariableFieldLabels } from "@/components/ikas/variable-field"

type TemplateEditorLabels = VariableFieldLabels & {
  subject: string
  /** Name of the preview. */
  preview: string
  /** Stands in for a message without text. */
  noText: string
  /** Stands in for an e-mail without a subject. */
  noSubject: string
  /** Under the field: what the length is counted with. */
  sampleNote: string
  /** Length of an SMS, already filled. */
  sms: (length: SmsLength) => string
  /** Added when a character outside the GSM alphabet lowers the limit. Gets those characters, ready to read. */
  shorter: (characters: string[], perPart: number) => string
  characters: (count: number) => string
}

/** Names up to three characters: "ı, ş ve 2 karakter daha". */
const listCharacters = (characters: string[]) => {
  const named = characters.slice(0, 3)
  const more = characters.length - named.length
  if (more > 0) return `${named.join(", ")} ve ${more} karakter daha`
  return named.length > 1 ? `${named.slice(0, -1).join(", ")} ve ${named[named.length - 1]}` : named[0]
}

const defaultLabels: Omit<TemplateEditorLabels, keyof VariableFieldLabels> = {
  subject: "Konu",
  preview: "Mesaj önizlemesi",
  noText: "Yazdıkça mesaj burada görünür.",
  noSubject: "Konu yazılmadı",
  sampleNote: "Uzunluk, değişkenlerin örnek değerleriyle hesaplanır.",
  sms: (length) => `${formatCount(length.units)} karakter · ${formatCount(length.parts)} SMS`,
  shorter: (characters, perPart) => `Metinde ${listCharacters(characters)} olduğu için bir SMS en çok ${perPart} karakter alır.`,
  characters: (count) => `${formatCount(count)} karakter`,
}

/** A space from a word processor changes the limit too, but nobody could see it in the sentence. */
const visible = (character: string) => (/[\p{Z}\p{C}\p{M}]/u.test(character) && character.length === 1 ? `görünmeyen karakter (U+${character.charCodeAt(0).toString(16).toUpperCase().padStart(4, "0")})` : character)

type TemplateEditorProps = Omit<React.ComponentProps<"div">, "children" | "onChange"> & {
  /** Name of the text field, e.g. "Kargoya verildi mesajı". */
  label: string
  /** The template, with variables written as `{id}`. */
  value: string
  onValueChange: (value: string) => void
  /** `sms` counts the messages the text is billed as, `email` shows an e-mail and takes a subject. */
  channel?: "sms" | "email"
  /** Subject template of an e-mail. The field shows when `onSubjectChange` is given. */
  subject?: string
  /** Called with the new subject. It never holds a line break. */
  onSubjectChange?: (subject: string) => void
  /** Variables the text can use, in button order. */
  variables: TextVariable[]
  /** A sample record. The preview and the length are filled with it, and variables it has no value for are named. */
  values: VariableValues
  /** Who the message comes from, shown in the preview. */
  sender: string
  /** Smallest height of the text field in lines. */
  rows?: number
  /** Why the template could not be saved. Shown under the field and tied to it. */
  error?: string
  /** Counts the filled SMS. Pass your own when your provider adds a text to the end or counts Turkish letters differently. */
  countSms?: (text: string) => SmsLength
  /** Draws the filled message instead of the built-in preview, e.g. inside your e-mail layout. */
  renderPreview?: (message: { subject: string; text: string }) => React.ReactNode
  /** Replaces the Turkish texts. Pass only the ones you change. */
  labels?: Partial<TemplateEditorLabels>
}

/**
 * An SMS or e-mail template next to the message a customer would get. Variables go in where the caret is, mistyped
 * ones are named, and an SMS shows how many messages it is billed as.
 */
function TemplateEditor({
  label,
  value,
  onValueChange,
  channel = "sms",
  subject = "",
  onSubjectChange,
  variables,
  values,
  sender,
  rows = 5,
  error,
  countSms = smsLength,
  renderPreview,
  labels: labelsProp,
  className,
  ...props
}: TemplateEditorProps) {
  const labels = { ...defaultLabels, ...labelsProp }
  const id = React.useId()
  const text = fillText(value, variables, values)
  const heading = fillText(subject, variables, values)
  const length = channel === "sms" ? countSms(text) : null
  const empty = text.trim() === ""

  return (
    <div data-slot="template-editor" data-channel={channel} className={cn("@container w-full min-w-0", className)} {...props}>
      <div className="grid gap-6 @2xl:grid-cols-[minmax(0,1fr)_16rem] @4xl:grid-cols-[minmax(0,1fr)_20rem]">
        <div className="flex min-w-0 flex-col gap-5">
          {channel === "email" && onSubjectChange && (
            <Field>
              <FieldLabel htmlFor={`${id}-subject`}>{labels.subject}</FieldLabel>
              <VariableField
                id={`${id}-subject`}
                rows={1}
                value={subject}
                variables={variables}
                values={values}
                labels={labelsProp}
                // A line break in a subject would end the header. Enter is ignored, pasted ones become a space.
                onKeyDown={(event) => {
                  if (event.key === "Enter" && !event.nativeEvent.isComposing) event.preventDefault()
                }}
                onValueChange={(next) => onSubjectChange(next.replace(/\s*[\r\n]+\s*/g, " "))}
              />
            </Field>
          )}
          {/* The error is on the field itself: marking the whole group would turn the merchant's text red. */}
          <Field>
            <FieldLabel htmlFor={id}>{label}</FieldLabel>
            <VariableField
              id={id}
              rows={rows}
              value={value}
              variables={variables}
              values={values}
              labels={labelsProp}
              onValueChange={onValueChange}
              aria-invalid={error ? true : undefined}
              aria-describedby={[error && `${id}-error`, `${id}-length`].filter(Boolean).join(" ")}
            />
            {error && <FieldError id={`${id}-error`}>{error}</FieldError>}
            <div id={`${id}-length`} className="flex flex-col gap-1 text-[13px] text-muted-foreground">
              <div className="flex flex-wrap items-start justify-between gap-x-4 gap-y-1">
                <span className="font-medium text-foreground tabular-nums">{length ? (length.units === 0 ? labels.characters(0) : labels.sms(length)) : labels.characters([...text].length)}</span>
                <span>{labels.sampleNote}</span>
              </div>
              {length && length.special.length > 0 && <span>{labels.shorter(length.special.map(visible), length.perPart)}</span>}
            </div>
          </Field>
        </div>
        <div role="group" aria-label={labels.preview} className="flex min-w-0 flex-col gap-3 self-stretch rounded-xl bg-muted p-3 text-[13px] leading-5 shadow-inset">
          {renderPreview ? (
            renderPreview({ subject: heading, text })
          ) : channel === "sms" ? (
            <>
              <span className="truncate text-center text-xs text-muted-foreground">{sender}</span>
              <p className={cn("mr-4 w-fit max-w-full rounded-xl rounded-bl-sm bg-card px-3 py-2 break-words whitespace-pre-wrap shadow-card", empty && "text-muted-foreground")}>{empty ? labels.noText : text}</p>
            </>
          ) : (
            <div className="flex flex-col gap-3 rounded-lg bg-card p-4 shadow-card">
              <div className="flex min-w-0 flex-col gap-0.5 border-b pb-3">
                <span className={cn("font-semibold break-words", !heading.trim() && "font-normal text-muted-foreground")}>{heading.trim() || labels.noSubject}</span>
                <span className="truncate text-muted-foreground">{sender}</span>
              </div>
              <p className={cn("break-words whitespace-pre-wrap", empty && "text-muted-foreground")}>{empty ? labels.noText : text}</p>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

export { TemplateEditor, type TemplateEditorLabels, type TemplateEditorProps }
