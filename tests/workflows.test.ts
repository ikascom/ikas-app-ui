import { expect, it } from "vitest"
import { checkAnswers, CHECKED, type FormQuestion } from "@/lib/form-answers"
import { followFlow, flowIssues, type FlowStep } from "@/lib/flow-logic"
import { isCompleteRule, testRule, type RuleGroup } from "@/lib/rule-logic"

const questions: FormQuestion[] = [
  { id: "gift", kind: "check", label: "Hediye" },
  { id: "card", kind: "check", label: "Kart", when: { question: "gift", is: CHECKED } },
  { id: "message", kind: "short", required: true, label: "Not", when: { question: "card", is: CHECKED } },
]

it("discards stale hidden answers even when they would reveal another required question", () => {
  expect(checkAnswers(questions, { card: CHECKED, message: "old", extra: "unknown" })).toEqual({ answers: {}, problems: {} })
  const both = { gift: CHECKED, card: CHECKED }
  expect(checkAnswers(questions, { ...both, message: " " }).problems).toEqual({ message: "required" })
  expect(checkAnswers(questions, { ...both, message: " a\r\nb " }).answers).toEqual({ ...both, message: "a\nb" })
})
it.each(["2027-02-29", "2028-02-30", "2027-13-01", "2027-01-00"])("rejects impossible dates like %s", (date) => {
  const dates: FormQuestion[] = [{ id: "date", label: "Gün", kind: "date" }]
  expect(checkAnswers(dates, { date }).problems).toEqual({ date: "date" })
  expect(checkAnswers(dates, { date: "2028-02-29" }).problems).toEqual({})
})

const rule: RuleGroup = {
  id: "order", kind: "group", join: "all",
  items: [{ id: "min", kind: "condition", field: "amount", operator: "min", value: "499.9" }],
}
const wait: FlowStep = { type: "wait", id: "delay", amount: 1, unit: "day" }
const steps: FlowStep[] = [
  { type: "split", id: "split", branches: [
    { id: "match", name: "A", rule, steps: [wait] },
    { id: "other", name: "B", rule: null, steps: [], ends: true },
  ] },
  { type: "action", id: "send", action: "notify", option: "" },
]

it("resumes only when the saved wait still belongs to this record's path", () => {
  expect(followFlow(steps, { amount: 499.9 }, "delay").stopped).toBe(true)
  expect(followFlow(steps, { amount: 499.9 }).path.map((step) => step.id)).toEqual(["split", "delay", "send"])
  const other = followFlow(steps, { amount: 499.89 }, "delay")
  expect(other.stopped).toBe(false)
  expect(other.path.map((step) => step.id)).toEqual(["split"])
  expect(followFlow(steps, { amount: 500 }, "removed").stopped).toBe(false)
})

it("validates nested branches against the current fields and action options", () => {
  const issues = flowIssues({ trigger: "order", steps }, {
    triggers: [{ value: "order", label: "Order" }], fields: [], actions: [{ id: "notify", options: [{ value: "email", label: "Email" }] }],
  })
  expect(issues).toEqual([{ step: "split", branch: "match", kind: "rule" }, { step: "send", kind: "option" }])
})

it("ignores empty subgroups when matching but blocks saving unfinished rules", () => {
  const nested: RuleGroup = { ...rule, join: "any", items: [...rule.items, { ...rule, id: "empty", items: [] }] }
  expect(testRule(nested, { amount: null })).toBe(false)
  expect(isCompleteRule(nested, [{ id: "amount", label: "Price", type: "number" }])).toBe(false)
  expect(testRule({ ...rule, items: [] }, {})).toBe(true)
})
