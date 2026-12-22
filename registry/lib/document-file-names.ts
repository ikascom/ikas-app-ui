import { fillText, type TextVariable, type VariableValues } from "@/lib/template-text"

/** File systems count bytes, up to 255. This leaves room for a number and the extension. */
const MAX_BYTES = 200

function fit(name: string) {
  let bytes = 0
  let end = 0
  for (const sign of Array.from(name)) {
    bytes += new TextEncoder().encode(sign).length
    if (bytes > MAX_BYTES) break
    end += sign.length
  }
  return name.slice(0, end).replace(/-+$/, "")
}

/**
 * File names from a template like `{no}-{belge}`, one per record. `DocumentExport` shows the first; no React here,
 * so the server that makes the files gives them the same names.
 *
 * Signs that files cannot carry become a dash, letters keep their case, and a name that comes up twice gets a
 * number: in a zip the second file would replace the first.
 */
export function documentFileNames(template: string, variables: TextVariable[], records: VariableValues[], extension: string): string[] {
  const used = new Set<string>()
  return records.map((values) => {
    const clean = fillText(template, variables, values)
      .normalize("NFC")
      .replace(/[^\p{L}\p{M}\p{N}_-]+/gu, "-")
      .replace(/-{2,}/g, "-")
      .replace(/^-+|-+$/g, "")
    // Windows keeps these names for devices and cannot create such a file.
    const base = fit(/^(con|prn|aux|nul|com\d|lpt\d)$/i.test(clean) ? `${clean}_` : clean || "belge")
    let name = base
    // Windows and macOS treat "A" and "a" as the same file.
    for (let count = 2; used.has(name.toLowerCase()); count++) name = `${base}-${count}`
    used.add(name.toLowerCase())
    return `${name}.${extension}`
  })
}
