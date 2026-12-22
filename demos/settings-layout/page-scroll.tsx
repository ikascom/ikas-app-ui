"use client"

import * as React from "react"
import { toast } from "sonner"

import { Switch } from "@/components/ui/switch"
import { SettingRow } from "@/components/ikas/setting-row"
import { SettingsLayout, SettingsLayoutSection } from "@/components/ikas/settings-layout"
import { UnsavedBar } from "@/components/ikas/unsaved-bar"

const groups = [
  {
    id: "orders",
    label: "Siparişler",
    rows: [
      { id: "new-order", title: "Yeni sipariş", description: "Her siparişte bir e-posta." },
      { id: "late-order", title: "Geciken sipariş", description: "2 gündür hazırlanmayan siparişler." },
    ],
  },
  {
    id: "stock",
    label: "Stok",
    rows: [
      { id: "low-stock", title: "Azalan stok", description: "5 adedin altına inen ürünler." },
      { id: "sold-out", title: "Tükenen ürün", description: "Satıştan kalkan ürünler." },
    ],
  },
  { id: "summary", label: "Özet", rows: [{ id: "weekly", title: "Haftalık özet", description: "Pazartesi sabahı 09:00'da." }] },
]

export default function SettingsLayoutPageScroll() {
  const [saved, setSaved] = React.useState(["new-order", "sold-out"])
  const [on, setOn] = React.useState(saved)
  const [saving, setSaving] = React.useState(false)
  const [failed, setFailed] = React.useState(false)
  const tries = React.useRef(0)
  const changed = (id: string) => on.includes(id) !== saved.includes(id)

  // Stands in for your server: the first save fails, the second one works. The switches stay as they are.
  function save() {
    setSaving(true)
    setFailed(false)
    setTimeout(() => {
      tries.current += 1
      if (tries.current % 2 === 1) {
        setFailed(true)
      } else {
        setSaved(on)
        toast.success("Bildirim ayarları kaydedildi")
      }
      setSaving(false)
    }, 800)
  }

  return (
    <div className="flex w-full max-w-4xl flex-col gap-5">
      <SettingsLayout menuLabel="Bildirim bölümleri" sections={groups.map(({ id, label, rows }) => ({ id, label, changes: rows.filter((row) => changed(row.id)).length }))}>
        {groups.map(({ id, label, rows }) => (
          <SettingsLayoutSection key={id} id={id} title={label}>
            <div className="divide-y">
              {rows.map((row) => (
                <SettingRow
                  key={row.id}
                  htmlFor={row.id}
                  title={row.title}
                  description={row.description}
                  control={<Switch id={row.id} checked={on.includes(row.id)} onCheckedChange={(checked) => setOn((current) => (checked ? [...current, row.id] : current.filter((id) => id !== row.id)))} />}
                />
              ))}
            </div>
          </SettingsLayoutSection>
        ))}
      </SettingsLayout>
      <UnsavedBar
        position="sticky"
        open={groups.some(({ rows }) => rows.some((row) => changed(row.id)))}
        saving={saving}
        message={failed ? <span role="alert">Kaydedilemedi</span> : undefined}
        saveLabel={failed ? "Tekrar dene" : undefined}
        onSave={save}
        onDiscard={() => {
          setOn(saved)
          setFailed(false)
        }}
      />
    </div>
  )
}
