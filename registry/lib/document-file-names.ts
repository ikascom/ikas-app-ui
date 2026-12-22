import { fillText, type TextVariable, type VariableValues } from "@/lib/template-text"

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
      .slice(0, 100)
      .replace(/^-+|-+$/g, "")
    const base = clean || "belge"
    let name = base
    // Windows and macOS treat "A" and "a" as the same file.
    for (let count = 2; used.has(name.toLowerCase()); count++) name = `${base}-${count}`
    used.add(name.toLowerCase())
    return `${name}.${extension}`
  })
}
