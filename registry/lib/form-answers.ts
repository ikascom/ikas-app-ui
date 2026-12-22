/**
 * The rules of a form the merchant built: which questions are asked, and whether the answers are complete.
 * `FormBuilder` edits the questions; no React here, so the storefront and the server follow the same rules.
 */

export type FormQuestionKind = "short" | "long" | "choice" | "check" | "date" | "file"

export type FormOption = {
  /** Answers and conditions hold this, so renaming the option breaks neither. */
  id: string
  label: string
}

export type FormQuestion = {
  id: string
  kind: FormQuestionKind
  label: string
  /** Smaller text under the question. */
  help?: string
  required?: boolean
  /** Only for `choice`. */
  options?: FormOption[]
  /** Asked only when the question with this id has this answer: an option's id, or `CHECKED`. Without it everyone is asked. */
  when?: { question: string; is: string } | null
}

/** Answers by question id: the text, an option's id, `CHECKED`, a day as 2026-12-22, or what your upload returned for a file. */
export type FormAnswers = Record<string, string>

/** The answer of a ticked box. An empty one has no answer. */
export const CHECKED = "yes"

/** Longest answer that is accepted. A browser can send more than the field lets one type. */
export const ANSWER_LIMIT: Record<FormQuestionKind, number> = { short: 200, long: 2000, choice: 200, check: 200, date: 10, file: 2000 }

/**
 * The condition of a question when it can still hold: it looks at an earlier question, and at an answer that one can
 * have. Null when there is none, or when the question or the option it waited for is gone. Then everyone is asked:
 * a question too many is better than an order without the answer it needs.
 */
export function conditionOf(question: FormQuestion, questions: FormQuestion[]) {
  const { when } = question
  if (!when) return null
  const at = questions.findIndex((item) => item.id === question.id)
  const source = questions.slice(0, Math.max(at, 0)).find((item) => item.id === when.question)
  if (!source) return null
  if (source.kind === "check") return when.is === CHECKED ? { source, is: when.is } : null
  const known = source.kind === "choice" && (source.options ?? []).some((option) => option.id === when.is)
  return known ? { source, is: when.is } : null
}

/** The questions this customer is asked, in order. One whose condition sits on a question that is not asked is left out too. */
export function askedQuestions(questions: FormQuestion[], answers: Record<string, unknown>) {
  const asked = new Set<string>()
  return questions.filter((question) => {
    const condition = conditionOf(question, questions)
    // An answer given before its question disappeared does not count.
    const yes = !condition || (asked.has(condition.source.id) && answers[condition.source.id] === condition.is)
    if (yes) asked.add(question.id)
    return yes
  })
}

export const isAsked = (question: FormQuestion, questions: FormQuestion[], answers: Record<string, unknown>) =>
  askedQuestions(questions, answers).some((item) => item.id === question.id)

export type AnswerProblem = "required" | "option" | "date" | "long"

const isDay = (text: string) => {
  const [, year, month, day] = /^(\d{4})-(\d{2})-(\d{2})$/.exec(text) ?? []
  if (!year) return false
  const date = new Date(Date.UTC(Number(year), Number(month) - 1, Number(day)))
  return date.getUTCMonth() === Number(month) - 1 && date.getUTCDate() === Number(day)
}

function problemOf(question: FormQuestion, answer: string): AnswerProblem | null {
  if (!answer) return question.required ? "required" : null
  if (answer.length > ANSWER_LIMIT[question.kind]) return "long"
  if (question.kind === "choice" && !(question.options ?? []).some((option) => option.id === answer)) return "option"
  if (question.kind === "check" && answer !== CHECKED) return "option"
  return question.kind === "date" && !isDay(answer) ? "date" : null
}

/**
 * Checks what the customer sent. `answers` keeps only the questions that were asked and answered, so store that and
 * not what came in. `problems` is by question id and empty when the form is complete. Takes any value, so it can run
 * on a request body as it arrived.
 */
export function checkAnswers(questions: FormQuestion[], sent: unknown) {
  const body: Record<string, unknown> = typeof sent === "object" && sent !== null ? { ...sent } : {}
  const clean = Object.fromEntries(
    questions.map((question): [string, string] => {
      const value = body[question.id]
      // A posted form writes line breaks as two signs; the field counted them as one.
      return [question.id, typeof value === "string" ? value.replace(/\r\n?/g, "\n").trim() : ""]
    })
  )
  const answers: FormAnswers = {}
  const problems: Record<string, AnswerProblem> = {}
  for (const question of askedQuestions(questions, clean)) {
    const answer = clean[question.id]
    const problem = problemOf(question, answer)
    if (problem) problems[question.id] = problem
    else if (answer) answers[question.id] = answer
  }
  return { answers, problems }
}

/** An answer as people read it: an option's name instead of its id. Write this to the order, so a later rename does not change old orders. */
export function answerText(question: FormQuestion, answer: string, checkedLabel = "Evet") {
  if (question.kind === "check") return answer === CHECKED ? checkedLabel : ""
  if (question.kind === "choice") return (question.options ?? []).find((option) => option.id === answer)?.label ?? ""
  const [, year, month, day] = (question.kind === "date" && /^(\d{4})-(\d{2})-(\d{2})$/.exec(answer)) || []
  return year ? `${day}.${month}.${year}` : answer
}

export type QuestionProblem = "label" | "options" | "same-option"

/** What keeps a question from being asked, null when nothing does: no text, fewer than two named options, or two with the same name. */
export function questionProblem(question: FormQuestion): QuestionProblem | null {
  if (!question.label.trim()) return "label"
  if (question.kind !== "choice") return null
  const names = (question.options ?? []).map((option) => option.label.trim())
  if (names.length < 2 || names.some((name) => !name)) return "options"
  return new Set(names).size < names.length ? "same-option" : null
}
