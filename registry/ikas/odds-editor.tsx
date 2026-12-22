"use client"

import * as React from "react"
import { DicesIcon, PlusIcon, XIcon } from "lucide-react"

import { prizeChance, simulate, type Prize } from "@/lib/prize-draw"
import { formatCount, formatMoney as defaultFormatMoney } from "@/lib/store-format"
import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { NumberStepper } from "@/components/ikas/number-stepper"

type OddsEditorLabels = {
  prize: string
  weight: string
  chance: string
  trial: string
  /** Wins of one prize in the trial run. */
  wins: (count: number) => string
  /** Name of a prize without a label. Counts from 1. */
  unnamed: (position: number) => string
  /** Accessible names of a prize's name field, weight and remove button. */
  nameField: (position: number) => string
  weightField: (prize: string) => string
  remove: (prize: string) => string
  /** Error of a prize without a name. */
  nameMissing: string
  /** Name of a prize that was just added. */
  newPrize: string
  add: string
  /** On the add button once `max` is reached. */
  full: (max: number) => string
  empty: string
  allZero: string
  /** Shown when one prize takes every play. */
  certain: (prize: string) => string
  cost: (perPlay: string, plays: string, total: string) => string
  /** Prizes that can be won and have no `cost`. */
  costMissing: (count: number) => string
  run: (plays: string) => string
  /** Read out after a trial run. */
  ran: (plays: string, wins: string) => string
}

const defaultLabels: OddsEditorLabels = {
  prize: "Ödül",
  weight: "Ağırlık",
  chance: "Şans",
  trial: "Denemede",
  wins: (count) => `${formatCount(count)} kez`,
  unnamed: (position) => `${position}. ödül`,
  nameField: (position) => `${position}. ödülün adı`,
  weightField: (prize) => `${prize} ağırlığı`,
  remove: (prize) => `${prize} ödülünü sil`,
  nameMissing: "Müşterinin göreceği adı yazın.",
  newPrize: "Yeni ödül",
  add: "Ödül ekle",
  full: (max) => `En çok ${max} ödül`,
  empty: "Henüz ödül yok. İlk ödülü ekleyin.",
  allZero: "En az bir ödüle ağırlık verin.",
  certain: (prize) => `Her oyunda ${prize} çıkar.`,
  cost: (perPlay, plays, total) => `Oyun başına ortalama maliyet ${perPlay}. ${plays} oyunda yaklaşık ${total}.`,
  costMissing: (count) => `${count} ödülün maliyeti bilinmiyor, hesaba katılmadı.`,
  run: (plays) => `${plays} kez dene`,
  ran: (plays, wins) => `${plays} oyun denendi. ${wins}.`,
}

/** Enough plays to look like the odds, few enough to show that small chances vary. */
const PLAYS = 1000
const colors = ["var(--chart-1)", "var(--chart-2)", "var(--chart-3)", "var(--chart-4)", "var(--chart-5)", "var(--chart-6)"]
/** There is no seventh color: repeating one would make two prizes look the same. */
const colorOf = (index: number) => colors[index] ?? "var(--muted-foreground)"

function percent(share: number) {
  if (share > 0 && share < 0.001) return "<%0,1"
  return `%${new Intl.NumberFormat("tr-TR", { maximumFractionDigits: 1 }).format(share * 100)}`
}

type OddsEditorProps = Omit<React.ComponentProps<"div">, "children" | "defaultValue"> & {
  /** Prizes in the order they are shown on the wheel or card. */
  value: Prize[]
  /** Called on every edit. A prize added here gets an id that starts with "yeni-"; replace it when you save. */
  onValueChange: (value: Prize[]) => void
  /** Fewest prizes. The remove buttons are off at this number. */
  min?: number
  /** Most prizes. Above 6 they share one gray, there are no more colors. */
  max?: number
  /** Source of chance for the trial run, called only after a click. Pass a seeded one for tests. */
  random?: () => number
  /** Writes costs. Turkish lira by default. */
  formatMoney?: (value: number) => string
  /** Replaces the built-in Turkish texts. */
  labels?: Partial<OddsEditorLabels>
}

const columns = "@xl:grid-cols-[1rem_minmax(0,1fr)_7.5rem_4rem_4.5rem_2rem] @xl:gap-x-3"

/** Prizes and their chances for wheels and scratch cards, with what they will cost before going live. */
function OddsEditor({ value, onValueChange, min = 2, max = 6, random = Math.random, formatMoney = defaultFormatMoney, labels: labelsProp, className, ref, ...props }: OddsEditorProps) {
  const labels = { ...defaultLabels, ...labelsProp }
  const id = React.useId()
  const [trial, setTrial] = React.useState<{ wins: Record<string, number>; key: string } | null>(null)
  const root = React.useRef<HTMLDivElement>(null)
  React.useImperativeHandle(ref, () => root.current as HTMLDivElement)
  const added = React.useRef(0)
  const focusNext = React.useRef<string | null>(null)

  const share = (prize: Prize) => prizeChance(value, prize)
  const winnable = value.filter((prize) => share(prize) > 0)
  const unpriced = winnable.filter((prize) => prize.cost === undefined).length
  const cost = winnable.reduce((sum, prize) => sum + share(prize) * (prize.cost ?? 0), 0)
  // A trial belongs to the odds it was run with; changing them clears it.
  const key = JSON.stringify(value.map((prize) => [prize.id, prize.weight]))
  const wins = trial?.key === key ? trial.wins : null
  const nameOf = (prize: Prize, index: number) => prize.label.trim() || labels.unnamed(index + 1)
  const plays = formatCount(PLAYS)

  // A new prize is named right away; a removed one hands the focus to its neighbour.
  React.useEffect(() => {
    if (!focusNext.current) return
    const target = root.current?.querySelector<HTMLElement>(`[data-focus="${CSS.escape(focusNext.current)}"]`)
    focusNext.current = null
    target?.focus()
    if (target instanceof HTMLInputElement) target.select()
  }, [value])

  const update = (prizeId: string, patch: Partial<Prize>) => onValueChange(value.map((prize) => (prize.id === prizeId ? { ...prize, ...patch } : prize)))

  function add() {
    let next: string
    do next = `yeni-${++added.current}`
    while (value.some((prize) => prize.id === next))
    focusNext.current = `name-${next}`
    onValueChange([...value, { id: next, label: labels.newPrize, weight: 5 }])
  }

  function remove(index: number) {
    const rest = value.filter((_, at) => at !== index)
    // At the minimum the remove buttons are off and cannot take the focus.
    const neighbour = rest[Math.min(index, rest.length - 1)]
    focusNext.current = !neighbour ? "add" : rest.length > min ? `remove-${neighbour.id}` : `name-${neighbour.id}`
    onValueChange(rest)
  }

  return (
    <div ref={root} data-slot="odds-editor" className={cn("@container flex w-full min-w-0 flex-col gap-4", className)} {...props}>
      <div aria-hidden className="flex h-3 gap-0.5 overflow-hidden rounded-full bg-muted">
        {value.map((prize, index) =>
          share(prize) > 0 ? (
            <span
              key={prize.id}
              className="h-full transition-[flex-grow] duration-200 ease-(--ease-out) motion-reduce:transition-none"
              style={{ flex: `${share(prize) * 100} 0 0`, background: colorOf(index) }}
            />
          ) : null
        )}
      </div>

      <div className="flex flex-col">
        {value.length > 0 && (
          <div aria-hidden className={cn("hidden pb-1.5 text-[13px] text-muted-foreground @xl:grid", columns)}>
            <span />
            <span>{labels.prize}</span>
            <span>{labels.weight}</span>
            <span className="text-right">{labels.chance}</span>
            <span className="text-right">{labels.trial}</span>
          </div>
        )}
        {value.map((prize, index) => {
          const name = nameOf(prize, index)
          const nameless = prize.label.trim() === ""
          return (
            // Narrow: name and remove button on the first line, the numbers under them. Wide: one line per prize.
            <div
              key={prize.id}
              role="group"
              aria-label={name}
              className={cn("grid grid-cols-[1rem_auto_minmax(0,1fr)_2rem] items-center gap-x-2.5 gap-y-2 border-b py-3 first:pt-0 @xl:border-0 @xl:py-1", columns)}
            >
              <span aria-hidden className="size-2.5 justify-self-center rounded-full" style={{ background: colorOf(index) }} />
              <Input
                aria-label={labels.nameField(index + 1)}
                aria-invalid={nameless || undefined}
                aria-describedby={nameless ? `${id}-${prize.id}` : undefined}
                data-focus={`name-${prize.id}`}
                className="col-span-2 @xl:col-span-1"
                value={prize.label}
                onChange={(event) => update(prize.id, { label: event.target.value })}
              />
              <NumberStepper
                label={labels.weightField(name)}
                className="col-start-2 row-start-2 @xl:col-start-auto @xl:row-start-auto"
                value={prize.weight}
                min={0}
                max={100}
                onValueChange={(weight) => update(prize.id, { weight })}
              />
              <span className="contents text-[13px] tabular-nums">
                <span className="col-span-2 col-start-3 row-start-2 flex flex-col text-right @xl:contents">
                  <span className="text-right font-medium @xl:text-sm">
                    <span className="font-normal text-muted-foreground @xl:sr-only">{labels.chance} </span>
                    {percent(share(prize))}
                  </span>
                  <span data-trial className={cn("text-right text-muted-foreground", !wins && "@max-xl:hidden")}>
                    <span className="@xl:sr-only">{labels.trial} </span>
                    {wins ? labels.wins(wins[prize.id] ?? 0) : "–"}
                  </span>
                </span>
              </span>
              <Button
                type="button"
                variant="ghost"
                size="icon-sm"
                className="col-start-4 row-start-1 @xl:col-start-auto @xl:row-start-auto"
                aria-label={labels.remove(name)}
                data-focus={`remove-${prize.id}`}
                disabled={value.length <= min}
                onClick={() => remove(index)}
              >
                <XIcon />
              </Button>
              {nameless && (
                <p id={`${id}-${prize.id}`} className="col-start-2 -col-end-1 text-[13px] text-danger-subtle-foreground">
                  {labels.nameMissing}
                </p>
              )}
            </div>
          )
        })}
        {value.length === 0 && <p className="py-3 text-sm text-muted-foreground">{labels.empty}</p>}
        <Button type="button" variant="ghost" size="sm" className="mt-1 self-start" data-focus="add" disabled={value.length >= max} onClick={add}>
          <PlusIcon data-icon="inline-start" />
          {value.length >= max ? labels.full(max) : labels.add}
        </Button>
      </div>

      {value.length > 0 && (
        <div className="flex flex-col gap-3 border-t pt-4 @lg:flex-row @lg:items-center @lg:justify-between @lg:gap-4">
          <div aria-live="polite" className="flex min-w-0 flex-col gap-0.5 text-[13px] text-muted-foreground tabular-nums">
            {winnable.length === 0 ? (
              <p>{labels.allZero}</p>
            ) : (
              <>
                {winnable.length === 1 && <p className="font-medium text-foreground">{labels.certain(nameOf(winnable[0], value.indexOf(winnable[0])))}</p>}
                {unpriced < winnable.length && <p>{labels.cost(formatMoney(Math.round(cost * 100) / 100), plays, formatMoney(Math.round(cost * PLAYS)))}</p>}
                {unpriced > 0 && <p className="text-warning-subtle-foreground">{labels.costMissing(unpriced)}</p>}
              </>
            )}
          </div>
          <Button type="button" variant="outline" size="sm" className="shrink-0 self-start @lg:self-center" disabled={winnable.length === 0} onClick={() => setTrial({ wins: simulate(value, PLAYS, random), key })}>
            <DicesIcon data-icon="inline-start" data-anim="wiggle" />
            {labels.run(plays)}
          </Button>
        </div>
      )}
      <span role="status" className="sr-only">
        {wins && labels.ran(plays, value.map((prize, index) => `${nameOf(prize, index)} ${labels.wins(wins[prize.id] ?? 0)}`).join(", "))}
      </span>
    </div>
  )
}

export { OddsEditor, type OddsEditorLabels, type OddsEditorProps }
