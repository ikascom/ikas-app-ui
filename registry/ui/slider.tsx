"use client"

import * as React from "react"
import { Slider as SliderPrimitive } from "radix-ui"

import { cn } from "@/lib/utils"

type SliderProps = Omit<React.ComponentProps<typeof SliderPrimitive.Root>, "value" | "defaultValue" | "children" | "asChild"> & {
  /** One number per thumb: `[12]` for a single value, `[100, 500]` for a range. */
  value: number[]
  /** Accessible name of each thumb, e.g. `["En az", "En çok"]`. */
  labels: string[]
  /** Spoken value, e.g. `(n) => n + " piksel"`. */
  valueText?: (value: number) => string
  /** Points to mark on the track, in the slider's own units. */
  marks?: number[]
}

/** Drag, click the track or use the arrow keys. Pair it with a visible value; `SliderField` does that for you. */
function Slider({ className, value, labels, valueText, marks, min = 0, max = 100, ...props }: SliderProps) {
  const span = max - min || 1
  // A range fills between its thumbs, a single value from the start.
  const [from, to] = value.length > 1 ? [value[0], value[value.length - 1]] : [min, value[0]]

  return (
    <SliderPrimitive.Root
      data-slot="slider"
      value={value}
      min={min}
      max={max}
      className={cn("relative flex h-5 w-full touch-none items-center select-none data-disabled:opacity-50", className)}
      {...props}
    >
      <SliderPrimitive.Track className="relative h-1.5 grow rounded-full bg-foreground/10 shadow-inset">
        <SliderPrimitive.Range className="absolute h-full rounded-full bg-primary forced-colors:bg-[Highlight]" />
        {marks?.map((mark) => (
          <span
            key={mark}
            aria-hidden
            className={cn(
              "absolute top-1/2 size-1 -translate-x-1/2 -translate-y-1/2 rounded-full",
              mark >= from && mark <= to ? "bg-primary-foreground" : "bg-foreground/45"
            )}
            style={{ left: `${((mark - min) / span) * 100}%` }}
          />
        ))}
      </SliderPrimitive.Track>
      {value.map((current, index) => (
        <SliderPrimitive.Thumb
          key={index}
          aria-label={labels[index]}
          aria-valuetext={valueText?.(current)}
          className="relative block size-4.5 rounded-full bg-white shadow-[0_0_0_1px_var(--border-strong),0_1px_3px_0_var(--shade-3)] transition-[box-shadow,scale] duration-150 ease-out outline-none after:absolute after:-inset-3 hover:scale-110 focus-visible:ring-3 focus-visible:ring-ring/40 motion-reduce:transition-none motion-reduce:hover:scale-100 forced-colors:border"
        />
      ))}
    </SliderPrimitive.Root>
  )
}

type SliderFieldProps = Omit<SliderProps, "value" | "onValueChange" | "labels" | "valueText"> & {
  /** Written above the track and used as the thumb's accessible name. */
  label: string
  value: number
  onValueChange: (value: number) => void
  /** Written after the number, e.g. "px" or "saniye". */
  unit?: string
  /** Full control over the written value. Replaces `unit`. */
  format?: (value: number) => string
}

/** One value with its name on the left and the number on the right. */
function SliderField({ label, value, onValueChange, unit, format, className, ...props }: SliderFieldProps) {
  const text = format ? format(value) : unit ? `${value} ${unit}` : String(value)

  return (
    <div data-slot="slider-field" className={cn("flex w-full flex-col gap-2.5", className)}>
      {/* The thumb already says both; reading them again here would repeat it. */}
      <div aria-hidden className="flex items-baseline justify-between gap-3 text-sm">
        <span className="font-medium">{label}</span>
        <span className="text-muted-foreground tabular-nums">{text}</span>
      </div>
      <Slider value={[value]} onValueChange={([next]) => onValueChange(next)} labels={[label]} valueText={() => text} {...props} />
    </div>
  )
}

export { Slider, SliderField, type SliderFieldProps, type SliderProps }
