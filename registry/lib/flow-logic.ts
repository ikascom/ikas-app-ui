import { isCompleteRule, isEmptyRule, testRule, type RuleField, type RuleGroup, type RuleRecord } from "@/lib/rule-logic"

/**
 * A flow of steps with branches: its data, the way one record takes through it, what is still missing, and where
 * each step is drawn. `FlowCanvas` edits it; no React here, so the server that runs the flow follows the same way.
 */

export type FlowOption = { value: string; label: string }

/** Something the flow does: `action` and `option` are ids your app gave them. */
export type FlowActionStep = { id: string; type: "action"; action: string; option: string }
export type FlowWaitStep = { id: string; type: "wait"; amount: number; unit: "hour" | "day" }
/** A record takes the first branch it fits. */
export type FlowSplitStep = { id: string; type: "split"; branches: FlowBranch[] }
export type FlowStep = FlowActionStep | FlowWaitStep | FlowSplitStep

export type FlowBranch = {
  id: string
  name: string
  /** Null on the last branch: everyone the others did not take. */
  rule: RuleGroup | null
  steps: FlowStep[]
  /** The flow stops here instead of joining the other branches again. */
  ends?: boolean
}

export type FlowValue = {
  /** Value of one of your triggers. */
  trigger: string
  steps: FlowStep[]
}

/** The lane of the steps outside every branch. Inside a branch the lane is the branch's id. */
export const ROOT_LANE = "root"

/* ------------------------------------------------------------- the tree */

/** Every step, also those in branches, from the first to the last. */
export const allSteps = (steps: FlowStep[]): FlowStep[] => steps.flatMap((step) => [step, ...(step.type === "split" ? step.branches.flatMap((branch) => allSteps(branch.steps)) : [])])

/** A step with the lane it sits in and its place there. */
export function findStep(steps: FlowStep[], id: string, lane = ROOT_LANE): { step: FlowStep; lane: string; index: number } | null {
  for (const [index, step] of steps.entries()) {
    if (step.id === id) return { step, lane, index }
    if (step.type !== "split") continue
    for (const branch of step.branches) {
      const found = findStep(branch.steps, id, branch.id)
      if (found) return found
    }
  }
  return null
}

/** Rewrites one lane, wherever it sits in the tree. */
export function mapLane(steps: FlowStep[], lane: string, change: (steps: FlowStep[]) => FlowStep[], here = ROOT_LANE): FlowStep[] {
  const next = here === lane ? change(steps) : steps
  return next.map((step) => (step.type === "split" ? { ...step, branches: step.branches.map((branch) => ({ ...branch, steps: mapLane(branch.steps, lane, change, branch.id) })) } : step))
}

/* --------------------------------------------------------- running a flow */

/** The branch a record takes. One without conditions is unfinished and takes nobody. */
export const branchFor = (step: FlowSplitStep, record: RuleRecord): FlowBranch | undefined =>
  step.branches.find((branch) => (branch.rule ? !isEmptyRule(branch.rule) && testRule(branch.rule, record) : true))

export type FlowPath = {
  /** The steps the record goes through, in order, splits included. */
  path: FlowStep[]
  /** How far it gets in each lane it enters: the index of the step it reached, or the lane's length once it is through. */
  reached: Map<string, number>
  /**
   * The way ended at `stopAt`. False when `stopAt` was not met: the step was taken out of the flow, or the record now
   * goes another way. `path` then says nothing about what already happened.
   */
  stopped: boolean
}

/**
 * The way one record takes. On the server: run the steps of `path` until a `wait`, and later go on behind that step
 * with the record you kept from the start, so an edited cart does not move a customer to another branch halfway.
 * With `stopAt` the way ends at that step; check `stopped` before you go on from there.
 */
export function followFlow(steps: FlowStep[], record: RuleRecord, stopAt?: string): FlowPath {
  const reached = new Map<string, number>()
  const path: FlowStep[] = []
  let stopped = false
  const walk = (list: FlowStep[], lane: string): boolean => {
    for (const [index, step] of list.entries()) {
      reached.set(lane, index)
      path.push(step)
      if (step.id === stopAt) {
        stopped = true
        return false
      }
      if (step.type !== "split") continue
      const branch = branchFor(step, record)
      if (!branch || !walk(branch.steps, branch.id) || branch.ends) return false
    }
    reached.set(lane, list.length)
    return true
  }
  walk(steps, ROOT_LANE)
  return { path, reached, stopped }
}

/** What your app offers. A step that points at anything else has to be chosen again. */
export type FlowCatalog = {
  triggers: FlowOption[]
  /** An action without options needs no choice. */
  actions: { id: string; options: FlowOption[] }[]
  fields: RuleField[]
}

export type FlowIssue = {
  /** Id of the step, or "trigger". */
  step: string
  branch?: string
  /** `rule`: a branch without conditions or with an unfinished one. `wait`: not a whole number from 1. `unreachable`: every branch before it ends. */
  kind: "trigger" | "empty" | "option" | "rule" | "wait" | "unreachable"
}

/** No record ever gets past these steps. */
const closes = (steps: FlowStep[]): boolean => steps.some((step) => step.type === "split" && step.branches.every((branch) => branch.ends || closes(branch.steps)))

/** What has to be filled in before the flow can go live. Check it on the server too, and publish only when it is empty. */
export function flowIssues({ trigger, steps }: FlowValue, { triggers, actions, fields }: FlowCatalog): FlowIssue[] {
  const issues: FlowIssue[] = []
  if (!triggers.some((option) => option.value === trigger)) issues.push({ step: "trigger", kind: "trigger" })
  if (steps.length === 0) issues.push({ step: "trigger", kind: "empty" })
  const visit = (list: FlowStep[]) => {
    const dead = list.findIndex((_, index) => index > 0 && closes([list[index - 1]]))
    list.forEach((step, index) => {
      if (index === dead) issues.push({ step: step.id, kind: "unreachable" })
      if (step.type === "action") {
        const action = actions.find((item) => item.id === step.action)
        if (!action || (action.options.length > 0 && !action.options.some((option) => option.value === step.option))) issues.push({ step: step.id, kind: "option" })
      }
      if (step.type === "wait" && !(Number.isInteger(step.amount) && step.amount >= 1)) issues.push({ step: step.id, kind: "wait" })
      if (step.type !== "split") return
      for (const branch of step.branches) {
        if (branch.rule && (isEmptyRule(branch.rule) || !isCompleteRule(branch.rule, fields))) issues.push({ step: step.id, branch: branch.id, kind: "rule" })
        visit(branch.steps)
      }
    })
  }
  visit(steps)
  return issues
}

/* ---------------------------------------------------------- the drawing */

export type FlowPoint = { x: number; y: number }

export type FlowNodeBox = {
  /** The step's id, "trigger", or the id of a place where branches meet or the flow ends. */
  id: string
  kind: "trigger" | "step" | "merge" | "end"
  x: number
  y: number
  w: number
  h: number
  step?: FlowStep
  lane: string
  index: number
  /** Place in reading order, shared with the edges. */
  order: number
}

export type FlowEdge = {
  id: string
  /** SVG path. */
  d: string
  /** Where a step can be added, and the place in the lane it gets. */
  add?: FlowPoint
  lane: string
  index: number
  /** Where the line starts. */
  y: number
  order: number
}

export type FlowDrawing = { nodes: FlowNodeBox[]; edges: FlowEdge[]; width: number; height: number }

const NODE = { w: 248, h: 72 }
const END = { w: 124, h: 36 }
const MERGE = 28
const SPLIT_H = 108
/** Between two steps; + sits in the middle. */
const GAP = 60
/** Between a split and its branches: room for the lines to part. */
const FAN = 84
const COLUMN = 36
const PAD = 48

const splitWidth = (step: FlowSplitStep) => Math.max(NODE.w, step.branches.length * 124)
const laneWidth = (steps: FlowStep[]): number =>
  Math.max(NODE.w, ...steps.map((step) => (step.type === "split" ? Math.max(splitWidth(step), step.branches.reduce((sum, branch) => sum + laneWidth(branch.steps), 0) + COLUMN * (step.branches.length - 1)) : NODE.w)))

/** A curve that leaves and arrives vertically; its middle is exactly halfway, which is where + sits. */
function curve(a: FlowPoint, b: FlowPoint) {
  const pull = Math.max(24, (b.y - a.y) * 0.55)
  return a.x === b.x ? `M${a.x} ${a.y}V${b.y}` : `M${a.x} ${a.y}C${a.x} ${a.y + pull} ${b.x} ${b.y - pull} ${b.x} ${b.y}`
}
const middle = (a: FlowPoint, b: FlowPoint) => ({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 })

/** Places the whole flow. People arrange the logic; the drawing arranges itself, so it can never get tangled. */
export function layoutFlow({ steps }: FlowValue): FlowDrawing {
  const nodes: FlowNodeBox[] = []
  const edges: FlowEdge[] = []
  let order = 0
  const addNode = (node: Omit<FlowNodeBox, "order">) => nodes.push({ ...node, order: order++ })
  const addEdge = (edge: Omit<FlowEdge, "order">) => edges.push({ ...edge, order: order++ })
  const width = laneWidth(steps) + PAD * 2

  /** Draws one lane downwards. Returns the point it goes on from, or null when nobody gets out of it. */
  function drawLane(list: FlowStep[], lane: string, cx: number, start: FlowPoint, top: number): FlowPoint | null {
    let from = start
    let open = true
    let y = top
    list.forEach((step, index) => {
      const to = { x: cx, y }
      // A step behind branches that all end stays in view, but no line leads to it.
      if (open) addEdge({ id: `${lane}:${index}`, d: curve(from, to), add: middle(from, to), lane, index, y: from.y })
      if (step.type === "split") {
        const next = drawSplit(step, lane, index, cx, y)
        from = { x: cx, y: next.y }
        open = next.open
      } else {
        addNode({ id: step.id, kind: "step", x: cx - NODE.w / 2, y, ...NODE, step, lane, index })
        from = { x: cx, y: y + NODE.h }
        open = true
      }
      y = from.y + GAP
    })
    return open ? from : null
  }

  function drawSplit(step: FlowSplitStep, lane: string, index: number, cx: number, y: number): { y: number; open: boolean } {
    const w = splitWidth(step)
    addNode({ id: step.id, kind: "step", x: cx - w / 2, y, w, h: SPLIT_H, step, lane, index })
    const widths = step.branches.map((branch) => laneWidth(branch.steps))
    const total = widths.reduce((sum, value) => sum + value, 0) + COLUMN * (widths.length - 1)
    const top = y + SPLIT_H + FAN
    let left = cx - total / 2
    let bottom = top
    const exits: { branch: FlowBranch; at: FlowPoint }[] = []

    step.branches.forEach((branch, i) => {
      const bx = left + widths[i] / 2
      left += widths[i] + COLUMN
      const port = { x: cx - w / 2 + (w / step.branches.length) * (i + 0.5), y: y + SPLIT_H }
      const count = branch.steps.length
      let exit: FlowPoint | null = { x: bx, y: top }
      if (count === 0) addEdge({ id: `${branch.id}:in`, d: curve(port, exit), add: middle(port, exit), lane: branch.id, index: 0, y: port.y })
      else exit = drawLane(branch.steps, branch.id, bx, port, top)
      if (!exit) {
        bottom = Math.max(bottom, ...nodes.filter((node) => Math.abs(node.x + node.w / 2 - bx) < widths[i] / 2).map((node) => node.y + node.h))
        return
      }
      if (!branch.ends) {
        exits.push({ branch, at: exit })
        bottom = Math.max(bottom, exit.y)
        return
      }
      const at = count > 0 ? { x: bx, y: exit.y + GAP } : exit
      if (count > 0) addEdge({ id: `${branch.id}:end`, d: curve(exit, at), add: middle(exit, at), lane: branch.id, index: count, y: exit.y })
      addNode({ id: `${branch.id}:end`, kind: "end", x: bx - END.w / 2, y: at.y, ...END, lane: branch.id, index: count })
      bottom = Math.max(bottom, at.y + END.h)
    })

    if (exits.length === 0) return { y: bottom, open: false }
    // Straight down first, so + has the line to itself; then all of them bend to the middle together.
    const turn = bottom + GAP / 2
    const merge = { x: cx, y: turn + GAP }
    for (const { branch, at } of exits) {
      const count = branch.steps.length
      addEdge({ id: `${branch.id}:out`, d: `M${at.x} ${at.y}V${turn}${curve({ x: at.x, y: turn }, merge).replace(/^M[^CV]+/, "")}`, add: count > 0 ? { x: at.x, y: at.y + GAP / 2 } : undefined, lane: branch.id, index: count, y: at.y })
    }
    addNode({ id: `${step.id}:merge`, kind: "merge", x: cx - MERGE / 2, y: merge.y, w: MERGE, h: MERGE, lane, index })
    return { y: merge.y + MERGE, open: true }
  }

  const center = width / 2
  addNode({ id: "trigger", kind: "trigger", x: center - NODE.w / 2, y: PAD, ...NODE, lane: ROOT_LANE, index: -1 })
  const last = drawLane(steps, ROOT_LANE, center, { x: center, y: PAD + NODE.h }, PAD + NODE.h + GAP)
  if (last) {
    const at = { x: center, y: last.y + GAP }
    addEdge({ id: `${ROOT_LANE}:end`, d: curve(last, at), add: middle(last, at), lane: ROOT_LANE, index: steps.length, y: last.y })
    addNode({ id: `${ROOT_LANE}:end`, kind: "end", x: center - END.w / 2, y: at.y, ...END, lane: ROOT_LANE, index: steps.length })
  }
  return { nodes, edges, width, height: Math.max(...nodes.map((node) => node.y + node.h)) + PAD }
}
