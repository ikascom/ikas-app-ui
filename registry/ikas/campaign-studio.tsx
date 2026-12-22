"use client"

import * as React from "react"
import { format } from "date-fns"
import { ArrowDownIcon, ArrowUpIcon, CheckIcon, CopyIcon, EyeIcon, ImageIcon, LinkIcon, MinusIcon, PaletteIcon, PlusIcon, TimerIcon, Trash2Icon, type LucideIcon } from "lucide-react"
import { RadioGroup as RadioGroupPrimitive, Toolbar as ToolbarPrimitive } from "radix-ui"

import {
  blankCampaign,
  campaignHero,
  isSafeLink,
  parseEnd,
  type Campaign,
  type CampaignBlock,
  type CampaignBlockKind,
  type CampaignLayout,
  type CampaignPlacement,
  type CampaignProduct,
  type CampaignTheme,
} from "@/lib/campaign-content"
import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { SliderField } from "@/components/ui/slider"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"
import { CampaignBlockView, CampaignPopup, campaignBlocks, type CampaignPopupLabels } from "@/components/ikas/campaign-popup"
import { ColorPicker } from "@/components/ikas/color-picker"
import { DatePicker } from "@/components/ikas/date-picker"
import { DisplayRules, type DisplayRulesLabels } from "@/components/ikas/display-rules"
import { SegmentedControl } from "@/components/ikas/segmented-control"
import {
  DesignText,
  HistoryButtons,
  ImageField,
  LinkField,
  partFrame,
  ShrinkToFit,
  StudioButton,
  StudioError,
  studioRoot,
  undoWithKeys,
  useFocusNext,
  useStudioAction,
  useStudioHistory,
  useStudioSize,
  type ImageFieldLabels,
  type StudioLink,
} from "@/components/ikas/studio-kit"

type CampaignPalette = { name: string; theme: CampaignTheme }

type CampaignFont = {
  label: string
  /** CSS font-family with a fallback, e.g. "Georgia, serif". Your app loads the font. Leave it out for the font of the page. */
  family?: string
  /** Weight of titles in this font, 600 when left out. */
  weight?: number
}

type CampaignStudioLabels = {
  /** Accessible name of the campaign's name field. */
  name: string
  save: string
  saveFailed: string
  uploadFailed: string
  undo: string
  redo: string
  /** Accessible name of the dock while nothing is selected. */
  dock: string
  /** Accessible name of the dock while a part is selected. */
  partDock: (part: string) => string
  /** Accessible name of a part that is selected first and typed in the dock, as on a phone. */
  selectPart: (part: string, text: string) => string
  add: string
  /** In the popup while it has no parts. */
  empty: string
  design: string
  rules: string
  smaller: string
  larger: string
  moveUp: string
  moveDown: string
  duplicate: string
  remove: string
  done: string
  image: string
  link: string
  endsAt: string
  endDay: string
  endTime: string
  /** Under the end when it is already over. */
  endPast: string
  /** Under the address of a button while it is empty. */
  linkEmpty: string
  /** Under an address that cannot be used. */
  linkInvalid: string
  /** Name of a tool whose panel still waits for an answer. */
  missing: (tool: string) => string
  /** Name of each kind of part. */
  parts: Record<CampaignBlockKind, string>
  /** What is typed in each kind of part. */
  fields: Record<CampaignBlockKind, string>
  palettes: string
  palette: (name: string) => string
  background: string
  text: string
  accent: string
  layout: string
  layouts: Record<CampaignLayout, string>
  placement: string
  placements: Record<CampaignPlacement, string>
  headingFont: string
  align: string
  alignLeft: string
  alignCenter: string
  width: string
  radius: string
  /** Words inside the popup. */
  popup?: Partial<CampaignPopupLabels>
  /** Texts of the display rules. */
  displayRules?: Partial<DisplayRulesLabels>
  /** Texts of the picture panel. */
  imageField?: Partial<ImageFieldLabels>
}

const allKinds = Object.keys(campaignBlocks) as CampaignBlockKind[]
const partTexts = (key: "label" | "field") => Object.fromEntries(allKinds.map((kind) => [kind, campaignBlocks[kind][key]])) as Record<CampaignBlockKind, string>

const defaultLabels: CampaignStudioLabels = {
  name: "Kampanya adı",
  save: "Kaydet",
  saveFailed: "Kampanya kaydedilemedi",
  uploadFailed: "Görsel yüklenemedi",
  undo: "Geri al",
  redo: "Yinele",
  dock: "Kampanya araçları",
  partDock: (part) => `${part} araçları`,
  selectPart: (part, text) => `${part}: ${text || "boş"}`,
  add: "Öğe ekle",
  empty: "Popup boş. Öğe ekleyerek başlayın.",
  design: "Görünüm",
  rules: "Gösterim",
  smaller: "Küçült",
  larger: "Büyüt",
  moveUp: "Yukarı al",
  moveDown: "Aşağı al",
  duplicate: "Çoğalt",
  remove: "Kaldır",
  done: "Bitti",
  image: "Görseli seç",
  link: "Bağlantı",
  endsAt: "Bitiş zamanı",
  endDay: "Bitiş günü",
  endTime: "Bitiş saati",
  endPast: "Bitiş geçmişte kaldı. İleri bir zaman seçin.",
  linkEmpty: "Butonun gideceği yer eksik.",
  linkInvalid: "Bu adres kullanılamaz. https:// ya da / ile başlayan bir adres yazın.",
  missing: (tool) => `${tool}, eksik`,
  parts: partTexts("label"),
  fields: partTexts("field"),
  palettes: "Hazır renkler",
  palette: (name) => `${name} renkleri`,
  background: "Zemin",
  text: "Yazı",
  accent: "Buton",
  layout: "Düzen",
  layouts: { stack: "Üst üste", cover: "Kapak", full: "Tam görsel", side: "Yan yana" },
  placement: "Konum",
  placements: { center: "Ortada", corner: "Köşede", bottom: "Altta" },
  headingFont: "Başlık yazısı",
  align: "Hizalama",
  alignLeft: "Sola",
  alignCenter: "Ortaya",
  width: "Genişlik",
  radius: "Köşe yuvarlaklığı",
}

const placements: Record<CampaignPlacement, string> = { center: "items-center justify-center", corner: "items-end justify-end", bottom: "items-end justify-center" }

type CampaignStudioProps = Omit<React.ComponentProps<"div">, "defaultValue" | "onChange" | "children"> & {
  /** The campaign, when the app keeps it. Leave it out and give `defaultValue` to let the studio keep it. Another campaign starts a new undo history. */
  value?: Campaign
  /** The campaign the studio starts from when `value` is not given. */
  defaultValue?: Campaign
  /** Called with the whole campaign on every edit, undo and redo. */
  onValueChange?: (campaign: Campaign) => void
  /** Saves the campaign. Reject to show the message of the `Error` with a retry; what was typed stays. Without it there is no save button. */
  onSave?: (campaign: Campaign) => Promise<void>
  /** Stores a picture and resolves with its address. Reject to show why it failed. Without it pictures cannot be uploaded. */
  onImageUpload?: (file: File) => Promise<string>
  /** More buttons next to Save, e.g. Publish. */
  actions?: React.ReactNode
  /** Ready-made color sets. */
  palettes?: CampaignPalette[]
  /** Fonts to choose from for titles. With fewer than two there is no choice. */
  fonts?: CampaignFont[]
  /** Pages a button can go to. Without them an address is typed. */
  links?: StudioLink[]
  /** Parts that can be added, in menu order. */
  kinds?: CampaignBlockKind[]
  /** What a new part starts with, by kind, e.g. your own coupon code. */
  newBlocks?: Partial<Record<CampaignBlockKind, Partial<Omit<CampaignBlock, "id" | "kind">>>>
  /** Sample cart lines for the `products` part. */
  products?: CampaignProduct[]
  /** Current time, for the countdown. It stands still at this moment. */
  now?: Date
  /** Writes the prices. */
  formatMoney?: (value: number) => string
  /** What stands behind the popup, e.g. a picture of the store. A neutral store page when left out. */
  backdrop?: React.ReactNode
  /** Height of the stage in pixels. */
  height?: number
  /** Replaces the built-in Turkish texts. */
  labels?: Partial<CampaignStudioLabels>
}

/**
 * Popup editor without side panels. Text is typed on the popup itself; everything else is in one dock that never moves
 * and never has more than six controls: about the selected part, or three questions about the whole campaign.
 */
function CampaignStudio({
  value,
  defaultValue = blankCampaign,
  onValueChange,
  onSave,
  onImageUpload,
  actions,
  palettes = [],
  fonts = [],
  links,
  kinds = allKinds,
  newBlocks,
  products,
  now,
  formatMoney,
  backdrop,
  height = 620,
  labels: labelsProp,
  className,
  onKeyDown,
  ...props
}: CampaignStudioProps) {
  const labels = { ...defaultLabels, ...labelsProp }
  const root = React.useRef<HTMLDivElement>(null)
  const dock = React.useRef<HTMLDivElement>(null)
  const { narrow, touch } = useStudioSize(root)
  const focusNext = useFocusNext(root)
  const history = useStudioHistory({ value, initial: defaultValue, onValueChange })
  const saving = useStudioAction()
  const uploading = useStudioAction(history.session)
  // Never reuse a removed block's id: an earlier upload can still finish or be retried.
  const issued = React.useRef(new Set<string>())
  // What runs later calls the handlers of that moment, not the ones of the render it started in.
  const handlers = React.useRef({ onSave })
  React.useLayoutEffect(() => {
    handlers.current = { onSave }
  })
  const [selected, setSelected] = React.useState<string | null>(null)
  const [adding, setAdding] = React.useState(false)
  const campaign = history.value
  const { blocks } = campaign
  const active = blocks.find((block) => block.id === selected)
  // The picture that covers an edge stands outside the order, so moving goes by what is seen.
  const hero = campaignHero(campaign)
  const order = blocks.filter((block) => block !== hero)
  const place = active ? order.indexOf(active) : -1

  // On a phone the dock may be under the fold when a part is tapped.
  React.useEffect(() => {
    if (selected && narrow) dock.current?.scrollIntoView({ block: "nearest" })
  }, [selected, narrow])

  const update = (patch: Partial<Campaign>, tag?: string) => history.set((campaign) => ({ ...campaign, ...patch }), tag)
  const updateBlock = (id: string, patch: Partial<CampaignBlock>, tag?: string) =>
    history.set((campaign) => ({ ...campaign, blocks: campaign.blocks.map((block) => (block.id === id ? { ...block, ...patch } : block)) }), tag && `${id}.${tag}`)

  function select(id: string | null) {
    if (id === selected) return
    history.seal()
    setSelected(id)
  }

  /** Back to the three questions, with the focus on the first of them. */
  function leave() {
    select(null)
    focusNext("[data-dock] button")
  }

  function insert(kind: CampaignBlockKind, from?: CampaignBlock) {
    let count = blocks.length + 1
    while (issued.current.has(`oge-${count}`) || blocks.some((block) => block.id === `oge-${count}`)) count++
    issued.current.add(`oge-${count}`)
    const { text, size } = campaignBlocks[kind]
    const block: CampaignBlock = from ? { ...from, id: `oge-${count}` } : { text, size, ...newBlocks?.[kind], id: `oge-${count}`, kind }
    const at = from ? blocks.indexOf(from) + 1 : blocks.length
    update({ blocks: [...blocks.slice(0, at), block, ...blocks.slice(at)] })
    setAdding(false)
    setSelected(block.id)
    focusNext(partSelector(block.id))
  }

  function move(step: 1 | -1) {
    const other = order[place + step]
    if (!active || !other) return
    update({ blocks: blocks.map((block) => (block === active ? other : block === other ? active : block)) })
  }

  function remove(id: string) {
    update({ blocks: blocks.filter((block) => block.id !== id) })
    leave()
  }

  function save() {
    const [record, value, first] = [history.track(), history.latest(), onSave]
    // A retry sends what is on screen now; after a switch it still belongs to the campaign it was pressed on.
    saving.run(async () => {
      const now = record()
      await (now ? handlers.current.onSave?.(now) : first?.(value))
    })
  }

  function upload(id: string, file: File) {
    if (!onImageUpload) return
    const record = history.track()
    issued.current.add(id)
    uploading.run(async () => {
      const image = await onImageUpload(file)
      // Another record is open by now, or the part is gone: this picture has no place here.
      if (record()?.blocks.some((block) => block.id === id)) updateBlock(id, { image })
    })
  }

  const kindOf = active && campaignBlocks[active.kind]
  const resize = (step: 1 | -1) => {
    if (active && kindOf) updateBlock(active.id, { size: Math.min(kindOf.max, Math.max(kindOf.min, active.size + step * kindOf.step)) }, "size")
  }
  const popupProps = { products, now, formatMoney, labels: labels.popup }

  return (
    <div
      ref={root}
      data-slot="campaign-studio"
      className={cn("flex w-full flex-col overflow-hidden rounded-xl bg-card shadow-card outline-none", className)}
      onKeyDown={(event) => {
        onKeyDown?.(event)
        if (event.defaultPrevented || undoWithKeys(event, history)) return
        // Menus and panels are drawn elsewhere on the page; their Escape only closes them.
        if (!event.currentTarget.contains(event.target as Node)) return
        if (event.key === "Escape" && active) {
          event.stopPropagation()
          leave()
        } else if (event.key === "F10" && event.altKey && active) {
          event.preventDefault()
          focusNext("[data-dock] button")
        }
      }}
      {...studioRoot}
      {...props}
    >
      <div className="flex min-h-13 items-center gap-1 border-b px-3 py-2">
        <Input aria-label={labels.name} value={campaign.name} onChange={(event) => update({ name: event.target.value }, "name")} onBlur={history.seal} className="mr-auto h-8 max-w-64 min-w-0 flex-1 border-transparent bg-transparent px-2 font-medium text-ellipsis shadow-none dark:bg-transparent" />
        <HistoryButtons history={history} undoLabel={labels.undo} redoLabel={labels.redo} />
        {(actions || onSave) && (
          <div className="ml-1 flex shrink-0 items-center gap-2">
            {actions}
            {onSave && (
              /* Next to your own action, usually publishing, saving steps back: one solid button at a time. */
              <Button type="button" size="sm" variant={actions ? "outline" : "solid"} className={cn(actions && "order-first")} loading={saving.pending} onClick={save}>
                {labels.save}
              </Button>
            )}
          </div>
        )}
      </div>
      <StudioError action={saving} title={labels.saveFailed} className="border-b p-3" />
      <StudioError action={uploading} title={labels.uploadFailed} className="border-b p-3" />

      <div className="relative flex flex-col bg-muted" style={{ height }}>
        {/* `light`: the store keeps its own look whatever theme the panel is in. */}
        <div className="light relative isolate min-h-0 flex-1 overflow-hidden bg-card text-foreground">
          <div aria-hidden inert className="absolute inset-0 -z-10 overflow-hidden">
            {backdrop ?? <StoreBackdrop narrow={narrow} />}
          </div>
          {/* A click next to the popup clears the selection; Escape does the same for keyboards. */}
          <div
            className={cn("absolute inset-0 flex overflow-y-auto", narrow ? "p-4" : "p-6 pb-24", placements[campaign.placement], campaign.placement === "center" && "bg-black/45")}
            onClick={(event) => event.target === event.currentTarget && select(null)}
          >
            <ShrinkToFit className={campaign.placement === "center" ? "my-auto" : "mt-auto"}>
              {blocks.length === 0 ? (
                <div className="flex h-40 items-center px-6 text-center justify-center text-sm" style={{ width: campaign.width, borderRadius: campaign.radius, background: campaign.theme.background, color: campaign.theme.text }}>
                  {labels.empty}
                </div>
              ) : (
                <CampaignPopup
                  campaign={campaign}
                  compact={narrow}
                  {...popupProps}
                  renderBlock={(block, view, fills) => {
                    const on = block.id === selected
                    const name = labels.parts[block.kind]
                    if (touch || block.kind === "image")
                      return (
                        <button
                          type="button"
                          data-part={block.id}
                          aria-pressed={on}
                          aria-label={labels.selectPart(name, block.text)}
                          onClick={() => select(block.id)}
                          className={cn(partFrame(on, block === hero ? "white" : campaign.theme.background), "block w-full cursor-pointer [text-align:inherit]", fills ? "size-full -outline-offset-4" : "after:absolute after:-inset-1.5")}
                        >
                          {view}
                        </button>
                      )
                    return (
                      // The whole part is the target; the text in it is what gets the caret.
                      <div className={cn(partFrame(on, campaign.theme.background), "cursor-text")} onClick={(event) => event.target instanceof HTMLTextAreaElement || event.currentTarget.querySelector("textarea")?.focus()}>
                        <CampaignBlockView
                          block={block}
                          design={campaign}
                          {...popupProps}
                          slot={<DesignText data-part={block.id} aria-keyshortcuts="Alt+F10" label={labels.fields[block.kind]} value={block.text} onFocus={() => select(block.id)} onValueChange={(text) => updateBlock(block.id, { text }, "text")} />}
                        />
                      </div>
                    )
                  }}
                />
              )}
            </ShrinkToFit>
          </div>
        </div>

        <ToolbarPrimitive.Root
          ref={dock}
          data-dock=""
          aria-label={active ? labels.partDock(labels.parts[active.kind]) : labels.dock}
          className={cn("z-10 flex items-center bg-popover", narrow ? "h-26 flex-col justify-center gap-2 border-t px-2" : "absolute bottom-5 left-1/2 h-12 max-w-[calc(100%-1rem)] -translate-x-1/2 gap-1 rounded-xl px-1.5 shadow-overlay")}
        >
          {active && kindOf ? (
            <React.Fragment key={active.id}>
              {!narrow && !touch && <span className="px-2 text-sm font-medium whitespace-nowrap">{labels.parts[active.kind]}</span>}
              <div className="flex items-center gap-1">
                {!narrow && !touch && <Divider />}
                <Tool label={labels.smaller} disabled={active.size <= kindOf.min} onClick={() => resize(-1)}>
                  <MinusIcon />
                </Tool>
                <span className="w-12 text-center text-[13px] text-muted-foreground tabular-nums">{active.size} px</span>
                <Tool label={labels.larger} disabled={active.size >= kindOf.max} onClick={() => resize(1)}>
                  <PlusIcon />
                </Tool>
                <Divider />
                <Tool label={labels.moveUp} disabled={place <= 0} onClick={() => move(-1)}>
                  <ArrowUpIcon />
                </Tool>
                <Tool label={labels.moveDown} disabled={place < 0 || place === order.length - 1} onClick={() => move(1)}>
                  <ArrowDownIcon />
                </Tool>
                <Divider />
                <OwnTool
                  block={active}
                  labels={labels}
                  links={links}
                  now={now}
                  submits={blocks.some((block) => block.kind === "email")}
                  uploading={uploading.pending}
                  onPick={onImageUpload && ((file) => upload(active.id, file))}
                  onChange={(patch, tag) => updateBlock(active.id, patch, tag)}
                  onDuplicate={() => insert(active.kind, active)}
                />
                <Tool label={labels.remove} onClick={() => remove(active.id)}>
                  <Trash2Icon />
                </Tool>
              </div>
              {touch && (
                <div className={cn("flex items-center gap-2", narrow ? "w-full px-1" : "min-w-0")}>
                  {active.kind === "image" ? (
                    <span className="min-w-0 flex-1 truncate text-sm">{active.text || labels.parts.image}</span>
                  ) : (
                    // 16px on every screen: phones and tablets zoom the page into a smaller field.
                    <Input
                      aria-label={labels.fields[active.kind]}
                      placeholder={labels.fields[active.kind]}
                      value={active.text}
                      onChange={(event) => updateBlock(active.id, { text: event.target.value }, "text")}
                      onKeyDown={(event) => ["ArrowLeft", "ArrowRight", "Home", "End"].includes(event.key) && event.stopPropagation()}
                      className="min-w-0 flex-1 text-base md:text-base"
                    />
                  )}
                  <Button type="button" variant="outline" size="icon" aria-label={labels.done} onClick={leave}>
                    <CheckIcon />
                  </Button>
                </div>
              )}
            </React.Fragment>
          ) : (
            <div className={cn("flex items-center gap-1", narrow && "w-full justify-around")}>
              <Panel
                icon={PlusIcon}
                label={labels.add}
                stacked={narrow}
                open={adding}
                onOpenChange={setAdding}
                onCloseAutoFocus={(event) => {
                  // The new part has the focus; the button this panel came from is gone.
                  if (root.current?.querySelector("[data-part][aria-pressed=true]") || root.current?.contains(document.activeElement)) event.preventDefault()
                }}
                className="grid w-96 grid-cols-3 gap-1 p-2 sm:grid-cols-4"
              >
                {kinds.map((kind) => {
                  const { Icon } = campaignBlocks[kind]
                  return (
                    <button
                      key={kind}
                      type="button"
                      onClick={() => insert(kind)}
                      className="flex flex-col items-center gap-1.5 rounded-lg px-1 py-3 text-center text-xs outline-none hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/30"
                    >
                      <Icon aria-hidden className="size-5 text-icon" />
                      {labels.parts[kind]}
                    </button>
                  )
                })}
              </Panel>
              <Panel icon={PaletteIcon} quiet label={labels.design} stacked={narrow} className="w-80 p-4">
                <DesignPanel campaign={campaign} palettes={palettes} fonts={fonts} labels={labels} onChange={update} />
              </Panel>
              <Panel icon={EyeIcon} label={labels.rules} stacked={narrow} className="w-80 p-4">
                <DisplayRules value={campaign.rules} labels={labels.displayRules} onValueChange={(rules) => update({ rules }, "rules")} />
              </Panel>
            </div>
          )}
        </ToolbarPrimitive.Root>
      </div>
    </div>
  )
}

const partSelector = (id: string) => `[data-part="${CSS.escape(id)}"]`

const Divider = () => <span aria-hidden className="mx-0.5 h-5 w-px shrink-0 bg-border" />

/** A dock button: arrow keys move between them, Tab leaves the dock. */
function Tool(props: React.ComponentProps<typeof StudioButton>) {
  return (
    <ToolbarPrimitive.Button asChild>
      <StudioButton {...props} />
    </ToolbarPrimitive.Button>
  )
}

const panelClass = "max-h-[min(var(--radix-popover-content-available-height),30rem)] max-w-[calc(100vw-1rem)] overflow-y-auto overscroll-contain"

type PanelProps = {
  icon: LucideIcon
  label: string
  /** Icon above the label, for a dock as wide as the screen. */
  stacked: boolean
  open?: boolean
  onOpenChange?: (open: boolean) => void
  /** Where the focus goes when the panel closes. The button, unless the event is prevented. */
  onCloseAutoFocus?: (event: Event) => void
  /** Opens with the focus on the panel itself. For panels whose first control would show its tooltip at once. */
  quiet?: boolean
  className?: string
  children: React.ReactNode
}

/** One of the three questions, answered in a panel above the dock. */
function Panel({ icon: Icon, label, stacked, open, onOpenChange, onCloseAutoFocus, quiet, className, children }: PanelProps) {
  return (
    <Popover open={open} onOpenChange={onOpenChange}>
      <PopoverTrigger asChild>
        <ToolbarPrimitive.Button asChild>
          <Button type="button" variant="ghost" className={cn(stacked && "h-16 flex-1 flex-col gap-1.5 text-[13px]")}>
            <Icon aria-hidden data-icon={stacked ? undefined : "inline-start"} />
            {label}
          </Button>
        </ToolbarPrimitive.Button>
      </PopoverTrigger>
      <PopoverContent
        side="top"
        sideOffset={14}
        collisionPadding={8}
        aria-label={label}
        className={cn(panelClass, className)}
        onCloseAutoFocus={onCloseAutoFocus}
        onOpenAutoFocus={(event) => {
          if (!quiet) return
          event.preventDefault()
          ;(event.currentTarget as HTMLElement).focus()
        }}
      >
        {children}
      </PopoverContent>
    </Popover>
  )
}

type OwnToolProps = {
  block: CampaignBlock
  labels: CampaignStudioLabels
  links?: StudioLink[]
  now?: Date
  /** There is an e-mail field, so the button sends the form instead of going somewhere. */
  submits: boolean
  uploading: boolean
  onPick?: (file: File) => void
  onChange: (patch: Partial<CampaignBlock>, tag?: string) => void
  onDuplicate: () => void
}

/** The one tool that depends on the part: a picture for images, an address for buttons, an end for countdowns, a copy for the rest. */
function OwnTool({ block, labels, links, now, submits, uploading, onPick, onChange, onDuplicate }: OwnToolProps) {
  if (block.kind === "image")
    return (
      <ToolPanel icon={ImageIcon} label={labels.image} loading={uploading}>
        <ImageField image={block.image} alt={block.text} pending={uploading} labels={labels.imageField} onPick={onPick} onRemove={() => onChange({ image: undefined })} onAltChange={(text) => onChange({ text }, "text")} />
      </ToolPanel>
    )
  if (block.kind === "button" && !submits)
    return (
      <ToolPanel icon={LinkIcon} label={labels.link} missingName={isSafeLink(block.link) ? undefined : labels.missing(labels.link)}>
        <LinkField links={links} emptyMessage={labels.linkEmpty} invalidMessage={labels.linkInvalid} value={block.link} onValueChange={(link) => onChange({ link }, "link")} />
      </ToolPanel>
    )
  if (block.kind === "countdown") {
    const end = parseEnd(block.endsAt)
    return (
      <ToolPanel icon={TimerIcon} label={labels.endsAt} missingName={end && !(now && end <= now) ? undefined : labels.missing(labels.endsAt)}>
        <EndField value={block.endsAt} now={now} labels={labels} onValueChange={(endsAt) => onChange({ endsAt }, "endsAt")} />
      </ToolPanel>
    )
  }
  return (
    <Tool label={labels.duplicate} onClick={onDuplicate}>
      <CopyIcon />
    </Tool>
  )
}

/** A dock button that opens a small panel. `missingName` replaces its name and adds a dot while something in it is still to be answered. */
function ToolPanel({ icon: Icon, label, loading, missingName, children }: { icon: LucideIcon; label: string; loading?: boolean; missingName?: string; children: React.ReactNode }) {
  return (
    <Popover>
      <Tooltip>
        <TooltipTrigger asChild>
          <PopoverTrigger asChild>
            <ToolbarPrimitive.Button asChild>
              <Button type="button" variant="ghost" size="icon-sm" aria-label={missingName ?? label} loading={loading}>
                <Icon />
                {missingName && <span aria-hidden className="absolute top-1 right-1 size-1.5 rounded-full bg-warning" />}
              </Button>
            </ToolbarPrimitive.Button>
          </PopoverTrigger>
        </TooltipTrigger>
        <TooltipContent>{label}</TooltipContent>
      </Tooltip>
      <PopoverContent side="top" sideOffset={14} collisionPadding={8} aria-label={label} className={cn(panelClass, "w-80 p-4")}>
        {children}
      </PopoverContent>
    </Popover>
  )
}

/** Day and time in the browser's time zone, saved as an ISO date. */
function EndField({ value, now, labels, onValueChange }: { value: string | undefined; now?: Date; labels: CampaignStudioLabels; onValueChange: (value: string) => void }) {
  const id = React.useId()
  const date = parseEnd(value)
  const past = !!date && !!now && date <= now
  function set(day: Date, hours: number, minutes: number) {
    const next = new Date(day)
    next.setHours(hours, minutes, 0, 0)
    onValueChange(next.toISOString())
  }
  return (
    <div className="flex flex-wrap gap-2">
      <div className="flex min-w-0 flex-1 flex-col gap-2">
        <label htmlFor={`${id}-day`} className="text-sm font-medium">
          {labels.endDay}
        </label>
        {/* The end of the day is what a merchant means by "ends on the 10th". */}
        <DatePicker id={`${id}-day`} value={date} minDate={now} aria-invalid={past || undefined} onValueChange={(day) => day && set(day, date?.getHours() ?? 23, date?.getMinutes() ?? 59)} className="sm:w-full" />
      </div>
      <div className="flex w-28 shrink-0 flex-col gap-2">
        <label htmlFor={`${id}-time`} className="text-sm font-medium">
          {labels.endTime}
        </label>
        <Input
          id={`${id}-time`}
          type="time"
          disabled={!date}
          aria-invalid={past || undefined}
          aria-describedby={past ? `${id}-past` : undefined}
          value={date ? format(date, "HH:mm") : ""}
          onChange={(event) => {
            // Empty while a part is being typed or cleared: the last full time stays.
            const [hours, minutes] = event.target.value.split(":").map(Number)
            if (date && Number.isFinite(hours) && Number.isFinite(minutes)) set(date, hours, minutes)
          }}
          className="tabular-nums"
        />
      </div>
      {past && (
        <p id={`${id}-past`} className="w-full text-[13px] text-danger-subtle-foreground">
          {labels.endPast}
        </p>
      )}
    </div>
  )
}

const bar = "rounded-[2px] bg-foreground/25"
const ink = "rounded-[2px] bg-foreground/50"
const layoutSketches: Record<CampaignLayout, React.ReactNode> = {
  stack: (
    <span className="mx-auto flex h-full w-8 flex-col justify-center gap-1">
      <span className={cn(bar, "h-3")} />
      <span className={cn(bar, "h-1")} />
      <span className={cn(ink, "h-1.5")} />
    </span>
  ),
  cover: (
    <span className="mx-auto flex h-full w-8 flex-col gap-1">
      <span className={cn(ink, "-mx-1 h-5")} />
      <span className={cn(bar, "h-1")} />
      <span className={cn(bar, "h-1.5")} />
    </span>
  ),
  full: (
    <span className={cn(bar, "mx-auto flex h-full w-8 flex-col gap-1 p-1")}>
      <span className={cn(ink, "h-1.5")} />
      <span className={cn(ink, "h-1 w-2/3")} />
    </span>
  ),
  side: (
    <span className="mx-auto flex h-full w-12 gap-1.5 py-1">
      <span className={cn(ink, "w-1/2")} />
      <span className="flex flex-1 flex-col justify-center gap-1">
        <span className={cn(bar, "h-1")} />
        <span className={cn(bar, "h-1")} />
        <span className={cn(bar, "h-1.5")} />
      </span>
    </span>
  ),
}

const ringed = "shadow-[0_0_0_2px_var(--popover),0_0_0_4px_var(--foreground)]"
const colorKeys = ["background", "text", "accent"] as const

/** How the whole popup looks. */
function DesignPanel({ campaign, palettes, fonts, labels, onChange }: { campaign: Campaign; palettes: CampaignPalette[]; fonts: CampaignFont[]; labels: CampaignStudioLabels; onChange: (patch: Partial<Campaign>, tag?: string) => void }) {
  const id = React.useId()
  const { theme } = campaign
  const font = fonts.findIndex((font) => font.family === campaign.headingFont)

  return (
    <div className="flex flex-col gap-5">
      {palettes.length > 0 && (
        <div role="group" aria-label={labels.palettes} className="flex flex-col gap-2">
          <span aria-hidden className="text-sm font-medium">
            {labels.palettes}
          </span>
          <div className="grid grid-cols-5 gap-2.5">
            {palettes.map((palette) => {
              const on = colorKeys.every((key) => theme[key].toLowerCase() === palette.theme[key].toLowerCase())
              return (
                <Tooltip key={palette.name}>
                  <TooltipTrigger asChild>
                    <button
                      type="button"
                      aria-label={labels.palette(palette.name)}
                      aria-pressed={on}
                      onClick={() => onChange({ theme: palette.theme })}
                      className={cn("flex h-9 items-center justify-center gap-1 rounded-lg text-sm font-semibold outline-none focus-visible:ring-3 focus-visible:ring-ring/40", on ? ringed : "shadow-[0_0_0_1px_var(--border-strong)]")}
                      style={{ background: palette.theme.background, color: palette.theme.text }}
                    >
                      A<span className="size-2 rounded-full" style={{ background: palette.theme.accent }} />
                    </button>
                  </TooltipTrigger>
                  <TooltipContent>{palette.name}</TooltipContent>
                </Tooltip>
              )
            })}
          </div>
        </div>
      )}
      <div className="flex flex-col gap-2">
        {colorKeys.map((key) => (
          <div key={key} className="flex items-center justify-between gap-3">
            <label htmlFor={`${id}-${key}`} className="text-sm font-medium">
              {labels[key]}
            </label>
            <ColorPicker
              id={`${id}-${key}`}
              label={labels[key]}
              alpha={false}
              value={theme[key]}
              contrastWith={key === "text" ? theme.background : undefined}
              onValueChange={(color) => onChange({ theme: { ...theme, [key]: color } }, `theme.${key}`)}
              align="end"
              className="w-38"
            />
          </div>
        ))}
      </div>
      <div className="flex flex-col gap-2">
        <span aria-hidden className="text-sm font-medium">
          {labels.layout}
        </span>
        <RadioGroupPrimitive.Root aria-label={labels.layout} value={campaign.layout} onValueChange={(layout) => onChange({ layout: layout as CampaignLayout })} className="grid grid-cols-4 gap-2">
          {(["stack", "cover", "full", "side"] as const).map((layout) => (
            <RadioGroupPrimitive.Item
              key={layout}
              value={layout}
              className="flex flex-col items-center gap-1.5 rounded-lg px-1 py-2 text-xs text-muted-foreground shadow-[0_0_0_1px_var(--border)] outline-none hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/40 data-[state=checked]:font-medium data-[state=checked]:text-foreground data-[state=checked]:shadow-[0_0_0_2px_var(--foreground)]"
            >
              <span aria-hidden className="h-10 w-full">
                {layoutSketches[layout]}
              </span>
              {labels.layouts[layout]}
            </RadioGroupPrimitive.Item>
          ))}
        </RadioGroupPrimitive.Root>
      </div>
      <Choice label={labels.placement} value={campaign.placement} options={(["center", "corner", "bottom"] as const).map((value) => ({ value, label: labels.placements[value] }))} onValueChange={(placement) => onChange({ placement })} />
      {fonts.length > 1 && (
        <Choice
          label={labels.headingFont}
          value={String(font)}
          options={fonts.map((font, index) => ({ value: String(index), label: <span style={{ fontFamily: font.family }}>{font.label}</span> }))}
          onValueChange={(index) => onChange({ headingFont: fonts[Number(index)].family, headingWeight: fonts[Number(index)].weight })}
        />
      )}
      <Choice
        label={labels.align}
        value={campaign.align ?? "left"}
        options={[
          { value: "left", label: labels.alignLeft },
          { value: "center", label: labels.alignCenter },
        ]}
        onValueChange={(align) => onChange({ align })}
      />
      <SliderField label={labels.width} unit="px" value={campaign.width} min={300} max={460} step={10} onValueChange={(width) => onChange({ width }, "width")} />
      <SliderField label={labels.radius} unit="px" value={campaign.radius} max={32} onValueChange={(radius) => onChange({ radius }, "radius")} />
    </div>
  )
}

function Choice<T extends string>({ label, value, options, onValueChange }: { label: string; value: T; options: { value: T; label: React.ReactNode }[]; onValueChange: (value: T) => void }) {
  return (
    <div className="flex flex-col items-start gap-2">
      <span aria-hidden className="text-sm font-medium">
        {label}
      </span>
      <SegmentedControl size="sm" mode="radio" aria-label={label} value={value} options={options} onValueChange={onValueChange} />
    </div>
  )
}

/** A store page with nothing on it: enough to judge size and place, nothing to look at. */
function StoreBackdrop({ narrow }: { narrow: boolean }) {
  return (
    <div className={cn("flex flex-col bg-background", narrow ? "gap-4 p-4" : "gap-6 p-6")}>
      <div className="flex items-center gap-5">
        <span className="h-4 w-24 rounded-full bg-foreground/20" />
        {!narrow && [14, 12, 16].map((width, index) => <span key={index} className="h-2.5 rounded-full bg-foreground/10" style={{ width: width * 4 }} />)}
        <span className="ml-auto h-2.5 w-14 rounded-full bg-foreground/10" />
      </div>
      <div className={cn("grid gap-x-4 gap-y-6", narrow ? "grid-cols-2" : "grid-cols-4")}>
        {Array.from({ length: 8 }, (_, index) => (
          <div key={index} className="flex flex-col gap-2.5">
            <span className="aspect-[4/5] bg-foreground/[0.06]" />
            <span className="h-2.5 w-3/5 rounded-full bg-foreground/15" />
            <span className="h-2.5 w-1/4 rounded-full bg-foreground/10" />
          </div>
        ))}
      </div>
    </div>
  )
}

export { CampaignStudio, type CampaignFont, type CampaignPalette, type CampaignStudioLabels, type CampaignStudioProps }
