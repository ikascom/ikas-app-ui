"use client"

import * as React from "react"
import { AlignLeftIcon, CalendarIcon, CheckIcon, ChevronDownIcon, CircleDotIcon, PaperclipIcon, PlusIcon, SplitIcon, SquareCheckIcon, Trash2Icon, TriangleAlertIcon, TypeIcon, Undo2Icon, XIcon, type LucideIcon } from "lucide-react"

import { ANSWER_LIMIT, CHECKED, answerText, askedQuestions, checkAnswers, conditionOf, questionProblem, type AnswerProblem, type FormAnswers, type FormQuestion, type FormQuestionKind, type QuestionProblem } from "@/lib/form-answers"
import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu"
import { Field, FieldDescription, FieldError, FieldLabel, FieldTitle } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Skeleton } from "@/components/ui/skeleton"
import { Switch } from "@/components/ui/switch"
import { Textarea } from "@/components/ui/textarea"
import { Collapse } from "@/components/ikas/collapse"
import { SortableStack, SortableStackGroup, SortableStackHandle, SortableStackItem, SortableStackItemContent } from "@/components/ikas/sortable-stack"

const icons: Record<FormQuestionKind, LucideIcon> = {
  short: TypeIcon,
  long: AlignLeftIcon,
  choice: CircleDotIcon,
  check: SquareCheckIcon,
  date: CalendarIcon,
  file: PaperclipIcon,
}
const allKinds = Object.keys(icons) as FormQuestionKind[]

type FormBuilderLabels = {
  /** Name of the list of questions. */
  list: string
  add: string
  kinds: Record<FormQuestionKind, string>
  /** Text a new question starts with, by kind. */
  newQuestion: Record<FormQuestionKind, string>
  /** Options a new choice question starts with. */
  newOptions: string[]
  /** Stands in for a question without text. */
  unnamed: string
  /** Read out after a question that must be answered. */
  requiredMark: string
  question: string
  help: string
  helpPlaceholder: string
  options: string
  /** Name of an option's field, from 1. */
  option: (number: number) => string
  removeOption: (name: string) => string
  addOption: string
  /** Label of the condition. */
  audience: string
  everyone: string
  /** One condition, in the menu and under the question. */
  condition: (question: string, answer: string) => string
  /** Answer of a ticked box. */
  checked: string
  /** Shown when no question above can carry a condition. */
  noSource: string
  required: string
  remove: string
  problems: Record<QuestionProblem, string>
  removed: (question: string) => string
  /** Questions that lost their condition because of a move or a removal. */
  freed: (questions: string[]) => string
  undo: string
  emptyTitle: string
  /** Name of the live form. */
  preview: string
  previewEmpty: string
  optional: string
  answerProblems: Record<AnswerProblem, string>
  /** Above the answers after a successful try. */
  done: string
}

const defaultLabels: FormBuilderLabels = {
  list: "Form alanları",
  add: "Alan ekle",
  kinds: { short: "Kısa yazı", long: "Uzun yazı", choice: "Seçenekler", check: "Onay kutusu", date: "Tarih", file: "Dosya" },
  newQuestion: { short: "Ne yazılsın?", long: "Notunuz", choice: "Hangisini istersiniz?", check: "Hediye paketi istiyorum", date: "Hangi gün?", file: "Görselinizi ekleyin" },
  newOptions: ["Birinci", "İkinci"],
  unnamed: "Adsız alan",
  requiredMark: "zorunlu",
  question: "Soru",
  help: "Altındaki açıklama",
  helpPlaceholder: "İsteğe bağlı",
  options: "Seçenekler",
  option: (number) => `${number}. seçenek`,
  removeOption: (name) => `${name}: çıkar`,
  addOption: "Seçenek ekle",
  audience: "Kime sorulsun",
  everyone: "Herkese",
  condition: (question, answer) => `“${question}” ${answer} ise`,
  checked: "Evet",
  noSource: "Üstünde seçenekli bir soru olursa cevabına bağlayabilirsiniz.",
  required: "Cevap zorunlu",
  remove: "Alanı kaldır",
  problems: { label: "Sorunun metni yok", options: "En az iki adlı seçenek gerekli", "same-option": "İki seçeneğin adı aynı" },
  removed: (question) => `“${question}” kaldırıldı.`,
  freed: (questions) => `${questions.map((question) => `“${question}”`).join(", ")} artık herkese sorulur.`,
  undo: "Geri al",
  emptyTitle: "Henüz soru yok. İlk alanı ekleyin.",
  preview: "Müşterinin gördüğü form",
  previewEmpty: "Alan ekledikçe form burada oluşur.",
  optional: "(isteğe bağlı)",
  answerProblems: { required: "Bu alan gerekli", option: "Bir seçenek seçin", date: "Geçerli bir tarih seçin", long: "Bu cevap çok uzun" },
  done: "Form tamam. Siparişe yazılacak cevaplar:",
}

type FormBuilderProps = Omit<React.ComponentProps<"div">, "children"> & {
  /** The questions, in the order they are asked. */
  value: FormQuestion[]
  /** Called on every edit, also while a question is unfinished. Check with `questionProblem` before saving. */
  onValueChange: (value: FormQuestion[]) => void
  /** Kinds that can be added. Leave out `file` when your app has nowhere to store uploads. */
  kinds?: FormQuestionKind[]
  /** Button under the live form, as the storefront writes it. */
  submitLabel?: string
  /** The saved form is on its way. */
  loading?: boolean
  /** Replaces the Turkish texts. Pass only the ones you change. */
  labels?: Partial<FormBuilderLabels>
}

/** Ids stay in carts and orders, so one that was used is never given out again. Only called from events. */
const newId = () => `yeni-${Math.random().toString(36).slice(2, 10)}`

const hasAnswers = (question: FormQuestion) => question.kind === "check" || (question.kind === "choice" && (question.options ?? []).some((option) => option.label.trim()))

/**
 * Questions on one side, the working form on the other. One question is open at a time, and its condition is part
 * of it, so asking one more thing needs no rule screen.
 */
function FormBuilder({ value, onValueChange, kinds = allKinds, submitLabel = "Sepete ekle", loading = false, labels: labelsProp, className, ...props }: FormBuilderProps) {
  const labels = { ...defaultLabels, ...labelsProp }
  const id = React.useId()
  const root = React.useRef<HTMLDivElement>(null)
  const added = React.useRef<string | null>(null)
  const [open, setOpen] = React.useState<string | null>(null)
  const [notice, setNotice] = React.useState<{ text: string; before: FormQuestion[]; after: string; focus: string } | null>(null)

  const nameOf = (question: FormQuestion) => question.label.trim() || labels.unnamed
  const update = (questionId: string, patch: Partial<FormQuestion>) => onValueChange(value.map((question) => (question.id === questionId ? { ...question, ...patch } : question)))
  // Undoing would take later edits back too, so the offer ends with the next one.
  const notified = notice && notice.after === JSON.stringify(value) ? notice : null

  /** The pressed button is often gone after its action; the keyboard goes on from what matters next. */
  function focusOn(name: string) {
    requestAnimationFrame(() => root.current?.querySelector<HTMLElement>(`[data-focus="${name}"]`)?.focus())
  }

  /**
   * For moves and removals. A condition can only look back at an answer that exists, so one that cannot hold any
   * more is dropped, and the merchant is told which questions everyone is asked now.
   */
  function restructure(next: FormQuestion[], text = "", focus?: string) {
    const clean = next.map((question) => (question.when && !conditionOf(question, next) ? { ...question, when: null } : question))
    const freed = clean.filter((question, index) => question !== next[index])
    const message = [text, freed.length > 0 && labels.freed(freed.map(nameOf))].filter(Boolean).join(" ")
    setNotice(message ? { text: message, before: value, after: JSON.stringify(clean), focus: focus ?? `open-${freed[0]?.id}` } : null)
    onValueChange(clean)
  }

  function add(kind: FormQuestionKind) {
    const question: FormQuestion = { id: newId(), kind, label: labels.newQuestion[kind] }
    if (kind === "choice") question.options = labels.newOptions.map((label) => ({ id: newId(), label }))
    onValueChange([...value, question])
    setOpen(question.id)
    added.current = question.id
  }

  function remove(question: FormQuestion) {
    restructure(value.filter((item) => item.id !== question.id), labels.removed(nameOf(question)), `open-${question.id}`)
    focusOn("undo")
  }

  function removeOption(question: FormQuestion, at: number) {
    const options = (question.options ?? []).filter((_, index) => index !== at)
    restructure(value.map((item) => (item.id === question.id ? { ...item, options } : item)), "", `option-${question.id}-${at}`)
    focusOn(`option-${question.id}-${Math.min(at, options.length - 1)}`)
  }

  return (
    <div ref={root} data-slot="form-builder" aria-busy={loading || undefined} className={cn("@container w-full min-w-0", className)} {...props}>
      <div className="grid gap-6 @3xl:grid-cols-[minmax(0,1fr)_minmax(0,20rem)] @5xl:grid-cols-[minmax(0,1fr)_23rem]">
        <div className="flex min-w-0 flex-col gap-3">
          {loading ? (
            <div className="flex flex-col gap-2">
              {Array.from({ length: 4 }, (_, index) => (
                <Skeleton key={index} className="h-13 rounded-lg" />
              ))}
            </div>
          ) : (
            <SortableStack
              items={value}
              onItemsChange={(next) => restructure(next)}
              getItemLabel={nameOf}
              label={labels.list}
            >
              {(ordered) =>
                ordered.length === 0 ? (
                  <p className="rounded-lg border border-dashed px-4 py-8 text-center text-sm text-muted-foreground">{labels.emptyTitle}</p>
                ) : (
                  <SortableStackGroup className="flex flex-col gap-2">
                    {ordered.map((question) => {
                      const Icon = icons[question.kind]
                      const expanded = open === question.id
                      const condition = conditionOf(question, ordered)
                      const problem = questionProblem(question)
                      return (
                        <SortableStackItem key={question.id} id={question.id} className={cn("block rounded-lg border bg-card p-0 hover:bg-card", expanded && "border-border-strong")}>
                          <div className="flex items-center gap-1 py-1.5 pr-2 pl-1.5">
                            <SortableStackHandle />
                            <SortableStackItemContent>
                              <button
                                type="button"
                                data-focus={`open-${question.id}`}
                                aria-expanded={expanded}
                                aria-controls={expanded ? `${id}-${question.id}` : undefined}
                                onClick={() => setOpen(expanded ? null : question.id)}
                                className="flex w-full items-center gap-3 rounded-md px-1.5 py-1.5 text-left outline-none focus-visible:ring-3 focus-visible:ring-ring/40"
                              >
                                <Icon role="img" aria-label={labels.kinds[question.kind]} className="size-4 shrink-0 text-icon" />
                                <span className="flex min-w-0 flex-1 flex-col">
                                  <span className="flex min-w-0 gap-1 text-sm font-medium">
                                    <span className="truncate">{nameOf(question)}</span>
                                    {question.required && (
                                      <>
                                        <span aria-hidden className="text-danger-subtle-foreground">
                                          *
                                        </span>
                                        <span className="sr-only">{labels.requiredMark}</span>
                                      </>
                                    )}
                                  </span>
                                  {condition && (
                                    <span className="flex min-w-0 items-start gap-1 text-[13px] text-muted-foreground">
                                      <SplitIcon aria-hidden className="mt-1 size-3 shrink-0" />
                                      <span className="line-clamp-2 min-w-0 break-words">{labels.condition(nameOf(condition.source), answerText(condition.source, condition.is, labels.checked) || labels.unnamed)}</span>
                                    </span>
                                  )}
                                  {/* While the question is open it is being written, so it is not called unfinished yet. */}
                                  {problem && !expanded && (
                                    <span className="flex min-w-0 items-center gap-1 text-[13px] text-warning-subtle-foreground">
                                      <TriangleAlertIcon aria-hidden className="size-3 shrink-0" />
                                      <span className="truncate">{labels.problems[problem]}</span>
                                    </span>
                                  )}
                                </span>
                                <ChevronDownIcon aria-hidden className={cn("size-4 shrink-0 text-icon transition-[rotate] duration-150 motion-reduce:transition-none", expanded && "rotate-180")} />
                              </button>
                            </SortableStackItemContent>
                          </div>
                          <Collapse open={expanded} id={`${id}-${question.id}`}>
                            <QuestionEditor question={question} questions={ordered} labels={labels} nameOf={nameOf} onChange={(patch) => update(question.id, patch)} onRemove={() => remove(question)} onRemoveOption={(at) => removeOption(question, at)} focusOn={focusOn} />
                          </Collapse>
                        </SortableStackItem>
                      )
                    })}
                  </SortableStackGroup>
                )
              }
            </SortableStack>
          )}

          <div className={cn("flex flex-wrap items-center justify-between gap-2 rounded-lg bg-muted py-1.5 pr-1.5 pl-3", !notified && "sr-only")}>
            <p role="status" className="min-w-0 flex-1 basis-48 text-[13px] break-words">
              {notified?.text}
            </p>
            {notified && (
              <Button
                type="button"
                variant="ghost"
                size="xs"
                data-focus="undo"
                onClick={() => {
                  onValueChange(notified.before)
                  setNotice(null)
                  focusOn(notified.focus)
                }}
              >
                <Undo2Icon data-icon="inline-start" />
                {labels.undo}
              </Button>
            )}
          </div>

          {!loading && (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button type="button" variant="outline" data-focus="add" className="self-start">
                  <PlusIcon data-icon="inline-start" />
                  {labels.add}
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent
                align="start"
                className="w-48"
                onCloseAutoFocus={(event) => {
                  if (!added.current) return
                  // Straight to the new question's text, with the sample words selected to type over.
                  event.preventDefault()
                  const field = root.current?.querySelector<HTMLInputElement>(`[data-focus="label-${added.current}"]`)
                  added.current = null
                  field?.focus()
                  field?.select()
                }}
              >
                {kinds.map((kind) => {
                  const Icon = icons[kind]
                  return (
                    <DropdownMenuItem key={kind} onSelect={() => add(kind)}>
                      <Icon />
                      {labels.kinds[kind]}
                    </DropdownMenuItem>
                  )
                })}
              </DropdownMenuContent>
            </DropdownMenu>
          )}
        </div>
        {loading ? <Skeleton className="h-72 rounded-xl" /> : <LiveForm questions={value} submitLabel={submitLabel} labels={labels} />}
      </div>
    </div>
  )
}

type QuestionEditorProps = {
  question: FormQuestion
  questions: FormQuestion[]
  labels: FormBuilderLabels
  nameOf: (question: FormQuestion) => string
  onChange: (patch: Partial<FormQuestion>) => void
  onRemove: () => void
  onRemoveOption: (at: number) => void
  focusOn: (name: string) => void
}

function QuestionEditor({ question, questions, labels, nameOf, onChange, onRemove, onRemoveOption, focusOn }: QuestionEditorProps) {
  const id = React.useId()
  const options = question.options ?? []
  const sources = questions.slice(0, questions.findIndex((item) => item.id === question.id)).filter(hasAnswers)
  const choices = sources.flatMap((source) =>
    (source.kind === "check" ? [{ id: CHECKED, label: labels.checked }] : (source.options ?? []).filter((option) => option.label.trim())).map((answer) => ({
      when: { question: source.id, is: answer.id },
      text: labels.condition(nameOf(source), answer.label),
    }))
  )
  const chosen = question.when ? choices.findIndex(({ when }) => when.question === question.when?.question && when.is === question.when.is) : -1

  return (
    <div className="flex flex-col gap-4 border-t px-4 py-4">
      <div className="grid gap-4 @xl:grid-cols-2">
        <Field>
          <FieldLabel htmlFor={`${id}-label`}>{labels.question}</FieldLabel>
          <Input id={`${id}-label`} data-focus={`label-${question.id}`} value={question.label} onChange={(event) => onChange({ label: event.target.value })} />
        </Field>
        <Field>
          <FieldLabel htmlFor={`${id}-help`}>{labels.help}</FieldLabel>
          <Input id={`${id}-help`} value={question.help ?? ""} placeholder={labels.helpPlaceholder} onChange={(event) => onChange({ help: event.target.value })} />
        </Field>
      </div>
      {question.kind === "choice" && (
        <Field aria-labelledby={`${id}-options`}>
          <FieldTitle id={`${id}-options`}>{labels.options}</FieldTitle>
          <div className="flex flex-col gap-2">
            {options.map((option, at) => (
              <div key={option.id} className="flex items-center gap-1">
                <Input
                  data-focus={`option-${question.id}-${at}`}
                  aria-label={labels.option(at + 1)}
                  value={option.label}
                  onChange={(event) => onChange({ options: options.map((item, index) => (index === at ? { ...item, label: event.target.value } : item)) })}
                />
                <Button type="button" variant="ghost" size="icon-sm" aria-label={labels.removeOption(option.label.trim() || labels.option(at + 1))} disabled={options.length <= 2} onClick={() => onRemoveOption(at)}>
                  <XIcon />
                </Button>
              </div>
            ))}
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="self-start"
              onClick={() => {
                onChange({ options: [...options, { id: newId(), label: "" }] })
                focusOn(`option-${question.id}-${options.length}`)
              }}
            >
              <PlusIcon data-icon="inline-start" />
              {labels.addOption}
            </Button>
          </div>
        </Field>
      )}
      <Field>
        <FieldLabel htmlFor={`${id}-when`}>{labels.audience}</FieldLabel>
        <Select value={chosen < 0 ? "all" : String(chosen)} onValueChange={(next) => onChange({ when: next === "all" ? null : choices[Number(next)].when })}>
          <SelectTrigger id={`${id}-when`} aria-describedby={sources.length === 0 ? `${id}-when-help` : undefined} className="w-full min-w-0">
            <SelectValue />
          </SelectTrigger>
          <SelectContent position="popper">
            <SelectItem value="all">{labels.everyone}</SelectItem>
            {choices.map(({ text }, index) => (
              <SelectItem key={index} value={String(index)}>
                {text}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        {sources.length === 0 && <FieldDescription id={`${id}-when-help`}>{labels.noSource}</FieldDescription>}
      </Field>
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
        <label className="flex items-center gap-2.5 text-sm">
          <Switch checked={question.required ?? false} onCheckedChange={(required) => onChange({ required })} />
          {labels.required}
        </label>
        <Button type="button" variant="ghost" size="sm" color="red" onClick={onRemove}>
          <Trash2Icon data-icon="inline-start" data-anim="wiggle" />
          {labels.remove}
        </Button>
      </div>
    </div>
  )
}

/** The form as the customer gets it. It works, so conditions and required answers can be tried here. */
function LiveForm({ questions, submitLabel, labels }: { questions: FormQuestion[]; submitLabel: string; labels: FormBuilderLabels }) {
  const id = React.useId()
  const root = React.useRef<HTMLDivElement>(null)
  const [answers, setAnswers] = React.useState<FormAnswers>({})
  const [tried, setTried] = React.useState(false)
  const asked = askedQuestions(questions, answers)
  const checked = checkAnswers(questions, answers)
  const complete = Object.keys(checked.problems).length === 0

  function answer(question: FormQuestion, text: string) {
    const next = { ...answers, [question.id]: text }
    const still = askedQuestions(questions, next)
    // A file field that goes away comes back empty, so its answer goes with it. Typed text waits.
    for (const item of questions) if (item.kind === "file" && !still.includes(item)) delete next[item.id]
    setAnswers(next)
    if (complete) setTried(false)
  }

  function submit() {
    setTried(true)
    if (!complete) requestAnimationFrame(() => root.current?.querySelector<HTMLElement>("[data-invalid=true] :is(input, textarea, [role=radio], [role=checkbox])")?.focus())
  }

  return (
    // Not a <form>: the builder often stands inside the app's own one, and forms cannot be nested.
    <div
      ref={root}
      role="form"
      aria-label={labels.preview}
      className="light flex min-w-0 flex-col gap-5 self-start rounded-xl bg-card p-5 text-foreground scheme-light shadow-card @5xl:p-6"
      onKeyDown={(event) => {
        if (event.key !== "Enter" || !(event.target instanceof HTMLInputElement) || event.target.type === "file" || event.nativeEvent.isComposing) return
        event.preventDefault()
        submit()
      }}
    >
      {asked.map((question) => {
        const key = `${id}-${question.id}`
        const text = answers[question.id] ?? ""
        const problem = tried ? checked.problems[question.id] : undefined
        const field = {
          "aria-invalid": problem ? true : undefined,
          "aria-required": question.required || undefined,
          "aria-describedby": [question.help && `${key}-help`, problem && `${key}-problem`].filter(Boolean).join(" ") || undefined,
        }
        const type = { id: key, ...field, maxLength: ANSWER_LIMIT[question.kind] }
        const label = (
          <span className="min-w-0 break-words">
            {question.label.trim() || labels.unnamed}
            {!question.required && question.kind !== "check" && <span className="font-normal text-muted-foreground"> {labels.optional}</span>}
          </span>
        )
        return (
          <Field key={question.id} data-invalid={problem ? true : undefined} className="animate-in duration-200 ease-(--ease-out) fade-in-0 motion-reduce:animate-none">
            {question.kind === "check" ? (
              <label className="flex items-start gap-2.5 text-sm">
                <Checkbox checked={text === CHECKED} onCheckedChange={(on) => answer(question, on === true ? CHECKED : "")} className="mt-0.5" {...field} />
                {label}
              </label>
            ) : question.kind === "choice" ? (
              <FieldTitle id={key}>{label}</FieldTitle>
            ) : (
              <FieldLabel htmlFor={key}>{label}</FieldLabel>
            )}
            {question.kind === "short" && <Input value={text} onChange={(event) => answer(question, event.target.value)} {...type} />}
            {question.kind === "long" && <Textarea value={text} onChange={(event) => answer(question, event.target.value)} {...type} />}
            {question.kind === "date" && <Input id={key} type="date" value={text} onChange={(event) => answer(question, event.target.value)} {...field} />}
            {question.kind === "file" && <Input id={key} type="file" onChange={(event) => answer(question, event.target.files?.[0]?.name ?? "")} {...field} />}
            {question.kind === "choice" && (
              <RadioGroup aria-labelledby={key} value={text} onValueChange={(next) => answer(question, next)} {...field}>
                {(question.options ?? [])
                  .filter((option) => option.label.trim())
                  .map((option) => (
                    <label key={option.id} className="flex items-start gap-2.5 text-sm">
                      <RadioGroupItem value={option.id} className="mt-0.5" />
                      <span className="min-w-0 break-words">{option.label}</span>
                    </label>
                  ))}
              </RadioGroup>
            )}
            {question.help && <FieldDescription id={`${key}-help`}>{question.help}</FieldDescription>}
            {problem && <FieldError id={`${key}-problem`}>{labels.answerProblems[problem]}</FieldError>}
          </Field>
        )
      })}
      {questions.length === 0 && <p className="py-8 text-center text-sm text-muted-foreground">{labels.previewEmpty}</p>}
      <Button type="button" disabled={questions.length === 0} onClick={submit}>
        <span className="truncate">{submitLabel}</span>
      </Button>
      <div role="status" className="flex flex-col gap-2 text-[13px] empty:hidden">
        {tried && complete && questions.length > 0 && (
          <>
            <p className="flex items-start gap-1.5 font-medium">
              <CheckIcon aria-hidden className="mt-0.5 size-3.5 shrink-0 text-success-subtle-foreground" />
              {labels.done}
            </p>
            <dl className="flex flex-col gap-1">
              {asked
                .filter((question) => checked.answers[question.id])
                .map((question) => (
                  <div key={question.id} className="flex flex-wrap gap-x-1.5">
                    <dt className="text-muted-foreground">{question.label}</dt>
                    <dd className="min-w-0 break-words">{answerText(question, checked.answers[question.id], labels.checked)}</dd>
                  </div>
                ))}
            </dl>
          </>
        )}
      </div>
    </div>
  )
}

export { FormBuilder, type FormBuilderLabels, type FormBuilderProps }
