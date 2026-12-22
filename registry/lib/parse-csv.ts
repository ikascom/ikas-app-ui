/** CSV to rows. No React here: `DataViewer` uses it to show a file, your server can use it to import the same file. */

export type CsvResult = {
  /** Every row, the header first. Blank lines in between stay, so row numbers match the file unless a quoted cell spans lines. */
  rows: string[][]
  separator: ";" | "," | "\t"
  /** Line where a quote opens and never closes, else null. Everything after it ends up in one cell. */
  unclosedQuote: number | null
}

const csvSeparators = [";", ",", "\t"] as const

/** Count separators in the first nonblank record, including headers that span physical lines. */
function detectSeparator(text: string, at: number): CsvResult["separator"] {
  const counts = { ";": 0, ",": 0, "\t": 0 }
  let quoted = false
  let start = true
  let blank = true
  for (; at < text.length; at++) {
    const sign = text[at]
    if (quoted) {
      if (sign === '"' && text[at + 1] === '"') at++
      else if (sign === '"') quoted = false
    } else if (sign === "\r" || sign === "\n") {
      if (!blank) break
      counts["\t"] = 0
    } else if (sign === ";" || sign === "," || sign === "\t") {
      counts[sign]++
      if (sign !== "\t") blank = false
      start = true
    } else if (sign.trim()) {
      quoted = start && sign === '"'
      start = false
      blank = false
    }
  }
  return csvSeparators.reduce((best, sign) => counts[sign] > counts[best] ? sign : best)
}

/** Reads CSV text: semicolon, comma or tab, quoted cells, a BOM, any line ending and Excel's `sep=` line. */
export function parseCsv(text: string): CsvResult {
  let at = text.charCodeAt(0) === 0xfeff ? 1 : 0
  let separator: CsvResult["separator"] = ";"
  const hint = /^sep=([;,\t])(?:\r\n|\r|\n|$)/i.exec(text.slice(at, at + 8))
  let line = 1
  if (hint) {
    separator = hint[1] as CsvResult["separator"]
    at += hint[0].length
    line = 2
  } else {
    separator = detectSeparator(text, at)
  }

  const rows: string[][] = []
  let row: string[] = []
  let cell = ""
  let quoted = false
  let openedAt: number | null = null
  // Unquoted stretches are copied in one piece; `from` is where the current one starts.
  let from = at
  const endCell = (end: number) => {
    row.push(cell + text.slice(from, end))
    cell = ""
  }
  for (; at < text.length; at++) {
    const sign = text[at]
    if (quoted) {
      if (sign === "\n" || (sign === "\r" && text[at + 1] !== "\n")) line++
      if (sign !== '"') continue
      cell += text.slice(from, at)
      if (text[at + 1] === '"') cell += text[++at]
      else {
        quoted = false
        openedAt = null
      }
      from = at + 1
    } else if (sign === '"' && cell === "" && text.slice(from, at).trim() === "") {
      // Only at the start of a cell: in 5" çap the sign is just an inch mark.
      quoted = true
      openedAt = line
      from = at + 1
    } else if (sign === separator) {
      endCell(at)
      from = at + 1
    } else if (sign === "\n" || sign === "\r") {
      endCell(at)
      if (sign === "\r" && text[at + 1] === "\n") at++
      from = at + 1
      rows.push(row)
      row = []
      line++
    }
  }
  if (row.length > 0 || cell !== "" || from < text.length || quoted) {
    endCell(text.length)
    rows.push(row)
  }
  while (rows.length > 0 && rows[rows.length - 1].every((item) => item.trim() === "")) rows.pop()
  return { rows, separator, unclosedQuote: openedAt }
}
