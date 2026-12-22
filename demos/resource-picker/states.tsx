"use client"

import * as React from "react"

import { ResourcePicker, type ResourceSelection } from "@/components/ikas/resource-picker"
import { SegmentedControl } from "@/components/ikas/segmented-control"
import { products } from "@/demos/_products"

type State = "loading" | "error" | "empty" | "ready"

/** Loading, failed and empty. A retry keeps what was picked. */
export default function ResourcePickerStates() {
  const [state, setState] = React.useState<State>("error")
  const [value, setValue] = React.useState<ResourceSelection>({ kilif: [] })

  function retry() {
    setState("loading")
    setTimeout(() => setState("ready"), 1200)
  }

  return (
    <div className="flex w-full max-w-lg flex-col gap-4">
      <SegmentedControl
        size="sm"
        mode="radio"
        aria-label="Durum"
        value={state}
        onValueChange={setState}
        options={[
          { value: "error", label: "Hata" },
          { value: "loading", label: "Yükleniyor" },
          { value: "empty", label: "Boş" },
          { value: "ready", label: "Dolu" },
        ]}
      />
      <div className="rounded-xl bg-card p-5 shadow-card">
        <ResourcePicker
          items={state === "ready" ? products : []}
          loading={state === "loading"}
          error={state === "error"}
          onRetry={retry}
          value={value}
          onValueChange={setValue}
        />
      </div>
    </div>
  )
}
