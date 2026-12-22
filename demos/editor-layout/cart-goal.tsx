"use client"

import * as React from "react"
import { TruckIcon } from "lucide-react"
import { toast } from "sonner"

import { rewardText, tierProgress, type Tier } from "@/lib/cart-tiers"
import { formatMoney } from "@/lib/store-format"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Field, FieldLabel } from "@/components/ui/field"
import { SliderField } from "@/components/ui/slider"
import { ColorPicker } from "@/components/ikas/color-picker"
import { EditorLayout } from "@/components/ikas/editor-layout"
import { ResourceField, type ResourceTarget } from "@/components/ikas/resource-picker"
import { TierEditor } from "@/components/ikas/tier-editor"
import { UnsavedBar } from "@/components/ikas/unsaved-bar"
import { categories, products } from "@/demos/_products"

type Settings = { tiers: Tier[]; target: ResourceTarget; color: string; radius: number; fontSize: number }

const initial: Settings = {
  tiers: [
    { id: "kargo", threshold: 500, reward: "shipping" },
    { id: "indirim", threshold: 1000, reward: "percent", percent: 10 },
  ],
  target: { scope: "all", categories: ["ust-giyim"], products: {} },
  color: "#171717",
  radius: 8,
  fontSize: 13,
}

/** The storefront widget. Its color is the merchant's data, so it goes into `style`. */
function CartGoal({ tiers, color, radius, fontSize, total }: Omit<Settings, "target"> & { total: number }) {
  const { earned, next, remaining } = tierProgress(tiers, total)
  const goal = next?.threshold ?? total

  return (
    <div className="flex flex-col gap-2 border px-3 py-2.5" style={{ borderRadius: radius, fontSize }}>
      <span className="flex items-center gap-2">
        <TruckIcon aria-hidden className="size-4 shrink-0" style={{ color }} />
        {next ? (
          <span>
            {rewardText(next)} için <strong className="font-semibold tabular-nums">{formatMoney(remaining)}</strong> daha ekleyin
          </span>
        ) : earned.length > 0 ? (
          <span>Tebrikler, {earned.map(rewardText).join(" ve ")} kazandınız</span>
        ) : (
          <span>Kademe eklediğinizde burada görünür</span>
        )}
      </span>
      <span className="block h-1.5 overflow-hidden rounded-full bg-foreground/10">
        <span
          className="block h-full origin-left rounded-full transition-[scale] duration-200 ease-(--ease-out) motion-reduce:transition-none"
          style={{ backgroundColor: color, scale: `${goal ? Math.min(1, total / goal) : 0} 1` }}
        />
      </span>
    </div>
  )
}

/** A plain cart around the widget. `light` keeps the store light in a dark panel. */
function CartPreview({ children }: { children: React.ReactNode }) {
  return (
    <div className="rounded-xl bg-foreground/[0.04] p-3">
      <div className="light flex flex-col gap-4 rounded-lg bg-card p-4 text-card-foreground shadow-card">
        <p className="font-semibold">Sepetim</p>
        {[0, 1].map((row) => (
          <div key={row} aria-hidden className="flex items-center gap-3 border-b pb-4">
            <span className="size-12 rounded-md bg-foreground/[0.06]" />
            <span className="flex flex-1 flex-col gap-2">
              <span className="h-2 w-3/5 rounded-full bg-foreground/10" />
              <span className="h-2 w-1/4 rounded-full bg-foreground/10" />
            </span>
            <span className="h-2 w-10 rounded-full bg-foreground/20" />
          </div>
        ))}
        {children}
        <span className="flex h-9 items-center justify-center rounded-md bg-primary text-sm font-medium text-primary-foreground">Ödemeye geç</span>
      </div>
    </div>
  )
}

function Section({ title, description, children }: { title: string; description?: string; children: React.ReactNode }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>{title}</CardTitle>
        {description && <CardDescription>{description}</CardDescription>}
      </CardHeader>
      <CardContent>{children}</CardContent>
    </Card>
  )
}

export default function EditorLayoutCartGoal() {
  const [saved, setSaved] = React.useState(initial)
  const [settings, setSettings] = React.useState(initial)
  const [sampleTotal, setSampleTotal] = React.useState(640)
  const { tiers, target, color, radius, fontSize } = settings
  const set = (patch: Partial<Settings>) => setSettings((current) => ({ ...current, ...patch }))

  return (
    <div className="w-full max-w-6xl">
      <EditorLayout
        preview={
          <CartPreview>
            <CartGoal tiers={tiers} color={color} radius={radius} fontSize={fontSize} total={sampleTotal} />
          </CartPreview>
        }
      >
        <Section title="Kademeler" description="Örnek sepeti kaydırın, önizleme birlikte değişir.">
          <TierEditor value={tiers} onValueChange={(next) => set({ tiers: next })} sampleTotal={sampleTotal} onSampleTotalChange={setSampleTotal} />
        </Section>
        <Section title="Hangi ürünler sayılsın">
          <ResourceField items={products} categories={categories} total={650} value={target} onValueChange={(next) => set({ target: next })} />
        </Section>
        <Section title="Görünüm">
          <div className="flex flex-col gap-5">
            <Field>
              <FieldLabel htmlFor="goal-color">Çubuk rengi</FieldLabel>
              <ColorPicker id="goal-color" label="Çubuk rengi" value={color} onValueChange={(next) => set({ color: next })} />
            </Field>
            <SliderField label="Köşe yuvarlaklığı" unit="px" max={24} value={radius} onValueChange={(next) => set({ radius: next })} />
            <SliderField label="Yazı boyutu" unit="px" min={11} max={18} value={fontSize} onValueChange={(next) => set({ fontSize: next })} />
          </div>
        </Section>
      </EditorLayout>
      <UnsavedBar
        position="sticky"
        className="pt-5"
        open={JSON.stringify(settings) !== JSON.stringify(saved)}
        onSave={() => {
          setSaved(settings)
          toast.success("Değişiklikler yayınlandı")
        }}
        onDiscard={() => setSettings(saved)}
      />
    </div>
  )
}
