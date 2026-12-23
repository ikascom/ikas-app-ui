"use client"

import * as React from "react"
import { ArrowDownIcon, ArrowUpIcon, CheckIcon, CopyIcon, LockIcon, MonitorIcon, OctagonAlertIcon, PlusIcon, SendIcon, SmartphoneIcon, Trash2Icon, TriangleAlertIcon, UserRoundPlusIcon } from "lucide-react"

import { quietInk, type CampaignBlock, type CampaignBlockKind, type CampaignProduct } from "@/lib/campaign-content"
import { SUBJECT_MAX, blankEmail, checkEmail, type Email, type EmailCheck } from "@/lib/email-content"
import { mixColors } from "@/lib/store-color"
import { fillText, type TextVariable, type VariableValues } from "@/lib/template-text"
import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu"
import { Field, FieldDescription, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { SliderField } from "@/components/ui/slider"
import { CampaignBlockView, campaignBlocks, type CampaignPopupLabels } from "@/components/ikas/campaign-popup"
import { SegmentedControl } from "@/components/ikas/segmented-control"
import {
  DesignText,
  HistoryButtons,
  ImageField,
  LinkField,
  oneLineKeys,
  partFrame,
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
import { VariableField, insertVariable } from "@/components/ikas/variable-field"

/** Someone to read the e-mail as. Take real customers, one of them with missing details. */
type EmailPerson = {
  id: string
  /** e.g. "Elif olarak gör". */
  label: string
  values: VariableValues
}

type InboxMail = { from: string; time: string; subject: string; text: string }

type EmailLetterLabels = CampaignPopupLabels & {
  /** Why the customer got this e-mail. Stands before the address. */
  footer: string
  unsubscribe: string
}

const letterLabels: Pick<EmailLetterLabels, "footer" | "unsubscribe"> = {
  footer: "Bu e-postayı kampanya iletilerine izin verdiğiniz için aldınız.",
  unsubscribe: "Listeden çıkın",
}

type EmailLetterProps = Omit<React.ComponentProps<"div">, "children"> & {
  email: Email
  /** Name of the store, at the top of the letter. */
  sender: string
  /** Address line under every e-mail. */
  address: string
  /** Variables the texts use. */
  variables?: TextVariable[]
  /** The customer it is read as. Without it the fallbacks are written. */
  values?: VariableValues
  /** Width in pixels. Under 480 the side margins get smaller, as on a phone. */
  width?: number
  /** Lines of the `products` block. */
  products?: CampaignProduct[]
  /** Writes the prices. */
  formatMoney?: (value: number) => string
  /** Replaces the built-in Turkish texts. */
  labels?: Partial<EmailLetterLabels>
  /** Draws a block itself, e.g. to make it editable. */
  renderBlock?: (block: CampaignBlock, index: number) => React.ReactNode
}

/** The e-mail as it arrives, as a still picture. The editor, lists and flows all draw this one. */
function EmailLetter({ email, sender, address, variables = [], values, width = 580, products, formatMoney, labels: labelsProp, renderBlock, className, style, ...props }: EmailLetterProps) {
  const labels = { ...letterLabels, ...labelsProp }
  const { theme } = email
  const side = width < 480 ? "px-6" : "px-10"
  return (
    <div
      data-slot="email-letter"
      className={cn("flex max-w-full flex-col antialiased", email.align === "center" ? "text-center" : "text-left", className)}
      style={{ width, background: theme.background, color: theme.text, fontFamily: email.font, boxShadow: "0 0 0 1px var(--shade-border), 0 20px 40px -24px color-mix(in oklab, black 35%, transparent)", ...style }}
      {...props}
    >
      <div className={cn("pt-9 pb-6 text-[19px] font-bold tracking-[-0.03em] break-words", side)}>{sender}</div>
      <div className={cn("flex flex-col gap-5", side)}>
        {email.blocks.map((block, index) => (
          <React.Fragment key={block.id}>
            {renderBlock ? renderBlock(block, index) : <CampaignBlockView block={{ ...block, text: fillText(block.text, variables, values) }} design={email} products={products} formatMoney={formatMoney} labels={labels} />}
          </React.Fragment>
        ))}
      </div>
      <div className={cn("mt-9 border-t py-6 text-xs leading-relaxed break-words", side)} style={{ borderColor: mixColors(theme.background, theme.text, 0.14), color: quietInk(theme, 0.66) }}>
        {labels.footer} {address} <span className="whitespace-nowrap underline underline-offset-2">{labels.unsubscribe}</span>
      </div>
    </div>
  )
}

type EmailEditorLabels = {
  save: string
  saveFailed: string
  sendTest: string
  sendFailed: string
  uploadFailed: string
  undo: string
  redo: string
  person: string
  device: string
  desktop: string
  mobile: string
  subject: string
  preheader: string
  inbox: string
  inboxPreview: string
  noSubject: string
  /** Time of this e-mail in the inbox preview. */
  now: string
  /** The e-mails under it. Keep the names generic. */
  neighbours: InboxMail[]
  checks: string
  /** Icon in front of a check that stops saving. */
  blocking: string
  /** Icon in front of a check that asks for a second look. */
  warning: string
  /** What cannot be removed from the letter. */
  fixed: string
  /** Rewrites a check, e.g. for another language. Goes by its `id`. */
  check: (check: EmailCheck) => string
  /** Accessible name of a part of the letter. */
  part: (part: string, text: string) => string
  add: string
  addHere: string
  addBelow: string
  moveUp: string
  moveDown: string
  duplicate: string
  remove: string
  personalize: string
  /** Under the variable buttons. Gets the texts used for customers whose details are missing. */
  fallbacks: (fallbacks: string[]) => string
  products: string
  back: string
  /** Name of each kind of part. */
  parts: Record<CampaignBlockKind, string>
  /** What is typed in each kind of part. */
  fields: Record<CampaignBlockKind, string>
  /** Name of the size, by kind of part. */
  sizes: Record<CampaignBlockKind, string>
  link: string
  /** Under the address of a button while it is empty. */
  linkEmpty: string
  /** Under an address that cannot be used. */
  linkInvalid: string
  /** Texts inside the letter. */
  letter?: Partial<EmailLetterLabels>
  /** Texts of the picture panel. */
  imageField?: Partial<ImageFieldLabels>
}

const everyKind = Object.keys(campaignBlocks) as CampaignBlockKind[]
const partTexts = (key: "label" | "field" | "sizeLabel") => Object.fromEntries(everyKind.map((kind) => [kind, campaignBlocks[kind][key]])) as Record<CampaignBlockKind, string>

const defaultLabels: EmailEditorLabels = {
  save: "Kaydet",
  saveFailed: "E-posta kaydedilemedi",
  sendTest: "Kendinize gönderin",
  sendFailed: "Deneme e-postası gönderilemedi",
  uploadFailed: "Görsel yüklenemedi",
  undo: "Geri al",
  redo: "Yinele",
  person: "Kimin gözünden",
  device: "Önizleme genişliği",
  desktop: "Bilgisayar",
  mobile: "Telefon",
  subject: "Konu",
  preheader: "Konunun yanında görünen yazı",
  inbox: "Gelen kutusunda",
  inboxPreview: "Gelen kutusu önizlemesi",
  noSubject: "(konu yok)",
  now: "14.20",
  neighbours: [
    { from: "Kargo", time: "11.05", subject: "Paketiniz dağıtımda", text: "Bugün teslim edilmesi bekleniyor" },
    { from: "Banka", time: "Dün", subject: "Hesap özetiniz hazır", text: "Aralık dönemi" },
  ],
  checks: "Göndermeden önce",
  blocking: "Kaydı durdurur",
  warning: "Uyarı",
  fixed: "Adresiniz ve “Listeden çıkın” her e-postada durur",
  check: (check) => check.text,
  part: (part, text) => `${part}: ${text || "boş"}`,
  add: "Öğe ekle",
  addHere: "Buraya öğe ekle",
  addBelow: "Altına öğe ekle",
  moveUp: "Yukarı al",
  moveDown: "Aşağı al",
  duplicate: "Çoğalt",
  remove: "Kaldır",
  personalize: "Kişiye özel ekle",
  fallbacks: (fallbacks) => `Bilgisi olmayan müşteri ${fallbacks.map((text) => `“${text}”`).join(" ya da ")} görür.`,
  products: "Ürünler müşterinin sepetinden gelir. Burada yalnız toplam satırının adını değiştirirsiniz.",
  back: "Konu ve kontrollere dön",
  parts: partTexts("label"),
  fields: partTexts("field"),
  sizes: partTexts("sizeLabel"),
  link: "Nereye gitsin",
  linkEmpty: "Butonun gideceği yer eksik.",
  linkInvalid: "Bu adres kullanılamaz. https:// ya da / ile başlayan bir adres yazın.",
}

const emailKinds: CampaignBlockKind[] = ["title", "text", "image", "products", "coupon", "button"]
/** Texts written for each customer. A coupon code or the total line is the same for everyone. */
const personal: CampaignBlockKind[] = ["title", "text", "button"]
/** An e-mail is read in a narrow column, so big things stop earlier than in a popup. */
const maxSize = (kind: CampaignBlockKind) => (kind === "image" ? 360 : kind === "title" ? 40 : campaignBlocks[kind].max)
const oneLine = (text: string) => text.replace(/\s*\n\s*/g, " ")

type EmailEditorProps = Omit<React.ComponentProps<"div">, "defaultValue" | "onChange" | "children"> & {
  /** The e-mail, when the app keeps it. Leave it out and give `defaultValue` to let the editor keep it. Another e-mail starts a new undo history. */
  value?: Email
  /** The e-mail the editor starts from when `value` is not given. */
  defaultValue?: Email
  /** Called with the whole e-mail on every edit, undo and redo. */
  onValueChange?: (email: Email) => void
  /** Name of the store, as the customer sees it. */
  sender: string
  /** Address line under every e-mail. */
  address: string
  /** Variables the texts can use. Give each a `fallback` for customers without that detail. */
  variables?: TextVariable[]
  /** Customers to read the e-mail as. The first one is shown at the start. */
  people?: EmailPerson[]
  /** Pages a button can go to. Without them an address is typed. */
  links?: StudioLink[]
  /** Saves the e-mail. Not called while a blocking check is open. Reject to show the message of the `Error` with a retry. Without it there is no save button. */
  onSave?: (email: Email) => Promise<void>
  /** Sends the e-mail to the merchant, filled with the details of the chosen person. Reject to show why it failed. Without it there is no send button. */
  onSendTest?: (email: Email, person?: EmailPerson) => Promise<void>
  /** Stores a picture and resolves with its address. Reject to show why it failed. Without it pictures cannot be uploaded. */
  onImageUpload?: (file: File) => Promise<string>
  /** More buttons next to Save. */
  actions?: React.ReactNode
  /** Parts that can be added, in menu order. */
  kinds?: CampaignBlockKind[]
  /** What a new part starts with, by kind. */
  newBlocks?: Partial<Record<CampaignBlockKind, Partial<Omit<CampaignBlock, "id" | "kind">>>>
  /** Sample cart lines for the `products` part. */
  products?: CampaignProduct[]
  /** Writes the prices. */
  formatMoney?: (value: number) => string
  /** Height in pixels where panel and letter stand side by side. */
  height?: number
  /** Replaces the built-in Turkish texts. */
  labels?: Partial<EmailEditorLabels>
}

/**
 * Writing an e-mail on the e-mail itself. The panel answers one question at a time: with nothing selected, how it
 * lands in the inbox; with a part selected, that part.
 */
function EmailEditor({
  value,
  defaultValue = blankEmail,
  onValueChange,
  sender,
  address,
  variables = [],
  people = [],
  links,
  onSave,
  onSendTest,
  onImageUpload,
  actions,
  kinds = emailKinds,
  newBlocks,
  products,
  formatMoney,
  height = 760,
  labels: labelsProp,
  className,
  onKeyDown,
  ...props
}: EmailEditorProps) {
  const labels = { ...defaultLabels, ...labelsProp }
  const id = React.useId()
  const root = React.useRef<HTMLDivElement>(null)
  const scroller = React.useRef<HTMLDivElement>(null)
  const panel = React.useRef<HTMLDivElement>(null)
  const { narrow, touch } = useStudioSize(root)
  const focusNext = useFocusNext(root)
  const history = useStudioHistory({ value, initial: defaultValue, onValueChange })
  const saving = useStudioAction(history.session)
  const sending = useStudioAction()
  const uploading = useStudioAction(history.session)
  // Never reuse a removed block's id: an earlier upload can still finish or be retried.
  const issued = React.useRef(new Set<string>())
  // What runs later calls the handlers of that moment, not the ones of the render it started in.
  const handlers = React.useRef({ onSendTest })
  React.useLayoutEffect(() => {
    handlers.current = { onSendTest }
  })
  const [selected, setSelected] = React.useState<string | null>(null)
  const [personId, setPersonId] = React.useState<string | null>(null)
  const newest = React.useRef<string | null>(null)
  const [device, setDevice] = React.useState<"desktop" | "mobile">("desktop")

  const email = history.value
  const { blocks } = email
  const index = blocks.findIndex((block) => block.id === selected)
  const active = index < 0 ? undefined : blocks[index]
  const person = people.find((item) => item.id === personId) ?? people[0]
  const read = (text: string) => fillText(text, variables, person?.values)
  const checks = checkEmail(email, variables, person?.values)
  const subjectLength = [...read(email.subject)].length
  const fallbacks = variables.flatMap((variable) => variable.fallback ?? [])

  // The panel of a part takes room from the letter; keep the part itself in sight.
  React.useEffect(() => {
    // On a phone the panel may also be under the fold.
    if (selected && narrow) panel.current?.scrollIntoView({ block: "nearest" })
    const box = scroller.current
    const part = selected && narrow ? box?.querySelector(partSelector(selected)) : null
    if (!box || !part) return
    const [around, inside] = [box.getBoundingClientRect(), part.getBoundingClientRect()]
    if (inside.bottom > around.bottom - 16) box.scrollTop += Math.min(inside.bottom - around.bottom + 16, inside.top - around.top - 16)
    else if (inside.top < around.top + 16) box.scrollTop += inside.top - around.top - 16
  }, [selected, narrow])

  const update = (patch: Partial<Email>, tag?: string) => history.set((email) => ({ ...email, ...patch }), tag)
  const updateBlock = (id: string, patch: Partial<CampaignBlock>, tag?: string) =>
    history.set((email) => ({ ...email, blocks: email.blocks.map((block) => (block.id === id ? { ...block, ...patch } : block)) }), tag && `${id}.${tag}`)

  function select(id: string | null) {
    if (id === selected) return
    history.seal()
    setSelected(id)
  }

  /** Back to the subject and the checks. The focus stays on the part that was open. */
  function leave() {
    if (selected) focusNext(partSelector(selected))
    select(null)
  }

  function insert(at: number, kind: CampaignBlockKind, from?: CampaignBlock) {
    let count = blocks.length + 1
    while (issued.current.has(`oge-${count}`) || blocks.some((block) => block.id === `oge-${count}`)) count++
    issued.current.add(`oge-${count}`)
    const { text, size } = campaignBlocks[kind]
    const block: CampaignBlock = from ? { ...from, id: `oge-${count}` } : { text, size: kind === "title" ? 28 : size, ...newBlocks?.[kind], id: `oge-${count}`, kind }
    update({ blocks: [...blocks.slice(0, at), block, ...blocks.slice(at)] })
    setSelected(block.id)
    newest.current = block.id
    focusNext(partSelector(block.id))
  }

  /** The menu holds the focus until it is gone, so the new part gets it once more. */
  const focusNewest = () => newest.current && focusNext(partSelector(newest.current))

  function move(step: 1 | -1) {
    const next = [...blocks]
    ;[next[index], next[index + step]] = [next[index + step], next[index]]
    update({ blocks: next })
  }

  function remove() {
    if (!active) return
    const neighbour = blocks[index + 1] ?? blocks[index - 1]
    update({ blocks: blocks.filter((block) => block !== active) })
    setSelected(null)
    focusNext(neighbour ? partSelector(neighbour.id) : "[data-add]")
  }

  /** Into the text on the letter, where the caret was. */
  function addVariable(variable: string) {
    const field = selected && root.current?.querySelector(partSelector(selected))
    if (!(field instanceof HTMLTextAreaElement)) return
    // Its own step: undo takes the variable back without the sentence before it.
    history.seal()
    insertVariable(field, variable)
    history.seal()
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

  function sendTest() {
    if (!onSendTest) return
    const [record, value] = [history.track(), history.latest()]
    sending.run(async () => {
      const now = record()
      await (now ? handlers.current.onSendTest?.(now, person) : onSendTest(value, person))
    })
  }

  function save() {
    if (!onSave) return
    if (checks.some((check) => check.blocking && !check.ok)) {
      // The reason is in the list, so show the list.
      select(null)
      focusNext("[data-checks]")
      return
    }
    saving.run(() => onSave(history.latest()))
  }

  const overview = (
    <div className="flex flex-col gap-5">
      <div className="flex flex-col gap-2">
        <div className="flex items-baseline justify-between gap-3">
          <FieldLabel htmlFor={`${id}-subject`}>{labels.subject}</FieldLabel>
          <span id={`${id}-length`} className={cn("text-[13px] tabular-nums", subjectLength > SUBJECT_MAX ? "text-warning-subtle-foreground" : "text-muted-foreground")}>
            {subjectLength} / {SUBJECT_MAX}
          </span>
        </div>
        <VariableField {...oneLineKeys} id={`${id}-subject`} aria-describedby={`${id}-length`} rows={1} value={email.subject} variables={variables} values={person?.values} onBlur={history.seal} onValueChange={(subject) => update({ subject: oneLine(subject) }, "subject")} />
      </div>
      <Field>
        <FieldLabel htmlFor={`${id}-preheader`}>{labels.preheader}</FieldLabel>
        <Input id={`${id}-preheader`} value={email.preheader} onBlur={history.seal} onChange={(event) => update({ preheader: event.target.value }, "preheader")} />
      </Field>
      <div className="flex flex-col gap-2">
        <span aria-hidden className="text-sm font-medium">
          {labels.inbox}
        </span>
        <div role="img" aria-label={`${labels.inboxPreview}: ${sender}, ${read(email.subject) || labels.noSubject}, ${read(email.preheader)}`} className="overflow-hidden rounded-lg border">
          <InboxRow own mail={{ from: sender, time: labels.now, subject: read(email.subject) || labels.noSubject, text: read(email.preheader) }} />
          {labels.neighbours.map((mail, index) => (
            <InboxRow key={index} mail={mail} />
          ))}
        </div>
      </div>
      <ul data-checks="" tabIndex={-1} aria-label={labels.checks} className="flex flex-col gap-2 rounded-md text-[13px] outline-none focus-visible:ring-3 focus-visible:ring-ring/30 focus-visible:ring-offset-4 focus-visible:ring-offset-card">
        {checks.map((check) => (
          <li key={check.id} className={cn("flex items-start gap-2", check.ok ? "text-muted-foreground" : check.blocking ? "text-danger-subtle-foreground" : "text-warning-subtle-foreground")}>
            {check.ok ? (
              <CheckIcon aria-hidden className="mt-0.5 size-3.5 shrink-0 text-success" />
            ) : check.blocking ? (
              <OctagonAlertIcon role="img" aria-label={labels.blocking} className="mt-0.5 size-3.5 shrink-0" />
            ) : (
              <TriangleAlertIcon role="img" aria-label={labels.warning} className="mt-0.5 size-3.5 shrink-0" />
            )}
            <span className="min-w-0 break-words">{labels.check(check)}</span>
          </li>
        ))}
        <li className="flex items-start gap-2 text-muted-foreground">
          <LockIcon aria-hidden className="mt-0.5 size-3.5 shrink-0" />
          {labels.fixed}
        </li>
      </ul>
    </div>
  )

  const partPanel = active && (
    <div key={active.id} role="group" aria-label={labels.parts[active.kind]} className="flex flex-col gap-5">
      <div className="flex items-center gap-0.5">
        <h3 className="min-w-0 flex-1 truncate text-sm font-semibold">{labels.parts[active.kind]}</h3>
        {touch && (
          <AddMenu kinds={kinds} names={labels.parts} onClosed={focusNewest} onInsert={(kind) => insert(index + 1, kind)}>
            <Button type="button" variant="ghost" size="icon-sm" aria-label={labels.addBelow}>
              <PlusIcon />
            </Button>
          </AddMenu>
        )}
        <StudioButton label={labels.moveUp} disabled={index === 0} onClick={() => move(-1)}>
          <ArrowUpIcon />
        </StudioButton>
        <StudioButton label={labels.moveDown} disabled={index === blocks.length - 1} onClick={() => move(1)}>
          <ArrowDownIcon />
        </StudioButton>
        <StudioButton label={labels.duplicate} onClick={() => insert(index + 1, active.kind, active)}>
          <CopyIcon />
        </StudioButton>
        <StudioButton label={labels.remove} onClick={remove}>
          <Trash2Icon />
        </StudioButton>
      </div>

      {touch && active.kind !== "image" && (
        <Field>
          <FieldLabel htmlFor={`${id}-text`}>{labels.fields[active.kind]}</FieldLabel>
          <VariableField {...oneLineKeys} id={`${id}-text`} rows={1} value={active.text} variables={personal.includes(active.kind) ? variables : []} values={person?.values} onValueChange={(text) => updateBlock(active.id, { text: oneLine(text) }, "text")} />
        </Field>
      )}
      {!touch && personal.includes(active.kind) && variables.length > 0 && (
        <div role="group" aria-label={labels.personalize} className="flex flex-col gap-2">
          <span aria-hidden className="text-sm font-medium">
            {labels.personalize}
          </span>
          <div className="flex flex-wrap gap-2">
            {variables.map((variable) => (
              // Pressing must not take the caret out of the text it is about to write into.
              <Button key={variable.id} type="button" variant="outline" size="xs" onMouseDown={(event) => event.preventDefault()} onClick={() => addVariable(variable.id)}>
                <UserRoundPlusIcon data-icon="inline-start" />
                {variable.label}
              </Button>
            ))}
          </div>
          {fallbacks.length > 0 && <FieldDescription>{labels.fallbacks(fallbacks)}</FieldDescription>}
        </div>
      )}
      {active.kind === "image" && (
        <ImageField
          image={active.image}
          alt={active.text}
          pending={uploading.pending}
          labels={labels.imageField}
          onPick={onImageUpload && ((file) => upload(active.id, file))}
          onRemove={() => updateBlock(active.id, { image: undefined })}
          onAltChange={(text) => updateBlock(active.id, { text }, "text")}
        />
      )}
      {active.kind === "button" && <LinkField label={labels.link} emptyMessage={labels.linkEmpty} invalidMessage={labels.linkInvalid} links={links} value={active.link} onValueChange={(link) => updateBlock(active.id, { link }, "link")} />}
      {active.kind === "products" && <p className="text-[13px] text-muted-foreground">{labels.products}</p>}
      <SliderField
        label={labels.sizes[active.kind]}
        unit="px"
        value={active.size}
        min={campaignBlocks[active.kind].min}
        max={maxSize(active.kind)}
        step={campaignBlocks[active.kind].step}
        onValueChange={(size) => updateBlock(active.id, { size }, "size")}
      />
      <Button type="button" variant="link" className="self-start" onClick={leave}>
        {labels.back}
      </Button>
    </div>
  )

  const letter = (
    <div
      ref={scroller}
      className="light min-h-0 min-w-0 flex-1 overflow-y-auto overscroll-contain bg-muted px-4 py-8 text-foreground"
      onClick={(event) => event.target === event.currentTarget && select(null)}
    >
      <EmailLetter
        email={email}
        sender={sender}
        address={address}
        variables={variables}
        values={person?.values}
        width={narrow || device === "mobile" ? 375 : 580}
        products={products}
        formatMoney={formatMoney}
        labels={labels.letter}
        className="mx-auto"
        renderBlock={(block, at) => (
          <div className="relative">
            {!touch && <InsertLine label={labels.addHere} kinds={kinds} names={labels.parts} onClosed={focusNewest} onInsert={(kind) => insert(at, kind)} />}
            <EmailPart
              block={block}
              label={labels.part(labels.parts[block.kind], read(block.text))}
              field={labels.fields[block.kind]}
              active={block.id === selected}
              background={email.theme.background}
              typed={!touch && block.kind !== "image"}
              onSelect={() => select(block.id)}
              onText={(text) => updateBlock(block.id, { text }, "text")}
              view={(shown) => <CampaignBlockView {...shown} design={email} products={products} formatMoney={formatMoney} labels={labels.letter} />}
              text={read(block.text)}
            />
            {!touch && at === blocks.length - 1 && <InsertLine after label={labels.addHere} kinds={kinds} names={labels.parts} onClosed={focusNewest} onInsert={(kind) => insert(at + 1, kind)} />}
          </div>
        )}
      />
      {(touch || blocks.length === 0) && (
        <div className="flex justify-center pt-5">
          <AddMenu kinds={kinds} names={labels.parts} onClosed={focusNewest} onInsert={(kind) => insert(blocks.length, kind)}>
            <Button type="button" variant="outline" size="sm" data-add="">
              <PlusIcon data-icon="inline-start" />
              {labels.add}
            </Button>
          </AddMenu>
        </div>
      )}
    </div>
  )

  return (
    <div
      ref={root}
      data-slot="email-editor"
      className={cn("@container flex w-full flex-col overflow-hidden rounded-xl bg-card shadow-card outline-none", className)}
      onKeyDown={(event) => {
        onKeyDown?.(event)
        if (event.defaultPrevented || undoWithKeys(event, history)) return
        // Menus are drawn elsewhere on the page; their Escape only closes them.
        if (event.key !== "Escape" || !active || !event.currentTarget.contains(event.target as Node)) return
        event.stopPropagation()
        leave()
      }}
      {...studioRoot}
      {...props}
    >
      <div className="flex min-h-14 flex-wrap items-center gap-2 border-b px-4 py-2.5">
        <h2 className="min-w-0 flex-1 truncate text-[15px] font-semibold">{email.name}</h2>
        <HistoryButtons history={history} undoLabel={labels.undo} redoLabel={labels.redo} />
        <div className="order-last flex w-full items-center gap-2 empty:hidden @4xl:order-none @4xl:w-auto">
          {people.length > 0 && (
            <Select value={person?.id} onValueChange={setPersonId}>
              <SelectTrigger size="sm" aria-label={labels.person} className="w-auto min-w-0 flex-1 @4xl:w-52 @4xl:flex-none">
                <SelectValue />
              </SelectTrigger>
              <SelectContent position="popper" align="end">
                {people.map((item) => (
                  <SelectItem key={item.id} value={item.id}>
                    {item.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          )}
          {!narrow && (
            <SegmentedControl
              size="sm"
              mode="radio"
              aria-label={labels.device}
              value={device}
              onValueChange={setDevice}
              options={[
                { value: "desktop", icon: <MonitorIcon />, "aria-label": labels.desktop },
                { value: "mobile", icon: <SmartphoneIcon />, "aria-label": labels.mobile },
              ]}
            />
          )}
          {onSendTest && (
            <Button type="button" variant="outline" size="sm" loading={sending.pending} onClick={sendTest}>
              <SendIcon data-icon="inline-start" />
              {labels.sendTest}
            </Button>
          )}
        </div>
        {actions}
        {onSave && (
          <Button type="button" size="sm" loading={saving.pending} onClick={save}>
            {labels.save}
          </Button>
        )}
      </div>
      {/* Re-enter validation with the current record, variables and recipient on every retry. */}
      <StudioError action={{ ...saving, retry: save }} title={labels.saveFailed} className="border-b p-3" />
      <StudioError action={sending} title={labels.sendFailed} className="border-b p-3" />
      <StudioError action={uploading} title={labels.uploadFailed} className="border-b p-3" />

      {narrow ? (
        <>
          <div className="border-b p-4">{overview}</div>
          <div className="flex flex-col" style={{ height: Math.min(height, 620) }}>
            {letter}
            {active && <div ref={panel} className="max-h-[55%] shrink-0 overflow-y-auto overscroll-contain border-t p-4">{partPanel}</div>}
          </div>
        </>
      ) : (
        <div className="grid grid-cols-[clamp(15.5rem,32%,21rem)_minmax(0,1fr)]" style={{ height }}>
          <div className="min-h-0 overflow-y-auto overscroll-contain border-r p-4 @4xl:p-5">{partPanel ?? overview}</div>
          <div className="flex min-h-0">{letter}</div>
        </div>
      )}
    </div>
  )
}

const partSelector = (id: string) => `[data-part="${CSS.escape(id)}"]`

function InboxRow({ mail, own }: { mail: InboxMail; own?: boolean }) {
  return (
    <div className={cn("flex flex-col border-b px-3 py-2.5 text-[13px] leading-snug text-muted-foreground last:border-b-0", !own && "bg-muted/40")}>
      <span className={cn("flex justify-between gap-2", own && "text-foreground")}>
        <span className={cn("truncate", own && "font-semibold")}>{mail.from}</span>
        <span className="shrink-0 text-xs text-muted-foreground tabular-nums">{mail.time}</span>
      </span>
      <span className={cn("truncate", own && "font-medium text-foreground")}>{mail.subject}</span>
      <span className="truncate">{mail.text}</span>
    </div>
  )
}

type AddMenuProps = { kinds: CampaignBlockKind[]; names: Record<CampaignBlockKind, string>; onInsert: (kind: CampaignBlockKind) => void; /** The menu is gone after a choice. */ onClosed: () => void; children: React.ReactNode }

/** What can be added, opened from the button inside. */
function AddMenu({ kinds, names, onInsert, onClosed, children }: AddMenuProps) {
  const chosen = React.useRef(false)
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>{children}</DropdownMenuTrigger>
      <DropdownMenuContent
        align="center"
        className="w-48"
        onCloseAutoFocus={(event) => {
          // After a choice the focus belongs to the new part.
          if (!chosen.current) return
          event.preventDefault()
          chosen.current = false
          onClosed()
        }}
      >
        {kinds.map((kind) => {
          const { Icon } = campaignBlocks[kind]
          return (
            <DropdownMenuItem
              key={kind}
              onSelect={() => {
                chosen.current = true
                onInsert(kind)
              }}
            >
              <Icon />
              {names[kind]}
            </DropdownMenuItem>
          )
        })}
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

/** Sits in the gap between two parts and shows itself when the pointer or the keyboard gets there. */
function InsertLine({ label, after, ...menu }: Omit<AddMenuProps, "children"> & { label: string; after?: boolean }) {
  return (
    <div className={cn("group/line absolute inset-x-0 z-10 flex h-5 items-center justify-center", after ? "-bottom-5" : "-top-5")}>
      <span aria-hidden className="absolute inset-x-0 h-px bg-info opacity-0 transition-opacity duration-100 group-focus-within/line:opacity-100 group-hover/line:opacity-100 group-has-aria-expanded/line:opacity-100 motion-reduce:transition-none" />
      <AddMenu {...menu}>
        <button
          type="button"
          aria-label={label}
          className="relative flex size-6 items-center justify-center rounded-full bg-info text-info-foreground opacity-0 transition-opacity duration-100 outline-none group-hover/line:opacity-100 focus-visible:opacity-100 focus-visible:ring-3 focus-visible:ring-ring/40 aria-expanded:opacity-100 motion-reduce:transition-none"
        >
          <PlusIcon className="size-3.5" />
        </button>
      </AddMenu>
    </div>
  )
}

type EmailPartProps = {
  block: CampaignBlock
  /** Accessible name while it is closed. */
  label: string
  /** Accessible name of the text while it is open. */
  field: string
  /** The text as the customer reads it. */
  text: string
  active: boolean
  /** Ground of the letter. */
  background: string
  /** Its text is typed on the letter. Otherwise it is only selected here. */
  typed: boolean
  onSelect: () => void
  onText: (text: string) => void
  view: (shown: { block: CampaignBlock; slot?: React.ReactNode }) => React.ReactNode
}

/** Reads as the customer sees it; opened, it becomes the text itself, with `{ad}` where a name will go. */
function EmailPart({ block, label, field, text, active, background, typed, onSelect, onText, view }: EmailPartProps) {
  if (active && typed)
    return (
      <div className={cn(partFrame(true, background), "cursor-text")} onClick={(event) => event.target instanceof HTMLTextAreaElement || event.currentTarget.querySelector("textarea")?.focus()}>
        {view({ block, slot: <OpenText id={block.id} label={field} value={block.text} onValueChange={onText} /> })}
      </div>
    )
  return (
    <button type="button" data-part={block.id} aria-pressed={active} aria-label={label} onClick={onSelect} className={cn(partFrame(active, background), "block w-full cursor-pointer [text-align:inherit]")}>
      {view({ block: { ...block, text } })}
    </button>
  )
}

/** Takes the caret when it opens, at the end of the text. */
function OpenText({ id, ...props }: { id: string; label: string; value: string; onValueChange: (value: string) => void }) {
  const field = React.useRef<HTMLTextAreaElement>(null)
  React.useEffect(() => {
    const node = field.current
    node?.focus()
    node?.setSelectionRange(node.value.length, node.value.length)
  }, [])
  return <DesignText ref={field} data-part={id} {...props} />
}

export { EmailEditor, EmailLetter, type EmailEditorLabels, type EmailEditorProps, type EmailLetterLabels, type EmailLetterProps, type EmailPerson, type InboxMail }
