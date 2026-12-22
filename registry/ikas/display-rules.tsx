"use client"

import * as React from "react"

import { cn } from "@/lib/utils"
import { describeRules, type DisplayRulesValue, type DisplayTrigger } from "@/lib/visitor-rules"
import { Field, FieldLabel } from "@/components/ui/field"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { SliderField } from "@/components/ui/slider"
import { Collapse } from "@/components/ikas/collapse"
import { SegmentedControl } from "@/components/ikas/segmented-control"

type DisplayRulesLabels = {
  trigger: string
  triggers: Record<DisplayTrigger, string>
  seconds: string
  secondsValue: (seconds: number) => string
  depth: string
  depthValue: (depth: number) => string
  audience: string
  audiences: Record<DisplayRulesValue["audience"], string>
  frequency: string
  frequencies: Record<DisplayRulesValue["frequency"], string>
  device: string
  devices: Record<DisplayRulesValue["device"], string>
  /** The sentence under the fields. */
  summary: (value: DisplayRulesValue) => string
}

const defaultLabels: DisplayRulesLabels = {
  trigger: "Ne zaman",
  triggers: { instant: "Sayfa açılınca", delay: "Biraz bekleyince", scroll: "Sayfayı kaydırınca", exit: "Çıkmak üzereyken" },
  seconds: "Bekleme süresi",
  secondsValue: (seconds) => `${seconds} saniye`,
  depth: "Kaydırılan kısım",
  depthValue: (depth) => `%${depth}`,
  audience: "Kime",
  audiences: { all: "Herkes", new: "İlk kez gelenler", returning: "Tekrar gelenler" },
  frequency: "Ne sıklıkta",
  frequencies: { always: "Her ziyarette", daily: "Günde bir kez", once: "Yalnız bir kez" },
  device: "Cihaz",
  devices: { all: "Tümü", desktop: "Bilgisayar", mobile: "Telefon" },
  summary: describeRules,
}

const allTriggers: DisplayTrigger[] = ["instant", "delay", "scroll", "exit"]

type DisplayRulesProps = Omit<React.ComponentProps<"div">, "children" | "defaultValue"> & {
  /** When, to whom, how often and on which device. */
  value: DisplayRulesValue
  onValueChange: (value: DisplayRulesValue) => void
  /** Moments your storefront script can detect, in menu order. */
  triggers?: DisplayTrigger[]
  /** Replaces the built-in Turkish texts. */
  labels?: Partial<DisplayRulesLabels>
}

/** When, to whom and how often a storefront popup or bar shows, summed up in one sentence. */
function DisplayRules({ value, onValueChange, triggers = allTriggers, labels: labelsProp, className, ...props }: DisplayRulesProps) {
  const labels = { ...defaultLabels, ...labelsProp }
  const id = React.useId()
  const set = (patch: Partial<DisplayRulesValue>) => onValueChange({ ...value, ...patch })
  // A saved rule stays readable even when the app has stopped offering it.
  const offered = triggers.includes(value.trigger) ? triggers : [value.trigger, ...triggers]

  return (
    <div data-slot="display-rules" className={cn("flex w-full flex-col gap-5", className)} {...props}>
      <Field>
        <FieldLabel htmlFor={`${id}-trigger`}>{labels.trigger}</FieldLabel>
        <Choice id={`${id}-trigger`} value={value.trigger} order={offered} names={labels.triggers} onValueChange={(trigger) => set({ trigger })} />
        <Collapse open={value.trigger === "delay" || value.trigger === "scroll"} className="px-1 pt-1">
          {value.trigger === "scroll" ? (
            <SliderField label={labels.depth} value={value.depth} min={5} max={100} step={5} format={labels.depthValue} onValueChange={(depth) => set({ depth })} />
          ) : (
            <SliderField label={labels.seconds} value={value.seconds} min={1} max={60} format={labels.secondsValue} onValueChange={(seconds) => set({ seconds })} />
          )}
        </Collapse>
      </Field>
      <Field>
        <FieldLabel htmlFor={`${id}-audience`}>{labels.audience}</FieldLabel>
        <Choice id={`${id}-audience`} value={value.audience} order={["all", "new", "returning"]} names={labels.audiences} onValueChange={(audience) => set({ audience })} />
      </Field>
      <Field>
        <FieldLabel htmlFor={`${id}-frequency`}>{labels.frequency}</FieldLabel>
        <Choice id={`${id}-frequency`} value={value.frequency} order={["always", "daily", "once"]} names={labels.frequencies} onValueChange={(frequency) => set({ frequency })} />
      </Field>
      <div className="flex flex-col items-start gap-2">
        <span aria-hidden className="text-sm font-medium">
          {labels.device}
        </span>
        <SegmentedControl
          mode="radio"
          aria-label={labels.device}
          value={value.device}
          onValueChange={(device) => set({ device })}
          options={(["all", "desktop", "mobile"] as const).map((device) => ({ value: device, label: labels.devices[device] }))}
        />
      </div>
      <p role="status" className="rounded-lg bg-muted px-3 py-2.5 text-[13px] text-pretty">
        {labels.summary(value)}
      </p>
    </div>
  )
}

function Choice<T extends string>({ id, value, order, names, onValueChange }: { id: string; value: T; order: T[]; names: Record<T, string>; onValueChange: (value: T) => void }) {
  return (
    <Select value={value} onValueChange={(next) => onValueChange(next as T)}>
      <SelectTrigger id={id} className="w-full">
        <SelectValue />
      </SelectTrigger>
      <SelectContent position="popper">
        {order.map((key) => (
          <SelectItem key={key} value={key}>
            {names[key]}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  )
}

export { DisplayRules, type DisplayRulesLabels, type DisplayRulesProps }
