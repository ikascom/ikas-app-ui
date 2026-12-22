"use client"

import * as React from "react"
import { ClockIcon, FlagIcon, HistoryIcon, MaximizeIcon, MergeIcon, MinusIcon, PlayIcon, PlusIcon, SplitIcon, Trash2Icon, TriangleAlertIcon, Undo2Icon, XIcon, ZapIcon } from "lucide-react"
import { AnimatePresence, motion } from "motion/react"

import {
  allSteps,
  branchFor,
  findStep,
  flowIssues,
  followFlow,
  layoutFlow,
  mapLane,
  ROOT_LANE,
  type FlowActionStep,
  type FlowBranch,
  type FlowDrawing,
  type FlowEdge,
  type FlowIssue,
  type FlowNodeBox,
  type FlowOption,
  type FlowPath,
  type FlowPoint,
  type FlowSplitStep,
  type FlowStep,
  type FlowValue,
} from "@/lib/flow-logic"
import { EASE_IN_OUT, EASE_OUT, usePrefersReducedMotion } from "@/lib/motion"
import { type RuleField, type RuleRecord } from "@/lib/rule-logic"
import { formatCount } from "@/lib/store-format"
import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu"
import { Field, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Skeleton } from "@/components/ui/skeleton"
import { Switch } from "@/components/ui/switch"
import { Banner } from "@/components/ikas/banner"
import { NumberStepper } from "@/components/ikas/number-stepper"
import { RuleBuilder } from "@/components/ikas/rule-builder"
import { RunHistory, type HistoryRun, type RunHistoryProps, type RunState, type RunStep } from "@/components/ikas/run-history"
import { SegmentedControl } from "@/components/ikas/segmented-control"

/* ----------------------------------------------------------------- types */

/** Something your app can do in a flow. */
type FlowAction = {
  id: string
  /** In the menu and over the settings: "E-posta gönder". */
  label: string
  /** On the step, above what was chosen: "E-posta". */
  name: string
  icon: React.ReactNode
  /** What the merchant chooses from: your templates, coupons, tags. Leave it empty for an action without a choice. */
  options: FlowOption[]
}

/** Someone real to send through the flow. */
type FlowSample = { id: string; label: string; /** "₺1.450 sepet, 3 siparişi var". */ hint: string; record: RuleRecord }

type FlowRun = HistoryRun & {
  /** The record as it was when the run started. */
  record: RuleRecord
  /** When each step ran, ready to read, by step id; "trigger" is the start. */
  log?: Record<string, string>
}

/** What `RunHistory` needs from your app. The steps of a run come from the flow. */
type FlowHistory = Pick<RunHistoryProps<FlowRun>, "runs" | "onResume" | "counts" | "loading" | "error" | "onRetry" | "onLoadMore" | "labels">

type FlowCanvasLabels = {
  canvas: string
  /** How the canvas is used from the keyboard, for screen readers. */
  canvasHint: string
  /** The first step. */
  trigger: string
  triggerQuestion: string
  history: string
  hasFailed: string
  tryWith: string
  /** After a sample's name and hint. */
  trial: (actions: number) => string
  /** The way a sample takes, for screen readers. */
  trialPath: (steps: string[]) => string
  issues: (count: number) => string
  /** What is missing. `branch` is the branch's name. */
  issue: (kind: FlowIssue["kind"], branch: string) => string
  publish: string
  publishFailed: string
  /** Shown when `onPublish` rejects without a message. */
  publishError: string
  retry: string
  view: string
  zoomOut: string
  zoomIn: string
  zoomFit: string
  zoomLevel: (percent: number) => string
  /** Name of a + on the line. `after` is what comes before it. */
  add: (after: string) => string
  addTitle: string
  wait: string
  waitFor: (amount: number, unit: "hour" | "day") => string
  waitLength: string
  waitUnit: string
  waitUnits: Record<"hour" | "day", string>
  split: string
  /** On the split itself. */
  splitRule: string
  splitHint: string
  merge: string
  end: string
  settings: string
  closeSettings: string
  removeStep: string
  /** On an action without options. */
  noSettings: string
  chooseOption: string
  removed: string
  splitRemoved: string
  branchRemoved: string
  undo: string
  closeNotice: string
  addBranch: string
  newBranch: (position: number) => string
  others: string
  branchName: string
  branchRule: string
  /** In place of the rule's sentence while the branch has no condition. */
  branchWithoutRule: string
  othersHint: string
  branchEnds: string
  removeBranch: string
  /** Over the canvas when a run went a way the flow no longer has. */
  runChanged: string
  /** In the history, for a step that was taken out of the flow. */
  stepGone: string
  /** In the history, on the split. */
  branchTaken: (branch: string) => string
  stopped: Record<Exclude<RunState, "done">, string>
}

const defaultLabels: FlowCanvasLabels = {
  canvas: "Akış tuvali",
  canvasHint: "Ok tuşlarıyla adımlar ve ekleme butonları arasında gezinin. Enter açar, Delete adımı kaldırır.",
  trigger: "Başlangıç",
  triggerQuestion: "Akış ne olunca başlasın",
  history: "Geçmiş",
  hasFailed: "hatalı çalışma var",
  tryWith: "Bir müşteriyle dene",
  trial: (actions) => `${formatCount(actions)} mesaj ya da işlem alırdı.`,
  trialPath: (steps) => `Yolu: ${steps.join(", ")}.`,
  issues: (count) => `${formatCount(count)} eksik`,
  issue: (kind, branch) =>
    ({
      trigger: "Akışın ne olunca başlayacağını seçin.",
      empty: "Akışta henüz adım yok. Çizgideki + ile ekleyin.",
      option: "Bu adım için bir seçim yapın.",
      rule: `“${branch}” kolunun koşulları tamamlanmadı.`,
      wait: "Bekleme süresini girin.",
      unreachable: "Bu adıma kimse ulaşamaz: önceki ayrımın bütün kolları bitiyor.",
    })[kind],
  publish: "Yayına al",
  publishFailed: "Akış yayına alınamadı",
  publishError: "Biraz sonra yeniden deneyin. Değişiklikleriniz duruyor.",
  retry: "Tekrar dene",
  view: "Görünüm",
  zoomOut: "Akışı uzaklaştır",
  zoomIn: "Akışı yakınlaştır",
  zoomFit: "Akışın tamamını göster",
  zoomLevel: (percent) => `%${percent}`,
  add: (after) => `Buraya adım ekle. Öncesi: ${after}`,
  addTitle: "Adım ekle",
  wait: "Bekle",
  waitFor: (amount, unit) => `${formatCount(amount)} ${unit === "day" ? "gün" : "saat"} sonra devam eder`,
  waitLength: "Ne kadar",
  waitUnit: "Birim",
  waitUnits: { hour: "Saat", day: "Gün" },
  split: "Kollara ayır",
  splitRule: "İlk uyan kola girer",
  splitHint: "Kollara soldan sağa bakılır, müşteri uyduğu ilk kola girer.",
  merge: "Kollar burada birleşir",
  end: "Akış biter",
  settings: "Adım ayarları",
  closeSettings: "Ayarları kapat",
  removeStep: "Adımı kaldır",
  noSettings: "Bu adımın ayarı yok.",
  chooseOption: "Seçin",
  removed: "Adım kaldırıldı",
  splitRemoved: "Ayrım ve kolları kaldırıldı",
  branchRemoved: "Kol kaldırıldı",
  undo: "Geri al",
  closeNotice: "Bildirimi kapat",
  addBranch: "Kol ekle",
  newBranch: (position) => `${position}. kol`,
  others: "Diğerleri",
  branchName: "Kolun adı",
  branchRule: "Kimler girsin",
  branchWithoutRule: "Koşul eklenene kadar bu kola kimse girmez.",
  othersHint: "Diğer kollara uymayan herkes buraya girer.",
  branchEnds: "Akış bu kolda bitsin",
  removeBranch: "Bu kolu kaldır",
  runChanged: "Akış bu çalışmadan sonra değişti. Yalnız kaydı olan adımlar işaretli.",
  stepGone: "Akıştan kaldırılmış adım",
  branchTaken: (branch) => `${branch} koluna girdi`,
  stopped: { failed: "Burada hata oldu", waiting: "Burada bekliyor" },
}

type FlowCanvasProps = Omit<React.ComponentProps<"div">, "children" | "defaultValue"> & {
  /** Name of the flow, over the canvas. */
  name: string
  value: FlowValue
  /** Called on every edit, also while something is still missing. */
  onValueChange: (value: FlowValue) => void
  /** What can start the flow. */
  triggers: FlowOption[]
  /** What the flow can do. */
  actions: FlowAction[]
  /** What the conditions of a branch can look at. */
  fields: RuleField[]
  /** Records to try the flow with. The way each one takes is drawn; nothing is sent. */
  samples?: FlowSample[]
  /** Puts the flow live. The button waits until nothing is missing. Reject with an Error to show its message. */
  onPublish?: (value: FlowValue) => Promise<unknown>
  /** What really happened. Adds a drawer; an opened run is drawn on the flow. */
  history?: FlowHistory
  /** Shown under the choice of an action, e.g. a picture of the chosen popup. */
  renderPreview?: (step: FlowActionStep) => React.ReactNode
  /** Height of the canvas in px. */
  height?: number
  /** Placeholder steps until the flow has arrived; `value` is not shown meanwhile. */
  loading?: boolean
  /** Replaces the Turkish texts. Pass only the ones you change. */
  labels?: Partial<FlowCanvasLabels>
}

/* ------------------------------------------------------------- the camera */

const ZOOMS = [0.4, 0.5, 0.6, 0.7, 0.8, 0.9, 1, 1.15, 1.3]
const MIN_ZOOM = ZOOMS[0]
const MAX_ZOOM = ZOOMS[ZOOMS.length - 1]
/** Below this the words are hard to read, so the first view never starts smaller. */
const READABLE = 0.85

type Spot = { x: number; y: number }

/**
 * Pan and zoom over a plain scroll container, so touch panning, scrollbars and handing the wheel on to the page at
 * the end all stay the browser's. Zoom keeps the point under the pointer or between the fingers where it is.
 */
function useCamera({ width, height }: FlowDrawing, smooth: boolean) {
  const view = React.useRef<HTMLDivElement>(null)
  /** The same element as state: it only appears once the flow is loaded, and the listeners have to notice. */
  const [frame, setFrame] = React.useState<HTMLDivElement | null>(null)
  const attach = React.useCallback((node: HTMLDivElement | null) => {
    view.current = node
    setFrame(node)
  }, [])
  const sheet = React.useRef<HTMLDivElement>(null)
  const [camera, setCamera] = React.useState({ zoom: 1 })
  /** What the next wheel or pinch event builds on; may be ahead of the screen. */
  const target = React.useRef(1)
  /** Scrolling that has to wait until the new size is on screen. */
  const settle = React.useRef<(() => void) | null>(null)

  React.useLayoutEffect(() => {
    settle.current?.()
    settle.current = null
  }, [camera])

  function setZoom(zoom: number, then: () => void) {
    target.current = Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, zoom))
    settle.current = then
    setCamera({ zoom: target.current })
  }

  function center(top?: number) {
    const box = view.current
    if (!box) return
    box.scrollLeft = (width * target.current - box.clientWidth) / 2
    if (top !== undefined) box.scrollTop = top
  }

  /** The point of the drawing under a point of the screen. */
  function planPoint(at: Spot): Spot {
    const box = sheet.current!.getBoundingClientRect()
    const scale = box.width / width || 1
    return { x: (at.x - box.left) / scale, y: (at.y - box.top) / scale }
  }

  function middleOfView(): Spot {
    const box = view.current!.getBoundingClientRect()
    return { x: box.left + box.width / 2, y: box.top + box.height / 2 }
  }

  function zoomTo(zoom: number, at: Spot = middleOfView(), hold: Spot = planPoint(at)) {
    setZoom(zoom, () => {
      const box = sheet.current?.getBoundingClientRect()
      if (!box || !view.current) return
      view.current.scrollLeft += box.left + hold.x * target.current - at.x
      view.current.scrollTop += box.top + hold.y * target.current - at.y
    })
  }

  function zoomStep(by: 1 | -1) {
    const now = target.current
    const next = by > 0 ? ZOOMS.find((level) => level > now + 0.001) : [...ZOOMS].reverse().find((level) => level < now - 0.001)
    if (next) zoomTo(next)
  }

  function fit() {
    const box = view.current
    if (!box) return
    const room = Math.min(box.clientWidth / width, box.clientHeight / height, 1)
    setZoom(Math.floor(room * 20) / 20, () => center(0))
  }

  /** Scrolls a step into the part of the canvas that `cover` leaves free. Does nothing when it is in view, unless `always`. */
  function bring(node: { x: number; y: number; w: number; h: number }, { cover, always = false }: { cover?: Element | null; always?: boolean } = {}) {
    const [box, drawn] = [view.current, sheet.current?.getBoundingClientRect()]
    if (!box || !drawn) return
    const free = box.getBoundingClientRect()
    const area = { left: free.left, top: free.top, right: free.left + box.clientWidth, bottom: free.top + box.clientHeight }
    const over = cover?.getBoundingClientRect()
    if (over && over.width < box.clientWidth - 100) area.right = Math.min(area.right, over.left)
    else if (over) area.bottom = Math.min(area.bottom, over.top)
    const scale = drawn.width / width
    const at = { left: drawn.left + node.x * scale, top: drawn.top + node.y * scale, right: drawn.left + (node.x + node.w) * scale, bottom: drawn.top + (node.y + node.h) * scale }
    const margin = 12
    if (!always && at.left >= area.left + margin && at.right <= area.right - margin && at.top >= area.top + margin && at.bottom <= area.bottom - margin) return
    box.scrollBy({ left: (at.left + at.right - area.left - area.right) / 2, top: (at.top + at.bottom - area.top - area.bottom) / 2, behavior: smooth ? "smooth" : "auto" })
  }

  // The first view is readable and starts at the top; the whole flow is one button away. Later the middle stays the
  // middle when the canvas gets wider or narrower.
  const latest = React.useRef({ setZoom, center, zoomTo, planPoint, width })
  React.useEffect(() => {
    latest.current = { setZoom, center, zoomTo, planPoint, width }
  })
  React.useEffect(() => {
    const box = frame
    if (!box) return
    let before = 0
    const observer = new ResizeObserver(() => {
      const now = box.clientWidth
      if (now === 0 || now === before) return
      const { setZoom, center, width } = latest.current
      if (before === 0) setZoom(Math.max(READABLE, Math.min(1, Math.floor((now / width) * 20) / 20)), () => center(0))
      else box.scrollLeft += (before - now) / 2
      before = now
    })
    observer.observe(box)

    // Only ⌘/Ctrl + wheel, which is also what a trackpad pinch sends. A plain wheel scrolls, and moves the page at the end.
    const onWheel = (event: WheelEvent) => {
      if (!event.ctrlKey && !event.metaKey) return
      event.preventDefault()
      const pixels = event.deltaMode === 1 ? event.deltaY * 16 : event.deltaY
      latest.current.zoomTo(target.current * Math.exp(-Math.max(-60, Math.min(60, pixels)) * 0.01), { x: event.clientX, y: event.clientY })
    }

    // One finger is the browser's own scrolling. Two fingers zoom around the point between them, and carry it along.
    let pinch: { distance: number; zoom: number; hold: Spot } | null = null
    const spread = ([a, b]: TouchList) => ({ distance: Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY), at: { x: (a.clientX + b.clientX) / 2, y: (a.clientY + b.clientY) / 2 } })
    const onTouchStart = (event: TouchEvent) => {
      if (event.touches.length !== 2) return void (pinch = null)
      const { distance, at } = spread(event.touches)
      pinch = { distance, zoom: target.current, hold: latest.current.planPoint(at) }
      if (event.cancelable) event.preventDefault()
    }
    const onTouchMove = (event: TouchEvent) => {
      if (!pinch || event.touches.length !== 2) return
      if (event.cancelable) event.preventDefault()
      const { distance, at } = spread(event.touches)
      latest.current.zoomTo((pinch.zoom * distance) / Math.max(1, pinch.distance), at, pinch.hold)
    }
    const onTouchEnd = () => (pinch = null)

    box.addEventListener("wheel", onWheel, { passive: false })
    box.addEventListener("touchstart", onTouchStart, { passive: false })
    box.addEventListener("touchmove", onTouchMove, { passive: false })
    box.addEventListener("touchend", onTouchEnd)
    box.addEventListener("touchcancel", onTouchEnd)
    return () => {
      observer.disconnect()
      box.removeEventListener("wheel", onWheel)
      box.removeEventListener("touchstart", onTouchStart)
      box.removeEventListener("touchmove", onTouchMove)
      box.removeEventListener("touchend", onTouchEnd)
      box.removeEventListener("touchcancel", onTouchEnd)
    }
  }, [frame])

  return { view, attach, sheet, zoom: camera.zoom, zoomStep, fit, bring }
}

/** Dragging the ground with a mouse or pen moves the view. Touch does that by itself. Tells whether a click was one. */
function useGroundDrag(view: React.RefObject<HTMLDivElement | null>) {
  const from = React.useRef<{ id: number; x: number; y: number; left: number; top: number } | null>(null)
  const moved = React.useRef(false)
  const stop = () => {
    from.current = null
  }
  return {
    wasDragged: () => moved.current,
    handlers: {
      onPointerDown(event: React.PointerEvent<HTMLDivElement>) {
        moved.current = false
        // React also reports what happens in the menu of a +, which hangs outside the canvas.
        if (event.button !== 0 || event.pointerType === "touch" || !view.current || !view.current.contains(event.target as Node) || (event.target as Element).closest("button")) return
        const box = event.currentTarget.getBoundingClientRect()
        // On the scrollbar: that is the browser's.
        if (event.clientX - box.left > event.currentTarget.clientWidth || event.clientY - box.top > event.currentTarget.clientHeight) return
        event.currentTarget.setPointerCapture(event.pointerId)
        from.current = { id: event.pointerId, x: event.clientX, y: event.clientY, left: view.current.scrollLeft, top: view.current.scrollTop }
      },
      onPointerMove(event: React.PointerEvent<HTMLDivElement>) {
        const start = from.current
        if (!start || start.id !== event.pointerId) return
        if (Math.hypot(event.clientX - start.x, event.clientY - start.y) >= 4) moved.current = true
        event.currentTarget.scrollTo(start.left - event.clientX + start.x, start.top - event.clientY + start.y)
      },
      onPointerUp: stop,
      onPointerCancel: stop,
      onLostPointerCapture: stop,
    },
  }
}

/* -------------------------------------------------------------- component */

/** Customers wait at a step by its id, so one that was used is never given out again. Only called from events. */
const newId = () => `yeni-${Math.random().toString(36).slice(2, 10)}`
const newBranch = (name: string): FlowBranch => ({ id: newId(), name, rule: { id: newId(), kind: "group", join: "all", items: [] }, steps: [] })
const addKey = (edge: FlowEdge) => `add:${edge.lane}:${edge.index}`

/** Who is being followed through the flow: a sample or a real run. */
type Traveller = {
  key: string
  path: FlowPath
  stop?: { step: string; state: RunState }
  /** The flow no longer leads the way the run went: only what its log has is shown. */
  changed?: boolean
}

/** An automation on a canvas: compact steps, + on every line, branches that part and meet again. */
function FlowCanvas({
  name,
  value,
  onValueChange,
  triggers,
  actions,
  fields,
  samples = [],
  onPublish,
  history,
  renderPreview,
  height = 640,
  loading = false,
  labels: labelsProp,
  className,
  onKeyDown,
  ...props
}: FlowCanvasProps) {
  const labels = { ...defaultLabels, ...labelsProp }
  const reduce = usePrefersReducedMotion()
  const id = React.useId()
  const [selected, setSelected] = React.useState<string | null>(null)
  const [sampleId, setSampleId] = React.useState<string | null>(null)
  const [historyOpen, setHistoryOpen] = React.useState(false)
  const [runId, setRunId] = React.useState<string | null>(null)
  /** What was taken away last. `after` is the flow without it: once that is no longer on screen there is nothing to take back. */
  const [removed, setRemoved] = React.useState<{ before: FlowValue; after: string; text: string } | null>(null)
  const undo = removed && !loading && JSON.stringify(value) === removed.after ? removed : null
  /** The one item of the canvas that Tab reaches; the arrow keys move it. */
  const [current, setCurrent] = React.useState("trigger")
  const [publishing, setPublishing] = React.useState(false)
  const [publishError, setPublishError] = React.useState("")
  const panel = React.useRef<HTMLElement>(null)
  const historyButton = React.useRef<HTMLButtonElement>(null)
  const focusNext = React.useRef<"panel" | { item: string } | null>(null)
  const alive = React.useRef(true)

  const drawing = React.useMemo(() => layoutFlow(value), [value])
  const camera = useCamera(drawing, !reduce)
  const { view, attach, sheet, zoom } = camera
  const ground = useGroundDrag(view)

  const issues = loading ? [] : flowIssues(value, { triggers, actions, fields })
  const sample = samples.find((item) => item.id === sampleId)
  const run = historyOpen ? history?.runs.find((item) => item.id === runId) : undefined
  const traveller: Traveller | null = run
    ? { key: `run-${run.id}-${run.state}`, ...wayOf(run, value), stop: run.stopAt ? { step: run.stopAt, state: run.state } : undefined }
    : sample
      ? { key: `sample-${sample.id}`, path: followFlow(value.steps, sample.record) }
      : null
  const step = selected && selected !== "trigger" ? findStep(value.steps, selected)?.step : undefined
  const panelOpen = !loading && (selected === "trigger" || Boolean(step))
  const failed = history ? (history.counts?.failed ?? history.runs.filter((item) => item.state === "failed").length) : 0

  const describe = (item: FlowStep) => describeStep(item, actions, labels)
  const triggerLabel = triggers.find((option) => option.value === value.trigger)?.label ?? labels.chooseOption

  React.useEffect(() => {
    alive.current = true
    return () => {
      alive.current = false
    }
  }, [])

  // Focus moves once the change is on screen, and an opened step gets out from under its own settings.
  React.useEffect(() => {
    const target = focusNext.current
    focusNext.current = null
    if (target === "panel") panel.current?.focus({ preventScroll: true })
    else if (target) view.current?.querySelector<HTMLElement>(`[data-flow-item="${CSS.escape(target.item)}"]`)?.focus({ preventScroll: true })
    const node = drawing.nodes.find((item) => item.id === selected)
    if (node) camera.bring(node, { cover: panel.current })
    // eslint-disable-next-line react-hooks/exhaustive-deps -- only for a new choice or an edited flow, not on every zoom
  }, [selected, drawing])

  function edit(next: FlowValue) {
    setRemoved(null)
    setPublishError("")
    onValueChange(next)
  }
  /** An edit that takes something away. It can be taken back until the next edit. */
  function takeAway(next: FlowValue, text: string) {
    edit(next)
    setRemoved({ before: value, after: JSON.stringify(next), text })
  }

  const updateStep = (next: FlowStep, removed?: string) => {
    const lane = findStep(value.steps, next.id)?.lane
    if (!lane) return
    const edited = { ...value, steps: mapLane(value.steps, lane, (list) => list.map((item) => (item.id === next.id ? next : item))) }
    if (removed) takeAway(edited, removed)
    else edit(edited)
  }

  function insert(lane: string, index: number, next: FlowStep) {
    edit({ ...value, steps: mapLane(value.steps, lane, (list) => [...list.slice(0, index), next, ...list.slice(index)]) })
    setCurrent(next.id)
    setSelected(next.id)
  }

  function remove(target: string) {
    const found = findStep(value.steps, target)
    if (!found) return
    takeAway({ ...value, steps: mapLane(value.steps, found.lane, (list) => list.filter((item) => item.id !== target)) }, found.step.type === "split" ? labels.splitRemoved : labels.removed)
    // On to the step before it, or the + that now stands in its place.
    const before = found.index > 0 ? laneSteps(value.steps, found.lane)[found.index - 1].id : found.lane === ROOT_LANE ? "trigger" : `add:${found.lane}:0`
    focusNext.current = { item: before }
    setCurrent(before)
    setSelected(null)
  }

  function takeBack() {
    if (!undo) return
    setRemoved(null)
    onValueChange(undo.before)
  }

  function open(target: string, byKeyboard: boolean) {
    if (historyOpen) toggleHistory(false)
    // With the mouse the focus stays on the step, so Delete still works on it.
    if (byKeyboard) focusNext.current = "panel"
    setSelected(target)
  }

  function closePanel() {
    if (selected) focusNext.current = { item: selected }
    setSelected(null)
  }

  function toggleHistory(next: boolean) {
    setHistoryOpen(next)
    setRunId(null)
    setSampleId(null)
    setSelected(null)
  }

  /** Follows someone from the start, so the start has to be in view. */
  function showStart() {
    camera.bring(drawing.nodes[0])
  }

  function nextIssue() {
    const at = issues.findIndex((issue) => issue.step === selected)
    open(issues[(at + 1) % issues.length].step, true)
  }

  async function publish() {
    if (!onPublish || publishing) return
    setPublishing(true)
    setPublishError("")
    try {
      await onPublish(value)
    } catch (reason) {
      if (alive.current) setPublishError((reason instanceof Error && reason.message) || labels.publishError)
    } finally {
      if (alive.current) setPublishing(false)
    }
  }

  function stepsOf(item: FlowRun): RunStep[] {
    const { path, changed } = wayOf(item, value)
    const ids = changed ? loggedSteps(item) : path.path.map((passed) => passed.id)
    return [
      { id: "trigger", label: triggerLabel, at: item.log?.trigger ?? item.at },
      ...ids.map((passedId) => {
        const at = item.log?.[passedId]
        const passed = findStep(value.steps, passedId)?.step
        if (!passed) return { id: passedId, label: labels.stepGone, at }
        const { title, kind } = describe(passed)
        const branch = passed.type === "split" && !changed ? branchFor(passed, item.record) : undefined
        return { id: passedId, label: title, detail: branch ? labels.branchTaken(branch.name) : passed.type === "action" ? kind : undefined, at }
      }),
    ]
  }

  return (
    <div
      data-slot="flow-canvas"
      aria-busy={loading || undefined}
      className={cn("@container/flow w-full min-w-0 overflow-hidden rounded-xl bg-card shadow-card", className)}
      onKeyDown={(event) => {
        onKeyDown?.(event)
        // A menu or list that closed on the same Escape has already marked it.
        if (event.defaultPrevented) return
        const typing = (event.target as Element).closest("input,textarea")
        if (event.key === "z" && (event.metaKey || event.ctrlKey) && !event.shiftKey && undo && !typing) {
          event.preventDefault()
          takeBack()
        }
        if (event.key !== "Escape" || (!panelOpen && !historyOpen)) return
        event.stopPropagation()
        if (panelOpen) closePanel()
        else if (runId) setRunId(null)
        else {
          toggleHistory(false)
          historyButton.current?.focus()
        }
      }}
      {...props}
    >
      {/* Narrow: name and publish on the first line, everything for looking at the flow below. */}
      <div className="flex min-h-14 flex-wrap items-center gap-x-3 gap-y-2 border-b px-4 py-2.5">
        <h2 className="min-w-0 flex-1 truncate text-[15px] font-semibold">{name}</h2>
        <div className="flex items-center gap-2 empty:hidden @max-2xl/flow:order-last @max-2xl/flow:w-full">
          {history && (
            <Button ref={historyButton} type="button" variant={historyOpen ? "soft" : "ghost"} size="sm" aria-pressed={historyOpen} disabled={loading} onClick={() => toggleHistory(!historyOpen)}>
              <HistoryIcon data-icon="inline-start" />
              {labels.history}
              {failed > 0 && (
                <span className="size-1.5 rounded-full bg-danger">
                  <span className="sr-only">, {labels.hasFailed}</span>
                </span>
              )}
            </Button>
          )}
          {samples.length > 0 && (
            <Select
              value={sample?.id ?? "none"}
              disabled={loading}
              onValueChange={(next) => {
                setRunId(null)
                setSampleId(next === "none" ? null : next)
                if (next !== "none") showStart()
              }}
            >
              <SelectTrigger size="sm" aria-label={labels.tryWith} className="w-48 @max-2xl/flow:min-w-0 @max-2xl/flow:flex-1">
                <PlayIcon aria-hidden className="size-3.5! text-icon" />
                <span className="min-w-0 flex-1 truncate text-left">
                  <SelectValue />
                </span>
              </SelectTrigger>
              <SelectContent position="popper" align="end">
                <SelectItem value="none">{labels.tryWith}</SelectItem>
                {samples.map((item) => (
                  <SelectItem key={item.id} value={item.id}>
                    {item.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          )}
        </div>
        {(onPublish || issues.length > 0) && (
          <div className="flex items-center gap-2">
            {issues.length > 0 && (
              <Button type="button" variant="soft" color="amber" size="sm" onClick={nextIssue}>
                <TriangleAlertIcon data-icon="inline-start" />
                {labels.issues(issues.length)}
              </Button>
            )}
            {onPublish && (
              <Button type="button" size="sm" loading={publishing} disabled={loading || issues.length > 0} onClick={() => void publish()}>
                {labels.publish}
              </Button>
            )}
          </div>
        )}
      </div>

      {publishError && (
        <div className="border-b p-3">
          <Banner
            status="danger"
            title={labels.publishFailed}
            onDismiss={() => setPublishError("")}
            actions={
              <Button type="button" size="sm" variant="outline" onClick={() => void publish()}>
                {labels.retry}
              </Button>
            }
          >
            {publishError}
          </Banner>
        </div>
      )}

      <div className="relative">
        <div role="status" className={cn((sample || traveller?.changed) && !loading && "border-b px-4 py-2 text-[13px]", sample && !loading && "@2xl/flow:absolute @2xl/flow:top-4 @2xl/flow:left-4 @2xl/flow:z-10 @2xl/flow:rounded-lg @2xl/flow:border-0 @2xl/flow:bg-card @2xl/flow:px-3 @2xl/flow:shadow-raised")}>
          {sample && traveller && !loading && (
            <>
              <strong className="font-medium">{sample.label}</strong>{" "}
              <span className="text-muted-foreground">
                {sample.hint}. {labels.trial(traveller.path.path.filter((item) => item.type === "action").length)}
              </span>
              <span className="sr-only">
                {labels.trialPath(traveller.path.path.map((item) => (item.type === "split" ? labels.branchTaken(branchFor(item, sample.record)?.name ?? "") : describe(item).title)))}
              </span>
            </>
          )}
          {traveller?.changed && !loading && <span className="text-muted-foreground">{labels.runChanged}</span>}
        </div>

        <div className="relative flex @max-2xl/flow:flex-col" style={{ height }}>
          <div className="relative min-h-0 min-w-0 flex-1">
            {loading ? (
              <LoadingFlow />
            ) : (
              <div
                ref={attach}
                role="group"
                aria-label={labels.canvas}
                aria-describedby={`${id}-hint`}
                // Its own size container: the drawing centres itself without being measured.
                className="@container/view h-full cursor-grab touch-pan-x touch-pan-y overflow-auto overscroll-x-contain bg-muted/60 select-none [scrollbar-width:thin] active:cursor-grabbing"
                {...ground.handlers}
                onClick={(event) => {
                  const target = event.target as Element
                  if (!ground.wasDragged() && event.currentTarget.contains(target) && !target.closest("button")) setSelected(null)
                }}
                onFocusCapture={(event) => {
                  const item = event.target.getAttribute("data-flow-item")
                  if (item) setCurrent(item)
                }}
                // Capture: ArrowDown would otherwise open the menu of a +.
                onKeyDownCapture={(event) => {
                  const item = (event.target as Element).getAttribute("data-flow-item")
                  if (!item) return
                  if (event.key.startsWith("Arrow") && !event.altKey && !event.metaKey && !event.ctrlKey) {
                    event.preventDefault()
                    event.stopPropagation()
                    neighbour(event.currentTarget, event.target as HTMLElement, event.key)?.focus({ preventScroll: true })
                    const focused = document.activeElement?.getAttribute("data-flow-item")
                    const box = drawing.nodes.find((node) => node.id === focused) ?? plusBox(drawing, focused)
                    if (box) camera.bring(box)
                  }
                  if ((event.key === "Delete" || event.key === "Backspace") && !event.repeat && findStep(value.steps, item)) {
                    event.preventDefault()
                    remove(item)
                  }
                }}
              >
                <span id={`${id}-hint`} hidden>
                  {labels.canvasHint}
                </span>
                <div
                  // Room to scroll a step out from under the settings.
                  className={cn("relative box-content", panelOpen && "@2xl/flow:pr-[22.5rem] @max-2xl/flow:pb-[22rem]")}
                  style={{
                    width: `max(100cqw, ${drawing.width * zoom}px)`,
                    height: Math.max(drawing.height * zoom, height - 16),
                    backgroundImage: "radial-gradient(circle, var(--border-strong) 1px, transparent 1.2px)",
                    backgroundSize: `${22 * zoom}px ${22 * zoom}px`,
                  }}
                >
                  <div ref={sheet} className="absolute top-0 origin-top-left" style={{ left: `max(0px, calc((100cqw - ${drawing.width * zoom}px) / 2))`, width: drawing.width, height: drawing.height, transform: `scale(${zoom})` }}>
                    <Drawing
                      drawing={drawing}
                      zoom={zoom}
                      reduce={reduce}
                      traveller={traveller}
                      current={current}
                      selected={panelOpen ? selected : null}
                      issues={issues}
                      triggerLabel={triggerLabel}
                      value={value}
                      actions={actions}
                      labels={labels}
                      onOpen={open}
                      onInsert={insert}
                      onInserted={() => panel.current?.focus({ preventScroll: true })}
                    />
                  </div>
                </div>
              </div>
            )}

            <div role="toolbar" aria-label={labels.view} className={cn("absolute bottom-4 left-4 flex items-center rounded-lg bg-card p-0.5 shadow-raised", panelOpen && "@max-2xl/flow:hidden", loading && "hidden")}>
              <Button type="button" variant="ghost" size="icon-xs" aria-label={labels.zoomOut} disabled={zoom <= MIN_ZOOM} onClick={() => camera.zoomStep(-1)}>
                <MinusIcon />
              </Button>
              <span className="w-10 text-center text-xs text-muted-foreground tabular-nums">{labels.zoomLevel(Math.round(zoom * 100))}</span>
              <Button type="button" variant="ghost" size="icon-xs" aria-label={labels.zoomIn} disabled={zoom >= MAX_ZOOM} onClick={() => camera.zoomStep(1)}>
                <PlusIcon />
              </Button>
              <Button type="button" variant="ghost" size="icon-xs" aria-label={labels.zoomFit} onClick={camera.fit}>
                <MaximizeIcon />
              </Button>
            </div>

            <div role="status" className="pointer-events-none absolute inset-x-4 bottom-4 flex justify-center @max-2xl/flow:bottom-16">
              {undo && (
                <div className="pointer-events-auto flex animate-in items-center gap-1 rounded-lg bg-popover py-1 pr-1 pl-3 text-[13px] shadow-overlay duration-200 ease-(--ease-out) fade-in-0 slide-in-from-bottom-2 motion-reduce:slide-in-from-bottom-0">
                  <span className="pr-1">{undo.text}</span>
                  <Button type="button" variant="ghost" size="xs" onClick={takeBack}>
                    <Undo2Icon data-icon="inline-start" />
                    {labels.undo}
                  </Button>
                  <Button type="button" variant="ghost" size="icon-xs" aria-label={labels.closeNotice} onClick={() => setRemoved(null)}>
                    <XIcon />
                  </Button>
                </div>
              )}
            </div>
          </div>

          {historyOpen && history && (
            <RunHistory
              {...history}
              activeId={runId}
              onActiveChange={(next) => {
                setSampleId(null)
                setRunId(next)
                if (next) showStart()
              }}
              stepsOf={stepsOf}
              onStepSelect={(target) => {
                const node = drawing.nodes.find((item) => item.id === target)
                if (node) camera.bring(node, { always: true })
              }}
              onClose={() => {
                toggleHistory(false)
                historyButton.current?.focus()
              }}
              className="shrink-0 animate-in duration-200 ease-(--ease-out) fade-in-0 motion-reduce:translate-x-0 @max-2xl/flow:h-3/5 @max-2xl/flow:border-t @2xl/flow:w-86 @2xl/flow:border-l"
            />
          )}

          {panelOpen && (
            <aside
              ref={panel}
              tabIndex={-1}
              aria-label={labels.settings}
              className={cn(
                "absolute z-20 flex animate-in flex-col overflow-hidden bg-popover shadow-overlay duration-200 ease-(--ease-out) outline-none fade-in-0 motion-reduce:slide-in-from-bottom-0 motion-reduce:slide-in-from-right-0",
                "@2xl/flow:inset-y-4 @2xl/flow:right-4 @2xl/flow:w-86 @2xl/flow:rounded-xl @2xl/flow:slide-in-from-right-3",
                "@max-2xl/flow:inset-x-0 @max-2xl/flow:bottom-0 @max-2xl/flow:max-h-[62%] @max-2xl/flow:rounded-t-xl @max-2xl/flow:slide-in-from-bottom-4"
              )}
            >
              <StepPanel
                key={selected}
                title={step ? describe(step).action : labels.trigger}
                step={step}
                value={value}
                triggers={triggers}
                actions={actions}
                fields={fields}
                record={traveller ? (run ?? sample)?.record : undefined}
                issues={issues.filter((issue) => issue.step === selected)}
                preview={step?.type === "action" ? renderPreview?.(step) : null}
                labels={labels}
                onTriggerChange={(trigger) => edit({ ...value, trigger })}
                onStepChange={updateStep}
                onRemove={step && (() => remove(step.id))}
                onClose={closePanel}
              />
            </aside>
          )}
        </div>
      </div>
    </div>
  )
}

/** The steps a run has a time for, in the order it logged them, and the one it stands at. */
const loggedSteps = ({ log = {}, stopAt }: FlowRun) => [...Object.keys(log).filter((id) => id !== "trigger" && id !== stopAt), ...(stopAt ? [stopAt] : [])]

/**
 * The way a run went. It is worked out from today's flow, so it only counts while the two agree: the run stands on it,
 * and every action on it is in the log. Otherwise the log alone is shown, without lines between the steps.
 */
function wayOf(run: FlowRun, { steps }: FlowValue): { path: FlowPath; changed: boolean } {
  const path = followFlow(steps, run.record, run.stopAt)
  const { log } = run
  const agrees = (!run.stopAt || path.stopped) && (!log || (path.path.every((step) => step.type !== "action" || step.id === run.stopAt || step.id in log) && loggedSteps(run).every((id) => path.path.some((step) => step.id === id))))
  if (agrees) return { path, changed: false }
  const known = new Set(loggedSteps(run))
  return { path: { path: allSteps(steps).filter((step) => known.has(step.id)), reached: new Map(), stopped: path.stopped }, changed: true }
}

const laneSteps = (steps: FlowStep[], lane: string): FlowStep[] => {
  if (lane === ROOT_LANE) return steps
  for (const step of allSteps(steps)) if (step.type === "split") for (const branch of step.branches) if (branch.id === lane) return branch.steps
  return []
}

const plusBox = (drawing: FlowDrawing, key: string | null | undefined) => {
  const at = drawing.edges.find((edge) => addKey(edge) === key)?.add
  return at && { x: at.x - 24, y: at.y - 24, w: 48, h: 48 }
}

/** The nearest item in the direction of an arrow key. Sideways it stays on the same height as far as it can. */
function neighbour(root: HTMLElement, from: HTMLElement, key: string) {
  const center = (node: Element) => {
    const box = node.getBoundingClientRect()
    return { x: box.left + box.width / 2, y: box.top + box.height / 2 }
  }
  const here = center(from)
  const vertical = key === "ArrowUp" || key === "ArrowDown"
  const sign = key === "ArrowDown" || key === "ArrowRight" ? 1 : -1
  let best: { node: HTMLElement; score: number } | null = null
  for (const node of root.querySelectorAll<HTMLElement>("[data-flow-item]")) {
    if (node === from || getComputedStyle(node).visibility === "hidden") continue
    const at = center(node)
    const [along, across] = vertical ? [(at.y - here.y) * sign, Math.abs(at.x - here.x)] : [(at.x - here.x) * sign, Math.abs(at.y - here.y)]
    if (along < 4 || (!vertical && across > along * 2)) continue
    const score = along + across * (vertical ? 1.2 : 3)
    if (!best || score < best.score) best = { node, score }
  }
  return best?.node
}

function describeStep(step: FlowStep, actions: FlowAction[], labels: FlowCanvasLabels): { icon: React.ReactNode; kind: string; action: string; title: string } {
  if (step.type === "wait") return { icon: <ClockIcon />, kind: labels.wait, action: labels.wait, title: labels.waitFor(step.amount, step.unit) }
  if (step.type === "split") return { icon: <SplitIcon />, kind: labels.split, action: labels.split, title: labels.splitRule }
  const action = actions.find((item) => item.id === step.action)
  if (!action) return { icon: <TriangleAlertIcon />, kind: step.action, action: step.action, title: labels.chooseOption }
  return { icon: action.icon, kind: action.name, action: action.label, title: action.options.length === 0 ? action.label : (action.options.find((option) => option.value === step.option)?.label ?? labels.chooseOption) }
}

/* ------------------------------------------------------------ the drawing */

/** ms between two stretches of a followed way, and the most the last one waits. Slow enough to read, over within a second. */
const PACE = 90
const LONGEST = 800

type DrawingProps = {
  drawing: FlowDrawing
  zoom: number
  reduce: boolean
  traveller: Traveller | null
  current: string
  selected: string | null
  issues: FlowIssue[]
  triggerLabel: string
  value: FlowValue
  actions: FlowAction[]
  labels: FlowCanvasLabels
  onOpen: (id: string, byKeyboard: boolean) => void
  onInsert: (lane: string, index: number, step: FlowStep) => void
  onInserted: () => void
}

function Drawing({ drawing, zoom, reduce, traveller, current, selected, issues, triggerLabel, value, actions, labels, onOpen, onInsert, onInserted }: DrawingProps) {
  const reached = traveller?.path.reached
  const passed = new Set(traveller?.path.path.map((step) => step.id))
  const edgeLit = (edge: FlowEdge) => (reached?.get(edge.lane) ?? -1) >= edge.index
  // The lines light up in the order the person travels them, and each stop as its line arrives.
  const way = traveller ? drawing.edges.filter(edgeLit).sort((a, b) => a.y - b.y) : []
  const pace = Math.min(PACE, LONGEST / Math.max(1, way.length))
  const arrival = (node: FlowNodeBox) => way.filter((edge) => edge.y < node.y).length * pace

  function nodeLit(node: FlowNodeBox) {
    if (!traveller) return false
    if (node.kind === "trigger") return true
    if (node.step) return passed.has(node.step.id)
    const at = reached?.get(node.lane) ?? -1
    return node.kind === "merge" ? at > node.index : at >= node.index
  }

  const branchNames = new Map(allSteps(value.steps).flatMap((step) => (step.type === "split" ? step.branches.map((branch) => [branch.id, branch.name] as const) : [])))
  function before(edge: FlowEdge) {
    const previous = laneSteps(value.steps, edge.lane)[edge.index - 1]
    if (!previous) return branchNames.get(edge.lane) ?? labels.trigger
    const { kind, title } = describeStep(previous, actions, labels)
    return `${kind}, ${title}`
  }

  const adds = drawing.edges.filter((edge) => edge.add)
  const reachable = drawing.nodes.some((node) => node.id === current && (node.kind === "step" || node.kind === "trigger")) || (!traveller && adds.some((edge) => addKey(edge) === current)) ? current : "trigger"

  return (
    <>
      <svg aria-hidden width={drawing.width} height={drawing.height} className="absolute inset-0 overflow-visible" fill="none">
        {drawing.edges.map((edge) => (
          <path key={edge.id} d={edge.d} stroke="var(--border-strong)" strokeWidth="1.5" strokeDasharray={traveller && !edgeLit(edge) ? "3 5" : undefined} />
        ))}
        <AnimatePresence>
          {traveller && (
            // A new traveller starts over from the top; the old way fades at once instead of finishing.
            <motion.g key={traveller.key} exit={{ opacity: 0, transition: { duration: 0.1 } }}>
              {way.map((edge, index) => (
                <motion.path
                  key={edge.id}
                  d={edge.d}
                  stroke="var(--success)"
                  strokeWidth="2.5"
                  strokeLinecap="round"
                  initial={reduce ? { opacity: 0 } : { opacity: 0, pathLength: 0 }}
                  animate={reduce ? { opacity: 1 } : { opacity: 1, pathLength: 1 }}
                  transition={reduce ? { duration: 0.15 } : { pathLength: { duration: (pace * 1.8) / 1000, ease: EASE_IN_OUT, delay: (index * pace) / 1000 }, opacity: { duration: 0.01, delay: (index * pace) / 1000 } }}
                />
              ))}
            </motion.g>
          )}
        </AnimatePresence>
      </svg>

      {/* In reading order, so a screen reader meets the steps the way a customer does. */}
      {[...drawing.nodes, ...adds]
        .sort((a, b) => a.order - b.order)
        .map((item) => {
          if ("d" in item)
            return (
              <AddStep
                key={addKey(item)}
                item={addKey(item)}
                at={item.add!}
                zoom={zoom}
                focusable={reachable === addKey(item)}
                hidden={traveller !== null}
                label={labels.add(before(item))}
                nested={item.lane !== ROOT_LANE}
                actions={actions}
                labels={labels}
                onAdd={(step) => onInsert(item.lane, item.index, step)}
                onAdded={onInserted}
              />
            )
          const lit = nodeLit(item)
          const stop = traveller?.stop?.step === item.id ? traveller.stop.state : undefined
          const glow = <Glow traveller={lit ? traveller : null} delay={reduce ? 0 : arrival(item)} stop={stop} round={item.kind === "merge" || item.kind === "end"} />
          const box = { left: item.x, top: item.y, width: item.w, height: item.h }
          if (item.kind === "merge" || item.kind === "end")
            return (
              <span key={item.id} title={item.kind === "merge" ? labels.merge : undefined} className="absolute flex items-center justify-center gap-1.5 rounded-full bg-card text-[13px] text-muted-foreground shadow-raised" style={box}>
                {glow}
                {item.kind === "merge" ? (
                  <MergeIcon aria-hidden className="size-3.5 rotate-180" />
                ) : (
                  <>
                    <FlagIcon aria-hidden className="size-3.5" />
                    {labels.end}
                  </>
                )}
              </span>
            )
          return (
            <FlowNode
              key={item.id}
              box={box}
              item={item.id}
              step={item.step}
              triggerLabel={triggerLabel}
              actions={actions}
              labels={labels}
              focusable={reachable === item.id}
              selected={selected === item.id}
              aside={traveller !== null && !lit}
              broken={issues.some((issue) => issue.step === item.id && issue.kind !== "empty")}
              taken={(branch) => (lit && reached ? reached.has(branch) : false)}
              delay={reduce ? 0 : arrival(item)}
              stop={stop}
              glow={glow}
              onOpen={(byKeyboard) => onOpen(item.id, byKeyboard)}
            />
          )
        })}
    </>
  )
}

/** The ring of a stop on the way. It lies over the box, so its delay never holds up the box itself. */
function Glow({ traveller, delay, stop, round }: { traveller: Traveller | null; delay: number; stop?: RunState; round: boolean }) {
  const color = stop === "failed" ? "shadow-[0_0_0_2px_var(--danger)]" : stop === "waiting" ? "shadow-[0_0_0_2px_var(--warning)]" : "shadow-[0_0_0_2px_var(--success)]"
  return (
    <AnimatePresence>
      {traveller && (
        <motion.span
          key={traveller.key}
          aria-hidden
          data-lit
          initial={{ opacity: 0 }}
          animate={{ opacity: 1, transition: { duration: 0.15, ease: EASE_OUT, delay: delay / 1000 } }}
          exit={{ opacity: 0, transition: { duration: 0.1 } }}
          className={cn("pointer-events-none absolute inset-0", round ? "rounded-full" : "rounded-xl", color)}
        />
      )}
    </AnimatePresence>
  )
}

/** One color per kind of step, so the shape of a flow reads from far away. The icon and the words say it too. */
const looks = {
  trigger: "bg-violet-subtle text-violet-subtle-foreground",
  action: "bg-green-subtle text-green-subtle-foreground",
  split: "bg-blue-subtle text-blue-subtle-foreground",
  wait: "bg-amber-subtle text-amber-subtle-foreground",
} as const

type FlowNodeProps = {
  item: string
  box: React.CSSProperties
  step?: FlowStep
  triggerLabel: string
  actions: FlowAction[]
  labels: FlowCanvasLabels
  focusable: boolean
  selected: boolean
  /** Someone is followed and does not come by here. */
  aside: boolean
  broken: boolean
  taken: (branch: string) => boolean
  delay: number
  stop?: RunState
  glow: React.ReactNode
  onOpen: (byKeyboard: boolean) => void
}

function FlowNode({ item, box, step, triggerLabel, actions, labels, focusable, selected, aside, broken, taken, delay, stop, glow, onOpen }: FlowNodeProps) {
  const { icon, kind, title } = step ? describeStep(step, actions, labels) : { icon: <ZapIcon />, kind: labels.trigger, title: triggerLabel }
  const stopped = stop && stop !== "done" ? stop : null
  return (
    <button
      type="button"
      data-flow-node
      data-flow-item={item}
      tabIndex={focusable ? 0 : -1}
      aria-expanded={selected}
      // A click without a pointer comes from Enter or Space.
      onClick={(event) => onOpen(event.detail === 0)}
      className={cn(
        "absolute flex cursor-pointer flex-col rounded-xl text-left transition-[box-shadow,background-color] duration-150 outline-none focus-visible:ring-3 focus-visible:ring-ring/60",
        // Steps back without fading, so its words stay readable.
        aside ? "bg-background shadow-[0_0_0_1px_var(--border)]" : "bg-card shadow-card hover:shadow-raised-hover",
        broken && "shadow-[0_0_0_1.5px_var(--warning)]!",
        selected && "shadow-[0_0_0_2px_var(--foreground),0_8px_20px_-8px_var(--shade-3)]!"
      )}
      style={box}
    >
      {!selected && glow}
      <span className="flex h-[72px] w-full shrink-0 items-center gap-3 px-3.5">
        <span aria-hidden className={cn("flex size-10 shrink-0 items-center justify-center rounded-lg transition-[background-color,color] duration-150 [&_svg]:size-[18px]", aside ? "bg-muted text-icon" : looks[step?.type ?? "trigger"])}>
          {icon}
        </span>
        <span className="flex min-w-0 flex-1 flex-col">
          <span className="truncate text-xs text-muted-foreground">
            {kind}
            <span className="sr-only">: </span>
          </span>
          <span className={cn("truncate text-sm font-medium transition-[color] duration-150", aside && "text-muted-foreground")}>{title}</span>
        </span>
        {stopped === "failed" && <TriangleAlertIcon aria-label={labels.stopped.failed} className="size-4 shrink-0 text-danger" />}
        {stopped === "waiting" && <ClockIcon aria-label={labels.stopped.waiting} className="size-4 shrink-0 text-warning-subtle-foreground" />}
        {broken && !stopped && <TriangleAlertIcon aria-label={labels.issues(1)} className="size-4 shrink-0 text-warning-subtle-foreground" />}
      </span>
      {step?.type === "split" && (
        <span className="flex h-9 w-full divide-x overflow-hidden rounded-b-xl border-t bg-muted/50">
          {step.branches.map((branch) => {
            const chosen = taken(branch.id)
            return (
              <span
                key={branch.id}
                // The answer to "which way" comes a beat after the question was reached.
                style={{ transitionDelay: chosen ? `${delay + 60}ms` : "0ms" }}
                className={cn("flex min-w-0 flex-1 items-center justify-center gap-1 px-2 text-xs transition-[background-color,color] duration-150", branch.rule && !aside ? "font-medium" : "text-muted-foreground", chosen && "bg-success-subtle text-success-subtle-foreground")}
              >
                <span className="truncate">{branch.name}</span>
              </span>
            )
          })}
        </span>
      )}
    </button>
  )
}

type AddStepProps = {
  item: string
  at: FlowPoint
  zoom: number
  focusable: boolean
  hidden: boolean
  label: string
  /** Inside a branch: no split in a split, that is more than most people can follow. */
  nested: boolean
  actions: FlowAction[]
  labels: FlowCanvasLabels
  onAdd: (step: FlowStep) => void
  /** The menu is gone after a choice: the focus may move on. */
  onAdded: () => void
}

function AddStep({ item, at, zoom, focusable, hidden, label, nested, actions, labels, onAdd, onAdded }: AddStepProps) {
  const [open, setOpen] = React.useState(false)
  const picked = React.useRef(false)
  const touched = React.useRef(false)
  // Shrinks slower than the drawing: never under 24px to press and 18px to see. 60 is the length of a line.
  const target = Math.min(60, Math.max(32, 24 / zoom))
  const circle = Math.min(target, Math.max(22, 18 / zoom))

  function add(step: FlowStep) {
    picked.current = true
    onAdd(step)
  }

  return (
    <DropdownMenu open={open} onOpenChange={setOpen}>
      <DropdownMenuTrigger asChild>
        <button
          type="button"
          // The menu opens as soon as it is pressed. A finger may only be starting to scroll, so it waits for the tap.
          onPointerDown={(event) => {
            touched.current = event.pointerType === "touch"
            if (touched.current) event.preventDefault()
          }}
          onClick={() => {
            if (touched.current) setOpen(true)
            touched.current = false
          }}
          data-flow-item={item}
          tabIndex={focusable ? 0 : -1}
          aria-label={label}
          className={cn("group/plus absolute z-10 flex -translate-x-1/2 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full outline-none", hidden && "invisible")}
          style={{ left: at.x, top: at.y, width: target, height: target }}
        >
          <span
            className="flex items-center justify-center rounded-full bg-card text-icon shadow-raised transition-[scale,background-color,color] duration-150 ease-out group-focus-visible/plus:ring-3 group-focus-visible/plus:ring-ring/60 group-aria-expanded/plus:bg-primary group-aria-expanded/plus:text-primary-foreground motion-reduce:transition-[background-color,color] [@media(hover:hover)]:group-hover/plus:scale-115 [@media(hover:hover)]:group-hover/plus:bg-primary [@media(hover:hover)]:group-hover/plus:text-primary-foreground motion-reduce:group-hover/plus:scale-100!"
            style={{ width: circle, height: circle }}
          >
            <PlusIcon style={{ width: circle * 0.64, height: circle * 0.64 }} />
          </span>
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent
        align="center"
        className="w-52"
        onCloseAutoFocus={(event) => {
          // The menu holds on to the focus until it is gone; only then can it go to the settings of the new step.
          if (!picked.current) return
          picked.current = false
          event.preventDefault()
          onAdded()
        }}
      >
        <DropdownMenuLabel>{labels.addTitle}</DropdownMenuLabel>
        {actions.map((action) => (
          <DropdownMenuItem key={action.id} onSelect={() => add({ id: newId(), type: "action", action: action.id, option: action.options[0]?.value ?? "" })}>
            {action.icon}
            {action.label}
          </DropdownMenuItem>
        ))}
        {actions.length > 0 && <DropdownMenuSeparator />}
        <DropdownMenuItem onSelect={() => add({ id: newId(), type: "wait", amount: 1, unit: "day" })}>
          <ClockIcon />
          {labels.wait}
        </DropdownMenuItem>
        {!nested && (
          <DropdownMenuItem onSelect={() => add({ id: newId(), type: "split", branches: [newBranch(labels.newBranch(1)), { id: newId(), name: labels.others, rule: null, steps: [] }] })}>
            <SplitIcon />
            {labels.split}
          </DropdownMenuItem>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

/* ----------------------------------------------------------- the settings */

type StepPanelProps = {
  title: string
  /** Without a step: the trigger. */
  step?: FlowStep
  value: FlowValue
  triggers: FlowOption[]
  actions: FlowAction[]
  fields: RuleField[]
  /** Who is being followed: the conditions say how they did. */
  record?: RuleRecord
  issues: FlowIssue[]
  preview: React.ReactNode
  labels: FlowCanvasLabels
  onTriggerChange: (trigger: string) => void
  onStepChange: (step: FlowStep, removed?: string) => void
  onRemove?: () => void
  onClose: () => void
}

function StepPanel({ title, step, value, triggers, actions, fields, record, issues, preview, labels, onTriggerChange, onStepChange, onRemove, onClose }: StepPanelProps) {
  const id = React.useId()
  const action = step?.type === "action" ? actions.find((item) => item.id === step.action) : undefined
  const nameOf = (branch?: string) => (step?.type === "split" && step.branches.find((item) => item.id === branch)?.name) || ""

  return (
    <>
      <div className="flex h-12 shrink-0 items-center gap-1 border-b pr-2 pl-4">
        <h3 className="min-w-0 flex-1 truncate text-sm font-semibold">{title}</h3>
        {onRemove && (
          <Button type="button" variant="ghost" size="icon-xs" aria-label={labels.removeStep} onClick={onRemove}>
            <Trash2Icon data-anim="wiggle" />
          </Button>
        )}
        <Button type="button" variant="ghost" size="icon-xs" aria-label={labels.closeSettings} onClick={onClose}>
          <XIcon />
        </Button>
      </div>
      <div className="flex min-h-0 flex-1 flex-col gap-5 overflow-y-auto overscroll-contain p-4">
        {issues.length > 0 && (
          <ul className="flex flex-col gap-1 text-[13px] text-warning-subtle-foreground">
            {issues.map((issue) => (
              <li key={`${issue.kind}-${issue.branch}`} className="flex items-start gap-1.5">
                <TriangleAlertIcon aria-hidden className="mt-0.5 size-3.5 shrink-0" />
                {labels.issue(issue.kind, nameOf(issue.branch))}
              </li>
            ))}
          </ul>
        )}
        {!step && <Picker id={`${id}-trigger`} label={labels.triggerQuestion} value={value.trigger} options={triggers} placeholder={labels.chooseOption} onChange={onTriggerChange} />}
        {step?.type === "action" &&
          (action && action.options.length === 0 ? (
            <p className="text-[13px] text-muted-foreground">{labels.noSettings}</p>
          ) : (
            action && <Picker id={`${id}-option`} label={action.name} value={step.option} options={action.options} placeholder={labels.chooseOption} onChange={(option) => onStepChange({ ...step, option })} />
          ))}
        {preview}
        {step?.type === "wait" && (
          <Field>
            <span className="text-sm font-medium">{labels.waitLength}</span>
            <div className="flex flex-wrap gap-2">
              <NumberStepper label={labels.waitLength} value={step.amount} min={1} max={90} onValueChange={(amount) => onStepChange({ ...step, amount })} />
              <SegmentedControl
                mode="radio"
                aria-label={labels.waitUnit}
                value={step.unit}
                onValueChange={(unit) => onStepChange({ ...step, unit })}
                options={[
                  { value: "hour", label: labels.waitUnits.hour },
                  { value: "day", label: labels.waitUnits.day },
                ]}
              />
            </div>
          </Field>
        )}
        {step?.type === "split" && <SplitForm step={step} fields={fields} record={record} issues={issues} labels={labels} onChange={onStepChange} />}
      </div>
    </>
  )
}

type SplitFormProps = { step: FlowSplitStep; fields: RuleField[]; record?: RuleRecord; issues: FlowIssue[]; labels: FlowCanvasLabels; onChange: (step: FlowStep, removed?: string) => void }

const MAX_BRANCHES = 4

function SplitForm({ step, fields, record, issues, labels, onChange }: SplitFormProps) {
  // Opens where something is missing.
  const [open, setOpen] = React.useState(() => issues.find((issue) => issue.branch)?.branch ?? step.branches[0]?.id)
  const tabs = React.useRef<HTMLDivElement>(null)
  const current = step.branches.find((branch) => branch.id === open) ?? step.branches[0]
  if (!current) return null
  const change = (patch: Partial<FlowBranch>) => onChange({ ...step, branches: step.branches.map((branch) => (branch.id === current.id ? { ...branch, ...patch } : branch)) })

  function addBranch() {
    const branch = newBranch(labels.newBranch(step.branches.length))
    // Before the last one: "everyone else" has to stay last.
    onChange({ ...step, branches: [...step.branches.slice(0, -1), branch, step.branches[step.branches.length - 1]] })
    setOpen(branch.id)
  }

  function removeBranch() {
    const rest = step.branches.filter((branch) => branch.id !== current.id)
    onChange({ ...step, branches: rest }, labels.branchRemoved)
    setOpen(rest[0].id)
    tabs.current?.querySelector("button")?.focus()
  }

  return (
    <>
      <p className="text-[13px] text-muted-foreground">{labels.splitHint}</p>
      <div ref={tabs} className="flex flex-wrap gap-1.5">
        {step.branches.map((branch) => (
          <Button key={branch.id} type="button" size="xs" className="max-w-full" variant={branch.id === current.id ? "solid" : "outline"} aria-pressed={branch.id === current.id} onClick={() => setOpen(branch.id)}>
            {issues.some((issue) => issue.branch === branch.id) && <TriangleAlertIcon data-icon="inline-start" />}
            <span className="truncate">{branch.name}</span>
          </Button>
        ))}
        {step.branches.length < MAX_BRANCHES && (
          <Button type="button" size="xs" variant="ghost" onClick={addBranch}>
            <PlusIcon data-icon="inline-start" />
            {labels.addBranch}
          </Button>
        )}
      </div>
      <Field>
        <FieldLabel htmlFor={`${current.id}-name`}>{labels.branchName}</FieldLabel>
        <Input id={`${current.id}-name`} value={current.name} maxLength={40} onChange={(event) => change({ name: event.target.value })} />
      </Field>
      {current.rule ? (
        <div className="flex flex-col gap-3">
          <span className="text-sm font-medium">{labels.branchRule}</span>
          <RuleBuilder key={current.id} fields={fields} value={current.rule} record={record} maxDepth={0} labels={{ noConditions: labels.branchWithoutRule }} onValueChange={(rule) => change({ rule })} />
        </div>
      ) : (
        <p className="rounded-lg bg-muted px-3 py-2.5 text-[13px]">{labels.othersHint}</p>
      )}
      <label className="flex items-center justify-between gap-3 border-t pt-4 text-sm font-medium">
        {labels.branchEnds}
        <Switch checked={Boolean(current.ends)} onCheckedChange={(ends) => change({ ends })} />
      </label>
      {current.rule && step.branches.length > 2 && (
        <Button type="button" variant="ghost" color="red" size="sm" className="self-start" onClick={removeBranch}>
          {labels.removeBranch}
        </Button>
      )}
    </>
  )
}

function Picker({ id, label, value, options, placeholder, onChange }: { id: string; label: string; value: string; options: FlowOption[]; placeholder: string; onChange: (value: string) => void }) {
  const known = options.some((option) => option.value === value)
  return (
    <Field>
      <FieldLabel htmlFor={id}>{label}</FieldLabel>
      <Select value={known ? value : ""} onValueChange={onChange}>
        <SelectTrigger id={id} className="w-full" aria-invalid={!known || undefined}>
          <SelectValue placeholder={placeholder} />
        </SelectTrigger>
        <SelectContent position="popper">
          {options.map((option) => (
            <SelectItem key={option.value} value={option.value}>
              {option.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </Field>
  )
}

/** The flow is unknown until it loads, so this is only the shape of its first steps. */
function LoadingFlow() {
  return (
    <div className="flex h-full flex-col items-center gap-15 overflow-hidden bg-muted/60 pt-12">
      {[0, 1, 2].map((index) => (
        <div key={index} className="flex h-18 w-62 shrink-0 items-center gap-3 rounded-xl bg-card px-3.5 shadow-card">
          <Skeleton className="size-10 shrink-0 rounded-lg" />
          <div className="flex flex-1 flex-col gap-1.5">
            <Skeleton className="h-3 w-14" />
            <Skeleton className="h-4 w-32" />
          </div>
        </div>
      ))}
    </div>
  )
}

export { FlowCanvas, type FlowAction, type FlowCanvasLabels, type FlowCanvasProps, type FlowHistory, type FlowRun, type FlowSample }
