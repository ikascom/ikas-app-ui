"use client"

import * as React from "react"
import { SendIcon } from "lucide-react"
import { toast } from "sonner"

import { Field, FieldGroup, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { SliderField } from "@/components/ui/slider"
import { Switch } from "@/components/ui/switch"
import { ColorPicker } from "@/components/ikas/color-picker"
import { ConnectionCard, type Connection } from "@/components/ikas/connection-card"
import { HoldButton } from "@/components/ikas/hold-button"
import { PageHeader } from "@/components/ikas/page"
import { SettingRow } from "@/components/ikas/setting-row"
import { SettingsLayout, SettingsLayoutSection } from "@/components/ikas/settings-layout"
import { UnsavedBar } from "@/components/ikas/unsaved-bar"
import { VariableField } from "@/components/ikas/variable-field"
import { WeeklyHours, type WeeklySchedule } from "@/components/ikas/weekly-hours"

type Settings = {
  general: { sender: string; language: string; skipOwnVisits: boolean }
  look: { color: string; radius: number; storeFont: boolean }
  message: { active: boolean; text: string }
  hours: WeeklySchedule
}

const workday = [{ from: "09:00", to: "18:00" }]
const initial: Settings = {
  general: { sender: "Örnek Mağaza", language: "tr", skipOwnVisits: false },
  look: { color: "#c8471b", radius: 14, storeFont: true },
  message: { active: true, text: "Merhaba {ad}, sepetinizde {urun} sizi bekliyor. {kupon} koduyla %10 indirim: {baglanti}" },
  hours: { monday: workday, tuesday: workday, wednesday: workday, thursday: workday, friday: workday, saturday: [], sunday: [] },
}
const variables = [
  { id: "ad", label: "Müşteri adı" },
  { id: "urun", label: "Ürün" },
  { id: "kupon", label: "Kupon kodu" },
  { id: "baglanti", label: "Sepet bağlantısı" },
]

/** How many separate settings of one section differ from the saved ones. */
const countChanges = (now: object, saved: object) => {
  const before = new Map(Object.entries(saved))
  return Object.entries(now).filter(([key, value]) => JSON.stringify(value) !== JSON.stringify(before.get(key))).length
}
const wait = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms))

export default function SettingsLayoutReminders() {
  const scroller = React.useRef<HTMLDivElement>(null)
  const [saved, setSaved] = React.useState(initial)
  const [value, setValue] = React.useState(initial)
  const [saving, setSaving] = React.useState(false)
  const [sms, setSms] = React.useState<Connection | null>({ account: "Örnek Mağaza Ltd.", checkedAt: "2 saat önce sınandı", values: { key: "4821" } })
  const { general, look, message, hours } = value
  const set = <K extends keyof Settings>(key: K, patch: Partial<Settings[K]>) => setValue((current) => ({ ...current, [key]: { ...current[key], ...patch } }))

  const sections = [
    { id: "general", label: "Genel", changes: countChanges(general, saved.general) },
    { id: "look", label: "Görünüm", changes: countChanges(look, saved.look) },
    { id: "message", label: "Hatırlatma mesajı", changes: countChanges(message, saved.message) },
    { id: "hours", label: "Gönderim saatleri", changes: countChanges(hours, saved.hours) },
    { id: "connection", label: "Bağlantı" },
    { id: "data", label: "Veriler" },
  ]
  const total = sections.reduce((sum, section) => sum + (section.changes ?? 0), 0)
  const places = sections.filter((section) => section.changes).length

  async function save() {
    setSaving(true)
    await wait(800)
    setSaved(value)
    setSaving(false)
    toast.success("Ayarlar kaydedildi")
  }

  return (
    // This box scrolls instead of the page, so the layout gets it as `scroller`.
    <div ref={scroller} className="flex h-[640px] w-full max-w-5xl flex-col gap-6 overflow-y-auto overscroll-contain bg-background px-1">
      <PageHeader title="Ayarlar" />
      <SettingsLayout sections={sections} scroller={scroller}>
        <SettingsLayoutSection id="general" title="Genel">
          <FieldGroup>
            <div className="grid gap-5 sm:grid-cols-2">
              <Field>
                <FieldLabel htmlFor="set-sender">Gönderen adı</FieldLabel>
                <Input id="set-sender" value={general.sender} onChange={(event) => set("general", { sender: event.target.value })} />
              </Field>
              <Field>
                <FieldLabel htmlFor="set-language">Popup dili</FieldLabel>
                <Select value={general.language} onValueChange={(language) => set("general", { language })}>
                  <SelectTrigger id="set-language" className="w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent position="popper">
                    <SelectItem value="tr">Türkçe</SelectItem>
                    <SelectItem value="en">İngilizce</SelectItem>
                    <SelectItem value="store">Mağazanın dili</SelectItem>
                  </SelectContent>
                </Select>
              </Field>
            </div>
            <SettingRow
              htmlFor="set-visits"
              title="Kendi ziyaretlerimi raporlara katma"
              description="Açıkken siz ve ekibiniz sayılmaz."
              control={<Switch id="set-visits" checked={general.skipOwnVisits} onCheckedChange={(skipOwnVisits) => set("general", { skipOwnVisits })} />}
            />
          </FieldGroup>
        </SettingsLayoutSection>

        <SettingsLayoutSection id="look" title="Görünüm" description="Yeni kampanyalar bu değerlerle açılır. Yayındakiler değişmez.">
          <FieldGroup>
            <div className="grid gap-5 sm:grid-cols-2">
              <Field>
                <FieldLabel htmlFor="set-color">Vurgu rengi</FieldLabel>
                <ColorPicker id="set-color" label="Vurgu rengi" value={look.color} onValueChange={(color) => set("look", { color })} />
              </Field>
              <SliderField label="Köşe yuvarlaklığı" unit="px" max={32} value={look.radius} onValueChange={(radius) => set("look", { radius })} />
            </div>
            <SettingRow
              htmlFor="set-font"
              title="Mağazanın yazı tipini kullan"
              description="Kapalıysa popup kendi yazı tipiyle açılır."
              control={<Switch id="set-font" checked={look.storeFont} onCheckedChange={(storeFont) => set("look", { storeFont })} />}
            />
          </FieldGroup>
        </SettingsLayoutSection>

        <SettingsLayoutSection id="message" title="Hatırlatma mesajı" description="Sepeti yarım kalan ve izin veren müşterilere gider.">
          <FieldGroup>
            <SettingRow
              htmlFor="set-reminder"
              title="Hatırlatma gönder"
              description="Sepet bırakıldıktan 1 saat sonra."
              control={<Switch id="set-reminder" checked={message.active} onCheckedChange={(active) => set("message", { active })} />}
            />
            <Field>
              <FieldLabel htmlFor="set-message">Mesaj</FieldLabel>
              <VariableField id="set-message" rows={3} value={message.text} onValueChange={(text) => set("message", { text })} variables={variables} />
            </Field>
          </FieldGroup>
        </SettingsLayoutSection>

        <SettingsLayoutSection id="hours" title="Gönderim saatleri" description="Bu saatlerin dışında biriken mesajlar ilk açık saatte gider.">
          <WeeklyHours value={hours} onValueChange={(next) => setValue((current) => ({ ...current, hours: next }))} />
        </SettingsLayoutSection>

        <SettingsLayoutSection id="connection" title="Bağlantı" description="Bağlantı kaydetmeyi beklemez, sınandığı an geçerli olur.">
          <ConnectionCard
            name="SMS hizmeti"
            description="Hatırlatma mesajları için"
            icon={<SendIcon />}
            fields={[{ id: "key", label: "API anahtarı", secret: true }]}
            connection={sms}
            onConnect={async (values) => {
              await wait(900)
              setSms({ account: "Örnek Mağaza Ltd.", checkedAt: "az önce sınandı", values: { key: values.key.slice(-4) } })
            }}
            onTest={async () => {
              await wait(900)
              setSms((current) => current && { ...current, checkedAt: "az önce sınandı" })
            }}
            onDisconnect={() => setSms(null)}
          />
        </SettingsLayoutSection>

        <SettingsLayoutSection id="data" title="Veriler" tone="danger">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex min-w-0 flex-[1_1_14rem] flex-col gap-0.5">
              <p className="text-sm font-medium">Toplanan e-postaları sil</p>
              <p className="text-[13px] text-muted-foreground">1.284 adres kalıcı olarak silinir. Dışa aktarmadıysanız geri getiremezsiniz.</p>
            </div>
            <HoldButton label="Adresleri sil" pendingLabel="Siliniyor" doneLabel="Silindi" consequence="1.284 e-posta adresi kalıcı olarak silinir ve geri getirilemez." onConfirm={() => wait(1200)} />
          </div>
        </SettingsLayoutSection>
      </SettingsLayout>
      <UnsavedBar
        position="sticky"
        open={total > 0}
        saving={saving}
        message={places > 1 ? `${places} bölümde ${total} değişiklik` : `${total} değişiklik kaydedilmedi`}
        onSave={save}
        onDiscard={() => setValue(saved)}
      />
    </div>
  )
}
