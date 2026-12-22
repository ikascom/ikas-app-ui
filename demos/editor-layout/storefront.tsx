"use client"

import * as React from "react"
import { TruckIcon } from "lucide-react"
import { toast } from "sonner"

import { isValidTiers, rewardText, tierProgress, type Tier } from "@/lib/cart-tiers"
import { formatMoney } from "@/lib/store-format"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Field, FieldLabel } from "@/components/ui/field"
import { ColorPicker } from "@/components/ikas/color-picker"
import { EditorLayout } from "@/components/ikas/editor-layout"
import { StorefrontPreview, type StorefrontSlot } from "@/components/ikas/storefront-preview"
import { TierEditor } from "@/components/ikas/tier-editor"
import { UnsavedBar } from "@/components/ikas/unsaved-bar"

type Settings = { tiers: Tier[]; color: string; slot: StorefrontSlot }

const initial: Settings = {
  tiers: [
    { id: "kargo", threshold: 500, reward: "shipping" },
    { id: "indirim", threshold: 1000, reward: "percent", percent: 10 },
  ],
  color: "#171717",
  slot: "cart.before-checkout",
}

/** The storefront widget. Its color is the merchant's data, so it goes into `style`. */
function CartGoal({ tiers, color, total }: Pick<Settings, "tiers" | "color"> & { total: number }) {
  const { earned, next, remaining } = tierProgress(tiers, total)

  return (
    <div className="flex flex-col gap-2 rounded-md border px-3 py-2.5 text-[13px]">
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
          style={{ backgroundColor: color, scale: `${next ? Math.min(1, total / next.threshold) : earned.length ? 1 : 0} 1` }}
        />
      </span>
    </div>
  )
}

export default function EditorLayoutStorefront() {
  const [saved, setSaved] = React.useState(initial)
  const [settings, setSettings] = React.useState(initial)
  const [sampleTotal, setSampleTotal] = React.useState(640)
  const { tiers, color, slot } = settings
  const set = (patch: Partial<Settings>) => setSettings((current) => ({ ...current, ...patch }))

  return (
    <div className="w-full max-w-6xl">
      <EditorLayout
        preview={
          <StorefrontPreview
            slot={slot}
            onSlotChange={(next) => set({ slot: next })}
            slots={["home.top", "product.after-price", "product.after-button", "cart.top", "cart.after-items", "cart.before-checkout"]}
            height={400}
          >
            <CartGoal tiers={tiers} color={color} total={sampleTotal} />
          </StorefrontPreview>
        }
      >
        <Card>
          <CardHeader>
            <CardTitle>Kademeler</CardTitle>
            <CardDescription>Örnek sepeti kaydırın, önizleme birlikte değişir.</CardDescription>
          </CardHeader>
          <CardContent>
            <TierEditor value={tiers} onValueChange={(next) => set({ tiers: next })} sampleTotal={sampleTotal} onSampleTotalChange={setSampleTotal} />
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>Görünüm</CardTitle>
          </CardHeader>
          <CardContent>
            <Field>
              <FieldLabel htmlFor="storefront-color">Çubuk rengi</FieldLabel>
              <ColorPicker id="storefront-color" label="Çubuk rengi" value={color} onValueChange={(next) => set({ color: next })} />
            </Field>
          </CardContent>
        </Card>
      </EditorLayout>
      <UnsavedBar
        position="sticky"
        className="pt-5"
        open={JSON.stringify(settings) !== JSON.stringify(saved)}
        onSave={() => {
          if (!isValidTiers(tiers)) return void toast.error("Kademelerde eksik ya da aynı tutar var")
          setSaved(settings)
          toast.success("Değişiklikler yayınlandı")
        }}
        onDiscard={() => setSettings(saved)}
      />
    </div>
  )
}
