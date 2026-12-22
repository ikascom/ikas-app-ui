"use client"

import * as React from "react"
import { ArchiveIcon, CircleAlertIcon, CircleCheckIcon, CopyIcon, MegaphoneIcon, MoreHorizontalIcon, PauseIcon, PlayIcon, PlusIcon, RocketIcon, Trash2Icon, TriangleAlertIcon } from "lucide-react"
import { toast } from "sonner"

import { scheduleStatus, type Schedule } from "@/lib/schedule-status"
import { blankCampaign, checkCampaign, type Campaign } from "@/lib/campaign-content"
import { formatCount } from "@/lib/store-format"
import { cn } from "@/lib/utils"
import { describeRules } from "@/lib/visitor-rules"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu"
import { Field, FieldLabel } from "@/components/ui/field"
import { SliderField } from "@/components/ui/slider"
import { Switch } from "@/components/ui/switch"
import { AnimatedBadge } from "@/components/ikas/animated-badge"
import { CampaignPopup } from "@/components/ikas/campaign-popup"
import { CampaignStudio } from "@/components/ikas/campaign-studio"
import { ColorPicker } from "@/components/ikas/color-picker"
import { ConfirmMorph } from "@/components/ikas/confirm-morph"
import { EmptyState } from "@/components/ikas/empty-state"
import { GalleryLayout } from "@/components/ikas/gallery-layout"
import { HoldButton } from "@/components/ikas/hold-button"
import { Page, PageHeader } from "@/components/ikas/page"
import { PageNav } from "@/components/ikas/page-nav"
import { ScheduleField } from "@/components/ikas/schedule-field"
import { SegmentedControl } from "@/components/ikas/segmented-control"
import { SettingRow } from "@/components/ikas/setting-row"
import { SettingsLayout, SettingsLayoutSection } from "@/components/ikas/settings-layout"
import { FitBox } from "@/components/ikas/studio-kit"
import { TemplateEditor } from "@/components/ikas/template-editor"
import { UnsavedBar } from "@/components/ikas/unsaved-bar"
import { WeeklyHours, type WeeklySchedule } from "@/components/ikas/weekly-hours"
import { cart, fonts, links, now, openCart, palettes, sale, weekend, welcome } from "@/demos/campaign-popup/_campaigns"

type Entry = {
  campaign: Campaign
  /** `null`: a draft, never published. */
  schedule: Schedule | null
  paused?: boolean
  archived?: boolean
  views: number
  clicks: number
}
type View = { name: "list" } | { name: "gallery" } | { name: "studio"; draft: Campaign; /** What the draft is compared with until it is saved. */ start: Campaign }
type DialogState = { kind: "publish" | "delete"; entry: Entry; open: boolean }

const designs = [
  { campaign: sale, group: "İndirim", description: "Tek mesaj, tek buton" },
  { campaign: weekend, group: "İndirim", description: "Kupon ve geri sayım" },
  { campaign: welcome, group: "E-posta", description: "E-posta karşılığında kupon" },
  { campaign: openCart, group: "Sepet", description: "Sepetteki ürünleri hatırlatır" },
]
const initialEntries: Entry[] = [
  { campaign: { ...openCart, id: "c1" }, schedule: { start: null, end: null }, views: 4820, clicks: 391 },
  { campaign: { ...sale, id: "c2" }, schedule: { start: new Date("2027-01-15T10:00:00+03:00"), end: null }, views: 0, clicks: 0 },
  { campaign: { ...welcome, id: "c3" }, schedule: null, views: 0, clicks: 0 },
]

/** Stands in for your server. */
const wait = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms))
const rate = new Intl.NumberFormat("tr-TR", { style: "percent", maximumFractionDigits: 1 })
/** In the store's time zone, so the server and the browser write the same. */
const moment = new Intl.DateTimeFormat("tr-TR", { day: "numeric", month: "long", hour: "2-digit", minute: "2-digit", timeZone: "Europe/Istanbul" })

function entryStatus({ schedule, paused, archived }: Pick<Entry, "schedule" | "paused" | "archived">) {
  if (archived) return { label: "Arşivde", status: "neutral" as const, running: false }
  if (!schedule) return { label: "Taslak", status: "neutral" as const, running: false }
  const { state, label, status } = scheduleStatus(schedule, now)
  const running = state === "live" || state === "scheduled"
  return paused && running ? { label: "Duraklatıldı", status: "warning" as const, running } : { label, status, running }
}

/** The real popup, scaled down. The name next to it says the same, so screen readers skip it. */
const Miniature = ({ campaign, className }: { campaign: Campaign; className?: string }) => (
  <FitBox aria-hidden className={className}>
    <CampaignPopup campaign={campaign} products={cart} now={now} />
  </FitBox>
)

export default function CampaignAppExample() {
  const [section, setSection] = React.useState<"campaigns" | "settings">("campaigns")
  const [view, setView] = React.useState<View>({ name: "list" })
  const [shelf, setShelf] = React.useState<"active" | "archive">("active")
  const [entries, setEntries] = React.useState(initialEntries)
  const [dialog, setDialog] = React.useState<DialogState | null>(null)
  const [saving, setSaving] = React.useState(false)
  // Kept here with their draft, so a look at the campaigns loses nothing.
  const [settings, setSettings] = React.useState({ saved: initialSettings, draft: initialSettings })
  const [emails, setEmails] = React.useState(1284)
  const nextId = React.useRef(4)
  const header = React.useRef<HTMLElement>(null)

  // Another screen in the same section: start at its top, with the focus on its title.
  const screen = React.useRef<View["name"]>(view.name)
  React.useEffect(() => {
    if (screen.current === view.name) return
    screen.current = view.name
    window.scrollTo(0, 0)
    header.current?.focus({ preventScroll: true })
  }, [view.name])

  const archived = entries.filter((entry) => entry.archived)
  const active = entries.filter((entry) => !entry.archived)
  const shown = shelf === "archive" ? archived : active
  const editing = view.name === "studio" ? entries.find((entry) => entry.campaign.id === view.draft.id) : undefined
  const unsaved = view.name === "studio" && view.draft !== (editing?.campaign ?? view.start)
  const settingChanges = countAll(settings)

  const patch = (id: string, change: Partial<Entry>) => setEntries((list) => list.map((entry) => (entry.campaign.id === id ? { ...entry, ...change } : entry)))
  /** Changes the campaign in the list, or puts a new one on top. */
  const store = (campaign: Campaign, change: Partial<Entry> = {}) =>
    setEntries((list) =>
      list.some((entry) => entry.campaign.id === campaign.id)
        ? list.map((entry) => (entry.campaign.id === campaign.id ? { ...entry, campaign, ...change } : entry))
        : [{ campaign, schedule: null, views: 0, clicks: 0, ...change }, ...list]
    )
  const open = (campaign: Campaign) => setView({ name: "studio", draft: campaign, start: campaign })
  /** For when a row leaves with the button that was pressed. Waits until its menu has let go of the focus. */
  const focusTitle = () => window.setTimeout(() => header.current?.focus({ preventScroll: true }))
  const closeDialog = () => setDialog((current) => current && { ...current, open: false })

  function create(design: Campaign | undefined) {
    const { color, radius } = settings.saved.look
    const blank = { ...blankCampaign, radius, theme: { ...blankCampaign.theme, accent: color } }
    open({ ...(design ?? blank), id: `c${nextId.current++}` })
  }

  /** Leaving asks nothing: the way back is in the toast. */
  function leave() {
    if (unsaved && !saving) {
      const back = () => {
        setSection("campaigns")
        setView(view)
      }
      toast("Değişiklikler kaydedilmedi", { action: { label: "Düzenlemeye dön", onClick: back } })
    }
    setShelf("active")
    setView({ name: "list" })
  }

  async function saveDraft(campaign: Campaign) {
    setSaving(true)
    await wait(700)
    store(campaign)
    setSaving(false)
    toast.success("Taslak kaydedildi")
  }

  const rowActions: Record<RowAction, (entry: Entry) => void> = {
    edit: ({ campaign }) => open(campaign),
    pause: ({ campaign, paused }) => patch(campaign.id, { paused: !paused }),
    duplicate: ({ campaign }) => {
      const copy: Entry = { campaign: { ...campaign, id: `c${nextId.current++}`, name: `${campaign.name} kopyası` }, schedule: null, views: 0, clicks: 0 }
      setEntries((list) => list.flatMap((entry) => (entry.campaign.id === campaign.id ? [entry, copy] : [entry])))
      toast.success("Kopya taslak olarak eklendi")
    },
    archive: ({ campaign }) => {
      patch(campaign.id, { archived: true })
      focusTitle()
      toast(`${campaign.name || "Kampanya"} arşivlendi`, { action: { label: "Geri al", onClick: () => patch(campaign.id, { archived: false }) } })
    },
    restore: ({ campaign, schedule }) => {
      // A campaign that ran before must not go live again by itself.
      patch(campaign.id, { archived: false, paused: schedule !== null })
      focusTitle()
      toast.success(schedule ? "Arşivden çıktı, duraklatılmış bekliyor" : "Taslaklara döndü")
    },
    delete: (entry) => setDialog({ kind: "delete", entry, open: true }),
  }

  const title = { tabIndex: -1, ref: header, className: "outline-none" }

  return (
    <Page width="wide" className="pb-24">
      <PageNav
        value={section}
        onValueChange={(next) => {
          // The open section's own tab leads back to its list.
          if (next === section && view.name !== "list") leave()
          setSection(next)
        }}
        items={[
          { value: "campaigns", label: "Kampanyalar" },
          { value: "settings", label: "Ayarlar", badge: settingChanges ? <span aria-label={`${settingChanges} kaydedilmemiş değişiklik`}>{settingChanges}</span> : undefined },
        ]}
      />

      {section === "settings" && (
        <>
          <PageHeader {...title} title="Ayarlar" />
          <SettingsScreen value={settings} onValueChange={setSettings} emails={emails} onEmailsDelete={() => setEmails(0)} />
        </>
      )}

      {section === "campaigns" && view.name === "list" && (
        <>
          <PageHeader
            {...title}
            title="Kampanyalar"
            actions={
              entries.length > 0 && (
                <Button type="button" onClick={() => setView({ name: "gallery" })}>
                  <PlusIcon data-icon="inline-start" />
                  Kampanya oluştur
                </Button>
              )
            }
          />
          {entries.length === 0 ? (
            <EmptyState
              size="page"
              media={<MegaphoneIcon />}
              title="Henüz kampanya yok"
              description="Hazır bir tasarımla başlayın, birkaç dakikada yayına alın."
              actions={<Button type="button" onClick={() => setView({ name: "gallery" })}>Tasarım seç</Button>}
            />
          ) : (
            <div className="flex flex-col items-start gap-4">
              <SegmentedControl
                aria-label="Kampanya listesi"
                value={shelf}
                onValueChange={setShelf}
                options={[
                  { value: "active", label: "Etkin", badge: active.length },
                  { value: "archive", label: "Arşiv", badge: archived.length },
                ]}
              />
              {shown.length === 0 ? (
                <EmptyState
                  media={<ArchiveIcon />}
                  title={shelf === "archive" ? "Arşiv boş" : "Etkin kampanya yok"}
                  description={shelf === "archive" ? "Arşivlediğiniz kampanyalar sonuçlarıyla burada durur." : "Kampanyalarınızın hepsi arşivde."}
                />
              ) : (
                <ul className="@container flex w-full flex-col gap-3">
                  {shown.map((entry) => (
                    <li key={entry.campaign.id}>
                      <CampaignRow entry={entry} onAction={(action) => rowActions[action](entry)} />
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}
        </>
      )}

      {section === "campaigns" && view.name === "gallery" && (
        <>
          <PageHeader {...title} title="Tasarım seçin" description="Yazıları, renkleri ve kuralları sonra değiştirebilirsiniz." back={{ label: "Kampanyalara dön", onClick: leave }} />
          <GalleryLayout
            blank={{ title: "Boş başla", description: "Öğeleri kendiniz ekleyin" }}
            items={designs.map(({ campaign, ...design }) => ({ ...design, id: campaign.id, title: campaign.name, preview: <Miniature campaign={campaign} className="size-full" /> }))}
            onPick={(item) => create(designs.find(({ campaign }) => campaign.id === item?.id)?.campaign)}
          />
        </>
      )}

      {section === "campaigns" && view.name === "studio" && (
        <>
          <PageHeader
            {...title}
            title="Kampanyayı düzenle"
            badges={<EntryBadge entry={editing ?? { schedule: null }} />}
            description={editing?.schedule ? "Mağazadaki hali, siz yeniden yayınlayana kadar değişmez." : undefined}
            back={{ label: "Kampanyalara dön", onClick: leave }}
          />
          <CampaignStudio
            value={view.draft}
            onValueChange={(draft) => setView({ ...view, draft })}
            // In your app: store the file and return its address.
            onImageUpload={(file) => wait(600).then(() => URL.createObjectURL(file))}
            palettes={palettes}
            fonts={fonts}
            links={links}
            products={cart}
            now={now}
            actions={
              <>
                {!editing?.schedule && (
                  <Button type="button" size="sm" variant="outline" loading={saving} onClick={() => saveDraft(view.draft)}>
                    Kaydet
                  </Button>
                )}
                <Button
                  id="campaign-publish"
                  type="button"
                  size="sm"
                  disabled={saving}
                  onClick={() => setDialog({ kind: "publish", open: true, entry: { schedule: null, views: 0, clicks: 0, ...editing, campaign: view.draft } })}
                >
                  <RocketIcon data-icon="inline-start" className="max-sm:hidden" />
                  Yayınla
                </Button>
              </>
            }
          />
        </>
      )}

      {/* One dialog for both questions. Its content stays while it closes, so the panel does not empty on the way out. */}
      <Dialog open={dialog?.open ?? false} onOpenChange={(next) => !next && closeDialog()}>
        <DialogContent
          className={dialog?.kind === "publish" ? "sm:max-w-xl" : "sm:max-w-md"}
          // Opened without a DialogTrigger: back to the button it came from, or to the title when that button is gone.
          onCloseAutoFocus={(event) => {
            event.preventDefault()
            const button = document.getElementById(dialog?.kind === "publish" ? "campaign-publish" : `campaign-menu-${dialog?.entry.campaign.id}`)
            ;(button ?? header.current)?.focus({ preventScroll: true })
          }}
        >
          {dialog?.kind === "publish" && (
            <PublishPanel
              entry={dialog.entry}
              onClose={closeDialog}
              // Stored here, before "Yayında" is read: closing the dialog early must not lose it.
              onPublish={(schedule) => wait(1100).then(() => store(dialog.entry.campaign, { schedule, paused: false }))}
              onDone={() => {
                closeDialog()
                setShelf("active")
                setView({ name: "list" })
              }}
            />
          )}
          {dialog?.kind === "delete" && (
            <DeletePanel
              entry={dialog.entry}
              onClose={closeDialog}
              onDelete={() => wait(900).then(() => setEntries((list) => list.filter((entry) => entry.campaign.id !== dialog.entry.campaign.id)))}
            />
          )}
        </DialogContent>
      </Dialog>
    </Page>
  )
}

function EntryBadge({ entry }: { entry: Pick<Entry, "schedule" | "paused" | "archived"> }) {
  const { label, status } = entryStatus(entry)
  return (
    <AnimatedBadge status={status} media="dot">
      {label}
    </AnimatedBadge>
  )
}

type RowAction = "edit" | "pause" | "duplicate" | "archive" | "restore" | "delete"

function CampaignRow({ entry, onAction }: { entry: Entry; onAction: (action: RowAction) => void }) {
  const { campaign, schedule, paused, archived, views, clicks } = entry
  const name = campaign.name || "Adsız kampanya"
  const upcoming = !archived && schedule?.start && schedule.start > now ? schedule.start : null

  return (
    <Card className="gap-4 p-3 @3xl:flex-row @3xl:items-center @3xl:gap-5 @3xl:pr-4">
      <Miniature campaign={campaign} className="light h-40 shrink-0 rounded-lg bg-muted @3xl:h-32 @3xl:w-48" />
      <div className="flex min-w-0 flex-1 flex-col gap-1 px-1 @3xl:px-0">
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
          <h2 className="min-w-0 text-[15px] font-semibold break-words">{name}</h2>
          <EntryBadge entry={entry} />
        </div>
        <p className="text-[13px] text-pretty text-muted-foreground">{describeRules(campaign.rules)}</p>
        {upcoming && <p className="text-[13px] text-muted-foreground">Başlangıç: {moment.format(upcoming)}</p>}
      </div>
      <div className="flex items-end justify-between gap-6 px-1 @3xl:items-center @3xl:px-0">
        <dl className={cn("grid grid-cols-[auto_auto] gap-6 @3xl:grid-cols-[5rem_6.5rem] @3xl:text-right", views === 0 && "@max-3xl:hidden")}>
          <div>
            <dt className="text-[13px] text-muted-foreground">Gösterim</dt>
            <dd className="font-medium tabular-nums">{views ? formatCount(views) : "–"}</dd>
          </div>
          <div>
            <dt className="text-[13px] text-muted-foreground">Tıklama</dt>
            <dd className="font-medium tabular-nums">{views ? `${formatCount(clicks)} (${rate.format(clicks / views)})` : "–"}</dd>
          </div>
        </dl>
        <div className="ml-auto flex items-center gap-1">
          <Button type="button" variant="outline" size="sm" aria-label={`${name}: ${archived ? "arşivden çıkar" : "düzenle"}`} onClick={() => onAction(archived ? "restore" : "edit")}>
            {archived ? "Arşivden çıkar" : "Düzenle"}
          </Button>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button id={`campaign-menu-${campaign.id}`} type="button" variant="ghost" size="icon-sm" aria-label={`${name}: diğer işlemler`}>
                <MoreHorizontalIcon />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-44">
              {entryStatus(entry).running && (
                <DropdownMenuItem onSelect={() => onAction("pause")}>
                  {paused ? <PlayIcon /> : <PauseIcon />}
                  {paused ? "Sürdür" : "Duraklat"}
                </DropdownMenuItem>
              )}
              {!archived && (
                <>
                  <DropdownMenuItem onSelect={() => onAction("duplicate")}>
                    <CopyIcon />
                    Çoğalt
                  </DropdownMenuItem>
                  <DropdownMenuItem onSelect={() => onAction("archive")}>
                    <ArchiveIcon />
                    Arşivle
                  </DropdownMenuItem>
                  <DropdownMenuSeparator />
                </>
              )}
              <DropdownMenuItem variant="destructive" onSelect={() => onAction("delete")}>
                <Trash2Icon />
                Sil
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>
    </Card>
  )
}

type PublishPanelProps = { entry: Entry; onClose: () => void; onPublish: (schedule: Schedule) => Promise<void>; onDone: () => void }

/** The last look before going live: the design, what the check found, and when it runs. */
function PublishPanel({ entry: { campaign, schedule: planned }, onClose, onPublish, onDone }: PublishPanelProps) {
  const [schedule, setSchedule] = React.useState<Schedule>(planned ?? { start: null, end: null })
  const { state } = scheduleStatus(schedule, now)
  const later = state === "scheduled"
  // In your app the server runs the same check again and refuses what is blocked.
  const checks = checkCampaign(campaign, schedule.start && schedule.start > now ? schedule.start : now)
  const warnings = checks.filter((check) => !check.ok && !check.blocking).length
  const blocked = checks.some((check) => !check.ok && check.blocking) || state === "invalid" || state === "ended"

  return (
    <>
      <DialogHeader>
        <DialogTitle className="pr-8 leading-snug">{campaign.name || "Adsız kampanya"}</DialogTitle>
        <DialogDescription>{describeRules(campaign.rules)}</DialogDescription>
      </DialogHeader>
      <div className="grid items-center gap-4 sm:grid-cols-[13rem_1fr]">
        <Miniature campaign={campaign} className="light h-40 rounded-lg bg-muted sm:h-48" />
        <ul className="flex flex-col gap-2 text-[13px]">
          {checks.map(({ id, ok, blocking, text }) => {
            const Icon = ok ? CircleCheckIcon : blocking ? CircleAlertIcon : TriangleAlertIcon
            return (
              <li key={id} className={cn("flex items-start gap-2", !ok && (blocking ? "text-danger-subtle-foreground" : "text-warning-subtle-foreground"))}>
                <Icon aria-label={ok ? "Tamam" : blocking ? "Engel" : "Uyarı"} className={cn("mt-0.5 size-4 shrink-0", ok && "text-success")} />
                {text}
              </li>
            )
          })}
        </ul>
      </div>
      <ScheduleField value={schedule} onValueChange={setSchedule} published={false} now={now} />
      {/* On a phone two dates make the dialog scroll; the buttons stay in sight. */}
      <DialogFooter className="sticky -bottom-4 z-10 bg-muted">
        <ConfirmMorph
          color="neutral"
          // Nothing to ask about: one press publishes.
          direct={warnings === 0}
          disabled={blocked}
          label={later ? "Planla" : "Yayınla"}
          question={`${warnings} uyarı var, yine de ${later ? "planlansın" : "yayınlansın"} mı?`}
          confirmLabel={later ? "Evet, planla" : "Evet, yayınla"}
          pendingLabel={later ? "Planlanıyor" : "Yayınlanıyor"}
          doneLabel={later ? "Planlandı" : "Yayında"}
          onConfirm={() => onPublish(schedule)}
          onDone={onDone}
        >
          <Button type="button" variant="ghost" onClick={onClose}>Düzenlemeye dön</Button>
        </ConfirmMorph>
      </DialogFooter>
    </>
  )
}

function DeletePanel({ entry: { campaign, views }, onClose, onDelete }: { entry: Entry; onClose: () => void; onDelete: () => Promise<void> }) {
  return (
    <>
      <DialogHeader>
        <DialogTitle className="pr-8 leading-snug">{campaign.name || "Adsız kampanya"}</DialogTitle>
        <DialogDescription>{views > 0 ? `${formatCount(views)} kez gösterildi. Silerseniz sonuçları da gider. Sonuçları saklamak için arşivleyin.` : "Mağazada hiç gösterilmedi."}</DialogDescription>
      </DialogHeader>
      <DialogFooter>
        <ConfirmMorph
          label="Kampanyayı sil"
          question={views > 0 ? "Sonuçlarıyla birlikte silinsin mi?" : "Kalıcı olarak silinsin mi?"}
          confirmLabel="Evet, sil"
          pendingLabel="Siliniyor"
          doneLabel="Silindi"
          onConfirm={onDelete}
          onDone={onClose}
        >
          <Button type="button" variant="ghost" onClick={onClose}>Kapat</Button>
        </ConfirmMorph>
      </DialogFooter>
    </>
  )
}

type Settings = {
  general: { oneAtATime: boolean; skipOwnVisits: boolean }
  look: { color: string; radius: number }
  reminder: { active: boolean; text: string }
  hours: WeeklySchedule
}
type SettingsState = { saved: Settings; draft: Settings }

const settingKeys = ["general", "look", "reminder", "hours"] as const
const settingLabels = { general: "Genel", look: "Görünüm", reminder: "Sepet hatırlatması", hours: "Gönderim saatleri" }
const workday = [{ from: "09:00", to: "18:00" }]
const initialSettings: Settings = {
  general: { oneAtATime: true, skipOwnVisits: false },
  look: { color: palettes[1].theme.accent, radius: 12 },
  reminder: { active: true, text: "Merhaba {ad}, sepetinizde {urun} sizi bekliyor: {baglanti}" },
  hours: { monday: workday, tuesday: workday, wednesday: workday, thursday: workday, friday: workday, saturday: [], sunday: [] },
}
const variables = [
  { id: "ad", label: "Müşteri adı" },
  { id: "urun", label: "Ürün" },
  { id: "baglanti", label: "Sepet bağlantısı" },
]
const sample = { ad: "Elif", urun: "Keten gömlek", baglanti: "magaza.example/s/81" }

/** How many settings of one section differ from the saved ones. */
function countChanges(draft: object, saved: object) {
  const before = new Map(Object.entries(saved))
  return Object.entries(draft).filter(([key, value]) => JSON.stringify(value) !== JSON.stringify(before.get(key))).length
}

const countAll = ({ saved, draft }: SettingsState) => settingKeys.reduce((sum, key) => sum + countChanges(draft[key], saved[key]), 0)

type SettingsScreenProps = { value: SettingsState; onValueChange: React.Dispatch<React.SetStateAction<SettingsState>>; emails: number; onEmailsDelete: () => void }

function SettingsScreen({ value, onValueChange, emails, onEmailsDelete }: SettingsScreenProps) {
  const [saving, setSaving] = React.useState(false)
  const { saved, draft } = value
  const { general, look, reminder, hours } = draft
  const set = <K extends keyof Settings>(key: K, patch: Partial<Settings[K]>) => onValueChange((current) => ({ ...current, draft: { ...current.draft, [key]: { ...current.draft[key], ...patch } } }))
  const sections = settingKeys.map((id) => ({ id, label: settingLabels[id], changes: countChanges(draft[id], saved[id]) }))
  const total = countAll(value)

  async function save() {
    setSaving(true)
    await wait(800)
    onValueChange((current) => ({ ...current, saved: draft }))
    setSaving(false)
    toast.success("Ayarlar kaydedildi")
  }

  return (
    <>
      {/* 45px: the PageNav that stays at the top. */}
      <SettingsLayout offset={45} sections={[...sections, { id: "data", label: "Veriler" }]} className="w-full max-w-4xl">
        <SettingsLayoutSection id="general" title={settingLabels.general}>
          <div className="divide-y">
            <SettingRow
              htmlFor="set-one"
              title="Aynı ziyarette tek kampanya göster"
              description="Birden fazlası uyarsa listede üstte olan gösterilir."
              control={<Switch id="set-one" checked={general.oneAtATime} onCheckedChange={(oneAtATime) => set("general", { oneAtATime })} />}
            />
            <SettingRow
              htmlFor="set-visits"
              title="Kendi ziyaretlerimi sayma"
              description="Siz ve ekibiniz gösterim ve tıklamalara katılmaz."
              control={<Switch id="set-visits" checked={general.skipOwnVisits} onCheckedChange={(skipOwnVisits) => set("general", { skipOwnVisits })} />}
            />
          </div>
        </SettingsLayoutSection>

        <SettingsLayoutSection id="look" title={settingLabels.look} description="Boş başlayan kampanyalar bu değerlerle açılır. Var olanlar değişmez.">
          <div className="grid gap-5 sm:grid-cols-2">
            <Field>
              <FieldLabel htmlFor="set-color">Buton rengi</FieldLabel>
              <ColorPicker id="set-color" label="Buton rengi" value={look.color} onValueChange={(color) => set("look", { color })} />
            </Field>
            <SliderField label="Köşe yuvarlaklığı" unit="px" max={32} value={look.radius} onValueChange={(radius) => set("look", { radius })} />
          </div>
        </SettingsLayoutSection>

        <SettingsLayoutSection id="reminder" title={settingLabels.reminder} description="Sepeti yarım kalan ve izin veren müşterilere SMS ile gider.">
          <div className="flex flex-col gap-5">
            <SettingRow
              htmlFor="set-reminder"
              title="Hatırlatma gönder"
              description="Sepet bırakıldıktan 1 saat sonra."
              control={<Switch id="set-reminder" checked={reminder.active} onCheckedChange={(active) => set("reminder", { active })} />}
            />
            <TemplateEditor label="Mesaj" rows={3} sender="Örnek Mağaza" value={reminder.text} onValueChange={(text) => set("reminder", { text })} variables={variables} values={sample} />
          </div>
        </SettingsLayoutSection>

        <SettingsLayoutSection id="hours" title={settingLabels.hours} description="Bu saatlerin dışında biriken mesajlar ilk açık saatte gider.">
          <WeeklyHours value={hours} onValueChange={(next) => set("hours", next)} />
        </SettingsLayoutSection>

        <SettingsLayoutSection id="data" title="Veriler" tone="danger">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex min-w-0 flex-[1_1_14rem] flex-col gap-0.5">
              <p className="text-sm font-medium">Toplanan e-postaları sil</p>
              <p className="text-[13px] text-muted-foreground">{emails > 0 ? `${formatCount(emails)} adres kalıcı olarak silinir, geri getirilemez.` : "Kayıtlı e-posta adresi yok."}</p>
            </div>
            <HoldButton
              label="Adresleri sil"
              pendingLabel="Siliniyor"
              doneLabel="Silindi"
              consequence={`${formatCount(emails)} e-posta adresi kalıcı olarak silinir ve geri getirilemez.`}
              disabled={emails === 0}
              onConfirm={() => wait(1200).then(onEmailsDelete)}
            />
          </div>
        </SettingsLayoutSection>
      </SettingsLayout>
      <UnsavedBar open={total > 0} saving={saving} message={`${total} değişiklik kaydedilmedi`} onSave={save} onDiscard={() => onValueChange({ saved, draft: saved })} />
    </>
  )
}
