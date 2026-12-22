/** CSV to rows. No React here: `DataViewer` uses it to show a file, your server can use it to import the same file. */

export type CsvResult = {
  /** Every row, the header first. Blank lines in between stay, so row numbers match the file unless a quoted cell spans lines. */
  rows: string[][]
  separator: ";" | "," | "\t"
  /** Line where a quote opens and never closes, else null. Everything after it ends up in one cell. */
  unclosedQuote: number | null
}

const csvSeparators = [";", ",", "\t"] as const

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
    // The sign used most in the first line that has text, quoted cells left out.
    const head = /[^\r\n]*\S[^\r\n]*/.exec(text.slice(at, at + 20_000))?.[0].replace(/"(?:[^"]|"")*"/g, "") ?? ""
    const count = (sign: string) => head.split(sign).length - 1
    separator = csvSeparators.reduce((best, sign) => (count(sign) > count(best) ? sign : best))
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
