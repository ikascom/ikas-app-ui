"use client"

import * as React from "react"
import { ArrowLeftRightIcon, CheckIcon, MinusIcon, PlusIcon, XIcon } from "lucide-react"

import { conditionProblem, describeRule, ruleParts, ruleValueText, ruleWords, testCondition, testRule, type RuleCondition, type RuleField, type RuleGroup, type RuleOperator, type RuleRecord, type RuleWords } from "@/lib/rule-logic"
import { formatCount } from "@/lib/store-format"
import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { AnimatedNumber } from "@/components/ikas/animated-number"
import { SwapText } from "@/components/ikas/swap-text"

type RuleJoin = RuleGroup["join"]

type RuleBuilderLabels = {
  /** On the switch between two conditions: the joining word, and what it means. */
  joins: Record<RuleJoin, { word: string; meaning: string }>
  /** Name of the switch: what it says now, and what pressing it makes of it. */
  switchJoin: (now: { word: string; meaning: string }, next: { word: string; meaning: string }) => string
  addCondition: string
  addGroup: string
  removeCondition: string
  /** Names of the three parts of a condition. */
  field: string
  operator: string
  value: string
  operators: Record<RuleOperator, string>
  /** On a condition whose field or option you no longer offer. */
  chooseField: string
  chooseValue: string
  /** Next to an empty number. */
  valueMissing: string
  /** How `record` did on a condition. */
  met: string
  unmet: string
  /** The sentence under the conditions. `rule` is the rule in words. */
  summary: (rule: React.ReactNode) => React.ReactNode
  /** In its place while there is no condition. */
  noConditions: string
  /** How many of `samples` fit. `matching` is a number that rolls when it changes. */
  matches: (matching: React.ReactNode, total: number) => React.ReactNode
  /** The words that sentence is made of. */
  words: RuleWords
}

const defaultLabels: RuleBuilderLabels = {
  joins: { all: { word: "VE", meaning: "hepsi uymalı" }, any: { word: "VEYA", meaning: "biri yeter" } },
  switchJoin: (now, next) => `${now.word}, ${now.meaning}. ${next.word} yap, ${next.meaning}`,
  addCondition: "Koşul ekle",
  addGroup: "Grup ekle",
  removeCondition: "Bu koşulu çıkar",
  field: "Alan",
  operator: "Karşılaştırma",
  value: "Değer",
  operators: { min: "en az", max: "en çok", is: "şu olsun", not: "şu olmasın" },
  chooseField: "Alan seçin",
  chooseValue: "Değer seçin",
  valueMissing: "Bir sayı girin",
  met: "Uyuyor",
  unmet: "Uymuyor",
  summary: (rule) => <>{rule}.</>,
  noConditions: "Koşul yok, hepsi uyar.",
  matches: (matching, total) => (
    <>
      Son {formatCount(total)} kayıttan {matching} tanesi uyuyor
    </>
  ),
  words: ruleWords,
}

type RuleBuilderProps = Omit<React.ComponentProps<"div">, "children" | "defaultValue"> & {
  /** What a condition can look at. */
  fields: RuleField[]
  /** The rule. An empty `items` lets everything through. */
  value: RuleGroup
  /** Called on every edit, also while a condition is still unfinished. Check `isCompleteRule` before saving. */
  onValueChange: (value: RuleGroup) => void
  /** Your latest records. Adds "how many of them fit" under the conditions. */
  samples?: RuleRecord[]
  /** One record: every condition then shows whether it holds for it and what the record has. */
  record?: RuleRecord | null
  /** How deep groups can sit inside groups. One level is as deep as most people can read; 0 takes "Grup ekle" away. */
  maxDepth?: number
  /** Replaces the Turkish texts. Pass only the ones you change. */
  labels?: Partial<RuleBuilderLabels>
}

const operatorsOf: Record<RuleField["type"], RuleOperator[]> = { number: ["min", "max"], choice: ["is", "not"] }
/** More dots than this are a pattern, not a count. */
const MAX_DOTS = 30
/** ms between two marks that change one after another, and the most the last one waits. */
const STAGGER = 25
const MAX_DELAY = 150

const firstCondition = (rule: RuleCondition | RuleGroup): string => (rule.kind === "group" && rule.items.length > 0 ? firstCondition(rule.items[0]) : rule.id)
const otherJoin = (join: RuleJoin): RuleJoin => (join === "all" ? "any" : "all")
const stagger = (index: number) => ({ transitionDelay: `${Math.min(MAX_DELAY, index * STAGGER)}ms` })

function startCondition(id: string, field: RuleField): RuleCondition {
  return field.type === "number"
    ? { id, kind: "condition", field: field.id, operator: "min", value: String(field.start ?? 1) }
    : { id, kind: "condition", field: field.id, operator: "is", value: field.options[0]?.value ?? "" }
}

/** Only called from events. */
const newId = () => `yeni-${Math.random().toString(36).slice(2, 10)}`

/**
 * A typed or pasted amount as a plain number with at most two decimals. A comma starts the decimals. So does a point,
 * unless three digits follow it: "1.500" is one thousand five hundred, "499.90" comes from another keyboard.
 */
function parseAmount(text: string) {
  const clean = text.replace(/[^\d.,]/g, "")
  const [comma, point] = [clean.lastIndexOf(","), clean.lastIndexOf(".")]
  const single = (sign: string) => clean.indexOf(sign) === clean.lastIndexOf(sign)
  let at = -1
  if (comma >= 0 && point >= 0) at = Math.max(comma, point)
  else if (comma >= 0) at = single(",") ? comma : -1
  else if (point >= 0 && single(".") && (clean.length - point !== 4 || Number(clean.slice(0, point)) === 0)) at = point
  const whole = (at < 0 ? clean : clean.slice(0, at)).replace(/\D/g, "").replace(/^0+(?=\d)/, "").slice(0, 9)
  const decimals = at < 0 ? "" : clean.slice(at + 1).replace(/\D/g, "").slice(0, 2).replace(/0+$/, "")
  return whole || decimals ? `${whole || 0}${decimals && `.${decimals}`}` : ""
}

/** What every row needs, whatever its depth. */
type Shared = {
  fields: RuleField[]
  record: RuleRecord | null
  maxDepth: number
  labels: RuleBuilderLabels
  /** Where the focus goes once the edit is on screen: a `data-focus` name. */
  focusAfter: (target: string) => void
  /** Read out by screen readers. */
  announce: (text: string) => void
}

/**
 * Conditions as sentences on a rail, one line each. VE / VEYA sits on the rail between two lines, says what it
 * means and is itself the switch: a solid rail needs all of its conditions, a dashed one needs any of them.
 */
function RuleBuilder({ fields, value, onValueChange, samples, record = null, maxDepth = 1, labels: labelsProp, className, ...props }: RuleBuilderProps) {
  const labels = { ...defaultLabels, ...labelsProp }
  const root = React.useRef<HTMLDivElement>(null)
  const focusNext = React.useRef<string | null>(null)
  const [notice, setNotice] = React.useState("")
  const matching = samples?.filter((sample) => testRule(value, sample)).length ?? 0

  React.useEffect(() => {
    if (!focusNext.current) return
    const target = root.current?.querySelector<HTMLElement>(`[data-focus="${CSS.escape(focusNext.current)}"]`)
    focusNext.current = null
    target?.focus()
  }, [value])

  const shared: Shared = {
    fields,
    record,
    maxDepth,
    labels,
    focusAfter(target) {
      focusNext.current = target
    },
    announce: setNotice,
  }

  return (
    <div ref={root} data-slot="rule-builder" className={cn("flex w-full min-w-0 flex-col gap-4", className)} {...props}>
      <Group group={value} depth={0} shared={shared} onChange={(next) => onValueChange(next ?? { ...value, items: [] })} />
      <div className="flex flex-wrap items-end justify-between gap-x-8 gap-y-3 border-t pt-4 text-[13px]">
        <p className="max-w-prose min-w-0 flex-1 basis-60 text-muted-foreground">
          {value.items.length === 0
            ? labels.noConditions
            : labels.summary(
                ruleParts(value, fields, labels.words).map((part, index) =>
                  part.join ? (
                    // Only the joining word moves, so the eye finds what the switch changed.
                    <React.Fragment key={index}>
                      {" "}
                      <SwapText className="font-medium text-foreground">{part.text}</SwapText>{" "}
                    </React.Fragment>
                  ) : (
                    <React.Fragment key={index}>{part.text}</React.Fragment>
                  )
                )
              )}
        </p>
        {samples && samples.length > 0 && (
          <div aria-hidden className="flex flex-col gap-1.5 sm:items-end">
            {samples.length <= MAX_DOTS && (
              <span className="flex flex-wrap gap-1">
                {samples.map((sample, index) => (
                  <span key={index} style={stagger(index)} className={cn("size-2 rounded-full transition-[background-color] duration-150", testRule(value, sample) ? "bg-success" : "bg-foreground/15")} />
                ))}
              </span>
            )}
            <span className="tabular-nums">{labels.matches(<AnimatedNumber value={matching} className="align-bottom" />, samples.length)}</span>
          </div>
        )}
      </div>
      <span role="status" className="sr-only">
        {notice} {samples && samples.length > 0 && labels.matches(formatCount(matching), samples.length)}
      </span>
    </div>
  )
}

type GroupProps = { group: RuleGroup; depth: number; shared: Shared; onChange: (group: RuleGroup | null) => void }

function Group({ group, depth, shared, onChange }: GroupProps) {
  const { fields, maxDepth, labels, focusAfter, announce } = shared
  /** The switch is pointed at or focused: the whole rail it governs answers. */
  const [hot, setHot] = React.useState(false)
  const empty = group.items.length === 0
  const joined = group.items.length > 1
  const addName = `add-${group.id}`
  // One condition has nothing to join, so its rail makes no promise about "or".
  const join: RuleJoin = joined ? group.join : "all"

  function add(item: RuleCondition | RuleGroup) {
    focusAfter(`field-${firstCondition(item)}`)
    onChange({ ...group, items: [...group.items, item] })
  }

  function addCondition() {
    const used = group.items.flatMap((item) => (item.kind === "condition" ? [item.field] : []))
    add(startCondition(newId(), fields.find((field) => !used.includes(field.id)) ?? fields[0]))
  }

  function addGroup() {
    // The other way round: "and" inside "and" would say nothing new.
    add({ id: newId(), kind: "group", join: otherJoin(group.join), items: [startCondition(newId(), fields[0]), startCondition(newId(), fields[1] ?? fields[0])] })
  }

  function remove(index: number) {
    const items = group.items.filter((_, at) => at !== index)
    const neighbour = items[Math.min(index, items.length - 1)]
    focusAfter(neighbour ? `remove-${firstCondition(neighbour)}` : addName)
    // An inner group with nothing left is noise; the outer one stays so there is somewhere to add.
    onChange(items.length === 0 && depth > 0 ? null : { ...group, items })
  }

  const replace = (index: number, item: RuleCondition | RuleGroup) => onChange({ ...group, items: group.items.map((old, at) => (at === index ? item : old)) })

  return (
    <div
      role="group"
      aria-label={joined ? labels.joins[group.join].meaning : undefined}
      data-join={join}
      className={cn("relative flex min-w-0 flex-col pl-11", depth > 0 && "rounded-xl bg-foreground/[0.035] py-2 pr-2")}
    >
      {!empty && <Rail join={join} hot={hot} className={depth > 0 ? "top-7 bottom-6" : "top-5 bottom-4"} />}
      {group.items.map((item, index) => (
        <React.Fragment key={item.id}>
          {index > 0 && (
            <JoinSwitch
              join={group.join}
              labels={labels}
              onHotChange={setHot}
              onSwitch={() => {
                const next = otherJoin(group.join)
                announce(`${labels.joins[next].word}, ${labels.joins[next].meaning}.`)
                onChange({ ...group, join: next })
              }}
            />
          )}
          <div className="relative">
            <span
              aria-hidden
              style={stagger(index)}
              className={cn(
                "absolute top-[17px] -left-[27px] size-[9px] rounded-full transition-[background-color,box-shadow] duration-150",
                // Filled: a link that has to hold. Open: one of several ways in.
                join === "all" ? "bg-icon shadow-[0_0_0_2px_var(--icon)]" : "bg-card shadow-[0_0_0_2px_var(--info)]",
                join === "all" && "scale-75"
              )}
            />
            {item.kind === "condition" ? (
              <ConditionRow condition={item} shared={shared} onChange={(next) => replace(index, next)} onRemove={() => remove(index)} />
            ) : (
              <Group group={item} depth={depth + 1} shared={shared} onChange={(next) => (next ? replace(index, next) : remove(index))} />
            )}
          </div>
        </React.Fragment>
      ))}
      <div className={cn("relative flex h-8 items-center gap-1", empty ? "-ml-11" : "mt-2.5")}>
        <Button type="button" variant="ghost" size="xs" className="group/add text-muted-foreground hover:text-foreground" data-focus={addName} disabled={fields.length === 0} onClick={addCondition}>
          {empty ? (
            <PlusIcon data-icon="inline-start" />
          ) : (
            // The end of the rail, and part of the same button.
            <span aria-hidden className="absolute top-0.5 -left-[34px] flex size-6 items-center justify-center rounded-full bg-card text-icon shadow-raised after:absolute after:-inset-1.5 group-hover/add:text-foreground group-hover/add:shadow-raised-hover">
              <PlusIcon />
            </span>
          )}
          {labels.addCondition}
        </Button>
        {depth < maxDepth && !empty && (
          <Button type="button" variant="ghost" size="xs" className="text-muted-foreground hover:text-foreground" onClick={addGroup}>
            {labels.addGroup}
          </Button>
        )}
      </div>
    </div>
  )
}

const wipe = "absolute inset-y-0 left-1/2 -translate-x-1/2 transition-[clip-path,opacity] duration-220 ease-(--ease-out) motion-reduce:transition-opacity motion-reduce:duration-150 motion-reduce:[clip-path:none]!"

/**
 * The line that holds a group together. Both looks are always there and share one moving edge: a switch wipes the
 * new one down over every condition it touches, and turns back from wherever it is when pressed again.
 */
function Rail({ join, hot, className }: { join: RuleJoin; hot: boolean; className?: string }) {
  const all = join === "all"
  return (
    <span aria-hidden className={cn("pointer-events-none absolute left-[21.5px] w-0", className)}>
      <span className={cn("absolute inset-y-0 left-1/2 w-2 -translate-x-1/2 rounded-full transition-[background-color] duration-150", hot ? (all ? "bg-foreground/10" : "bg-info/15") : "bg-transparent")} />
      <span className={cn(wipe, "w-[1.5px] bg-icon", !all && "motion-reduce:opacity-0")} style={{ clipPath: all ? "inset(0 0 0% 0)" : "inset(0 0 100% 0)" }} />
      <span className={cn(wipe, "border-l-[1.5px] border-dashed border-info", all && "motion-reduce:opacity-0")} style={{ clipPath: all ? "inset(100% 0 0 0)" : "inset(0% 0 0 0)" }} />
    </span>
  )
}

type JoinSwitchProps = { join: RuleJoin; labels: RuleBuilderLabels; onSwitch: () => void; onHotChange: (hot: boolean) => void }

function JoinSwitch({ join, labels, onSwitch, onHotChange }: JoinSwitchProps) {
  const { joins } = labels
  // Taken away while pointed at (its condition was removed): the rail must not stay lit.
  const leave = React.useRef(onHotChange)
  React.useEffect(() => () => leave.current(false), [])

  return (
    <button
      type="button"
      data-join-switch
      aria-label={labels.switchJoin(joins[join], joins[otherJoin(join)])}
      onClick={onSwitch}
      // A held Enter would flicker between the two.
      onKeyDown={(event) => event.repeat && (event.key === "Enter" || event.key === " ") && event.preventDefault()}
      onPointerEnter={(event) => event.pointerType === "mouse" && onHotChange(true)}
      onPointerLeave={() => onHotChange(false)}
      onFocus={(event) => event.currentTarget.matches(":focus-visible") && onHotChange(true)}
      onBlur={() => onHotChange(false)}
      className="group/join relative z-10 my-1 -ml-[43px] flex h-7 w-fit items-center gap-1.5 rounded-full pr-2.5 text-xs text-muted-foreground transition-[background-color,color,scale] duration-150 outline-none hover:bg-muted hover:text-foreground focus-visible:bg-muted focus-visible:text-foreground focus-visible:ring-3 focus-visible:ring-ring/40 active:scale-[0.97] motion-reduce:active:scale-100"
    >
      {/* Centred on the rail, whatever its width. */}
      <span className="flex w-11 shrink-0 justify-center">
        <TwoWay
          on={join === "any"}
          off={joins.all.word}
          onLabel={joins.any.word}
          className={cn(
            "h-5 items-center rounded-full text-[10px] font-semibold *:px-2",
            join === "all" ? "bg-primary text-primary-foreground shadow-[inset_0_0_0_1px_var(--primary)]" : "bg-info-subtle text-info-subtle-foreground shadow-[inset_0_0_0_1px_var(--info)]"
          )}
        />
      </span>
      <TwoWay on={join === "any"} off={joins.all.meaning} onLabel={joins.any.meaning} />
      <ArrowLeftRightIcon aria-hidden className="size-3 text-icon group-hover/join:text-foreground" />
    </button>
  )
}

/**
 * Two labels in one place. Both stay mounted and only transitions move them, so a second press turns them back from
 * where they are; nothing queues. Timing after microinteractions.dev/text-swap, a little shorter.
 */
function TwoWay({ on, off, onLabel, className }: { on: boolean; off: string; onLabel: string; className?: string }) {
  const first = React.useRef<HTMLSpanElement>(null)
  const second = React.useRef<HTMLSpanElement>(null)
  const [widths, setWidths] = React.useState<[number, number] | null>(null)

  // Widths can only be animated between numbers. Until they are known the wider label sets the size.
  React.useLayoutEffect(() => {
    const [a, b] = [first.current, second.current]
    if (!a || !b) return
    const measure = () => setWidths((now) => (now && now[0] === a.offsetWidth && now[1] === b.offsetWidth ? now : [a.offsetWidth, b.offsetWidth]))
    const observer = new ResizeObserver(measure)
    observer.observe(a)
    observer.observe(b)
    return () => observer.disconnect()
  }, [])

  const label = "[grid-area:1/1] w-max justify-self-center whitespace-nowrap transition-[translate,opacity,filter] duration-180 ease-(--ease-out) motion-reduce:translate-y-0! motion-reduce:blur-none! motion-reduce:transition-opacity motion-reduce:duration-150"

  return (
    <span
      aria-hidden
      className={cn("inline-grid grid-cols-[minmax(0,1fr)] overflow-hidden transition-[width,background-color,color,box-shadow] duration-180 ease-(--ease-out) motion-reduce:transition-[background-color,color,box-shadow]", className)}
      // Ceil: a rounded-down width would cut the last letter.
      style={widths ? { width: Math.ceil(widths[on ? 1 : 0]) + 1 } : undefined}
    >
      <span ref={first} className={cn(label, on && "-translate-y-full opacity-0 blur-[2px]")}>
        {off}
      </span>
      <span ref={second} className={cn(label, !on && "translate-y-full opacity-0 blur-[2px]")}>
        {onLabel}
      </span>
    </span>
  )
}

type ConditionRowProps = { condition: RuleCondition; shared: Shared; onChange: (condition: RuleCondition) => void; onRemove: () => void }

function ConditionRow({ condition, shared, onChange, onRemove }: ConditionRowProps) {
  const { fields, record, labels } = shared
  const errorId = React.useId()
  const field = fields.find((item) => item.id === condition.field)
  const problem = conditionProblem(condition, fields)
  const met = record && field ? testCondition(condition, record) : null

  return (
    <div
      role="group"
      aria-label={describeRule(condition, fields, labels.words)}
      className={cn("group/row relative flex min-h-10.5 flex-wrap items-center gap-x-0.5 rounded-lg bg-card py-1 pr-9 pl-2 shadow-card transition-shadow duration-150", met && "shadow-[0_0_0_1.5px_var(--success)]!")}
    >
      <Word
        strong
        label={labels.field}
        placeholder={labels.chooseField}
        focusName={`field-${condition.id}`}
        value={field?.id ?? ""}
        options={fields.map(({ id, label }) => ({ value: id, label }))}
        onChange={(id) => {
          const next = fields.find((item) => item.id === id)
          if (next) onChange(startCondition(condition.id, next))
        }}
      />
      {field && (
        <Word
          label={labels.operator}
          value={condition.operator}
          options={operatorsOf[field.type].map((operator) => ({ value: operator, label: labels.operators[operator] }))}
          onChange={(operator) => onChange({ ...condition, operator: operator as RuleOperator })}
        />
      )}
      {field?.type === "number" && (
        <label
          className={cn(
            "ml-1 flex h-7 cursor-text items-center gap-1 rounded-md bg-muted px-2.5 text-base font-medium tabular-nums focus-within:bg-card focus-within:shadow-[0_0_0_2px_var(--ring)] hover:bg-foreground/[0.07] md:text-sm",
            problem && "shadow-[0_0_0_1.5px_var(--danger)]"
          )}
        >
          {field.prefix && <span className="font-normal text-muted-foreground">{field.prefix}</span>}
          <AmountInput
            label={labels.value}
            errorId={problem ? errorId : undefined}
            money={Boolean(field.prefix)}
            value={condition.value}
            onChange={(value) => onChange({ ...condition, value })}
          />
          {field.unit && <span className="font-normal text-muted-foreground">{field.unit}</span>}
        </label>
      )}
      {field?.type === "choice" && <Word filled label={labels.value} placeholder={labels.chooseValue} value={problem ? "" : condition.value} options={field.options} onChange={(value) => onChange({ ...condition, value })} />}
      {field?.type === "number" && problem && (
        <span id={errorId} className="ml-2 text-[13px] text-danger-subtle-foreground">
          {labels.valueMissing}
        </span>
      )}
      {met !== null && field && record && (
        <span className={cn("ml-2 flex items-center gap-1 text-[13px]", met ? "text-success-subtle-foreground" : "text-muted-foreground")}>
          {met ? <CheckIcon aria-label={labels.met} className="size-3.5" /> : <XIcon aria-label={labels.unmet} className="size-3.5" />}
          {ruleValueText(field, record[field.id])}
        </span>
      )}
      {/* Quiet until the row is in use; always there on touch screens and for the keyboard. */}
      <Button
        type="button"
        variant="ghost"
        size="icon-xs"
        aria-label={labels.removeCondition}
        data-focus={`remove-${condition.id}`}
        onClick={onRemove}
        className="absolute top-1.5 right-1.5 text-icon transition-opacity duration-100 group-focus-within/row:opacity-100 group-hover/row:opacity-100 [@media(hover:hover)]:opacity-0"
      >
        <MinusIcon />
      </Button>
    </div>
  )
}

type AmountInputProps = { label: string; errorId?: string; /** Two decimals or none. */ money: boolean; value: string; onChange: (value: string) => void }

function AmountInput({ label, errorId, money, value, onChange }: AmountInputProps) {
  /** What is being typed: "499," is not a number yet, and must not lose its comma. */
  const [draft, setDraft] = React.useState("")
  const [whole, decimals] = value.split(".")
  const text = draft && parseAmount(draft) === value ? draft : decimals ? `${whole},${money ? decimals.padEnd(2, "0") : decimals}` : value

  return (
    <input
      aria-label={label}
      aria-invalid={errorId ? true : undefined}
      aria-describedby={errorId}
      inputMode="decimal"
      autoComplete="off"
      value={text}
      onChange={(event) => {
        const typed = event.target.value.replace(/[^\d.,]/g, "").slice(0, 14)
        setDraft(typed)
        onChange(parseAmount(typed))
      }}
      onBlur={() => setDraft("")}
      // ch fits digits exactly; `size` counts average letters.
      style={{ width: `${Math.max(1, text.length) + 0.4}ch` }}
      className="bg-transparent outline-none"
    />
  )
}

type WordProps = { label: string; placeholder?: string; focusName?: string; value: string; options: { value: string; label: string }[]; strong?: boolean; filled?: boolean; onChange: (value: string) => void }

/** A word in the sentence that opens a menu. It only looks like a control when pointed at. */
function Word({ label, placeholder, focusName, value, options, strong, filled, onChange }: WordProps) {
  return (
    <Select value={value} onValueChange={onChange}>
      <SelectTrigger
        aria-label={label}
        aria-invalid={value === "" || undefined}
        data-focus={focusName}
        className={cn(
          "h-7! max-w-full gap-1 rounded-md bg-transparent px-1.5 py-0 text-sm shadow-none! hover:bg-muted aria-expanded:bg-muted dark:bg-transparent dark:hover:bg-muted [&>svg:last-child]:size-3",
          strong || filled ? "font-medium" : "text-muted-foreground",
          filled && "ml-1 bg-muted px-2.5 hover:bg-foreground/[0.07] dark:bg-muted"
        )}
      >
        <SelectValue placeholder={placeholder} />
      </SelectTrigger>
      <SelectContent position="popper">
        {options.map((option) => (
          <SelectItem key={option.value} value={option.value}>
            {option.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  )
}

export { RuleBuilder, type RuleBuilderLabels, type RuleBuilderProps }
