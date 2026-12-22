"use client"

import * as React from "react"
import { ArrowRightIcon, CircleAlertIcon, WandSparklesIcon } from "lucide-react"

import { cn } from "@/lib/utils"
import { foldText, formatCount } from "@/lib/store-format"
import { Badge } from "@/components/ui/badge"
import { Select, SelectContent, SelectItem, SelectSeparator, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Skeleton } from "@/components/ui/skeleton"
import { EmptyState } from "@/components/ikas/empty-state"

type ImportColumn = {
  /** Header in the file. Two columns may share one, and it may be empty. */
  name: string
  /** First few values, to recognize the column by. */
  samples: string[]
}

type ImportField = {
  id: string
  /** Name of the field in the store, e.g. "Satış fiyatı". */
  label: string
  /** The import can't start without it. */
  required?: boolean
  /** Other header names that mean this field, for the first guess. */
  aliases?: string[]
}

/**
 * Field id → place of its column in the file, counted from 0. A field without a column is absent.
 * Read a row with it directly: `row[mapping.price]`.
 */
type ImportMapping = Record<string, number>

const headerKey = (text: string) => foldText(text).replace(/[^\p{L}\p{N}]/gu, "")

/**
 * First guess from the headers. A column and a field are used once; anything unsure stays out. A field's own
 * name comes before its aliases, so "Satış fiyatı" is not taken by an earlier column called "Fiyat".
 */
function guessMapping(columns: ImportColumn[], fields: ImportField[]): ImportMapping {
  const mapping: ImportMapping = {}
  const used = new Set<number>()
  for (const namesOf of [(field: ImportField) => [field.label], (field: ImportField) => field.aliases ?? []])
    columns.forEach((column, index) => {
      const header = headerKey(column.name)
      if (!header || used.has(index)) return
      const field = fields.find((item) => !(item.id in mapping) && namesOf(item).some((name) => headerKey(name) === header))
      if (!field) return
      mapping[field.id] = index
      used.add(index)
    })
  return mapping
}

/** Required fields no column feeds yet. The import button waits for this to be empty. */
const missingFields = (fields: ImportField[], mapping: ImportMapping) => fields.filter((field) => field.required && mapping[field.id] === undefined)

type ImportMapperLabels = {
  columnHeader: string
  fieldHeader: string
  /** Marks a match made by `guessMapping`. */
  automatic: string
  /** The option that leaves a column out. */
  skip: string
  /** Added to a required field in the menu. */
  required: string
  /** Added to a field in the menu that another column feeds now. Picking it moves the field. */
  usedBy: (column: string) => string
  /** Name of a column without a header. `number` counts from 1. */
  unnamed: (number: number) => string
  /** Stands in for the samples of a column without values. */
  noSamples: string
  /** Name of a column's menu. */
  select: (column: string) => string
  /** Required fields without a column. */
  missing: (fields: string[]) => string
  /** Shown once every required field has a column. */
  summary: (mapped: number, skipped: number) => string
  emptyTitle: string
  emptyDescription: string
}

const defaultLabels: ImportMapperLabels = {
  columnHeader: "Dosyadaki sütun",
  fieldHeader: "ikas alanı",
  automatic: "Otomatik",
  skip: "Aktarılmasın",
  required: "(zorunlu)",
  usedBy: (column) => `· şimdi ${column}`,
  unnamed: (number) => `${number}. sütun, başlıksız`,
  noSamples: "İlk satırlarda değer yok",
  select: (column) => `${column} sütununun ikas alanı`,
  missing: (fields) => `${fields.join(", ")} için bir sütun seçin.`,
  summary: (mapped, skipped) => `${formatCount(mapped)} sütun aktarılacak${skipped > 0 ? `, ${formatCount(skipped)} sütun dışarıda kalacak` : ""}.`,
  emptyTitle: "Dosyada sütun bulunamadı",
  emptyDescription: "İlk satırında sütun adları olan bir dosya seçin.",
}

type ImportMapperProps = Omit<React.ComponentProps<"div">, "children" | "defaultValue"> & {
  /** Columns of the file, in the file's order. */
  columns: ImportColumn[]
  /** Store fields the import can fill. */
  fields: ImportField[]
  /** Which column feeds which field. Start with `guessMapping(columns, fields)`. */
  value: ImportMapping
  onValueChange: (value: ImportMapping) => void
  /** Placeholder rows while the file is being read. */
  loading?: boolean
  /** Locks the choices while the import runs. */
  disabled?: boolean
  /** Replaces the built-in Turkish texts. */
  labels?: Partial<ImportMapperLabels>
}

const SKIP = "__skip__"
/** Side by side in a card, stacked on a phone. */
const rowGrid = "grid grid-cols-[minmax(0,1fr)_1.25rem_13rem] gap-3 @max-md:grid-cols-1 @max-md:gap-2"

/** Matches the columns of an uploaded file to store fields, with real values from the file next to each one. */
function ImportMapper({ columns, fields, value, onValueChange, loading = false, disabled = false, labels: labelsProp, className, ...props }: ImportMapperProps) {
  const labels = { ...defaultLabels, ...labelsProp }
  const statusId = React.useId()
  const guess = React.useMemo(() => guessMapping(columns, fields), [columns, fields])
  const missing = missingFields(fields, value)
  const nameOf = (index: number) => columns[index]?.name.trim() || labels.unnamed(index + 1)
  const mapped = fields.filter((field) => value[field.id] !== undefined).length

  function set(column: number, fieldId: string | null) {
    // One field per column and one column per field: both old ties go.
    const next: ImportMapping = {}
    for (const [id, index] of Object.entries(value)) if (index !== column && id !== fieldId) next[id] = index
    if (fieldId) next[fieldId] = column
    onValueChange(next)
  }

  if (!loading && columns.length === 0)
    return (
      <div data-slot="import-mapper" className={cn("w-full rounded-lg border", className)} {...props}>
        <EmptyState title={labels.emptyTitle} description={labels.emptyDescription} />
      </div>
    )

  return (
    <div data-slot="import-mapper" aria-busy={loading || undefined} className={cn("@container flex w-full min-w-0 flex-col gap-3", className)} {...props}>
      <div className="overflow-hidden rounded-lg border">
        <div aria-hidden className={cn(rowGrid, "border-b bg-muted px-3 py-2 text-[13px] text-muted-foreground @max-md:hidden")}>
          <span>{labels.columnHeader}</span>
          <span />
          <span>{labels.fieldHeader}</span>
        </div>
        <ul aria-label={labels.columnHeader} className="divide-y">
          {loading
            ? [0, 1, 2, 3].map((row) => (
                <li key={row} className={cn(rowGrid, "items-center px-3 py-2.5")}>
                  <div className="flex flex-col gap-1.5 py-0.5">
                    <Skeleton className="h-4 w-28" />
                    <Skeleton className="h-3.5 w-40" />
                  </div>
                  <span className="@max-md:hidden" />
                  <Skeleton className="h-9 w-full rounded-lg" />
                </li>
              ))
            : columns.map((column, index) => {
                const field = fields.find((item) => value[item.id] === index)
                const samples = column.samples.filter((sample) => sample.trim())
                return (
                  <li key={index} className={cn(rowGrid, "items-center px-3 py-2.5")}>
                    <div className="flex min-w-0 flex-col gap-0.5">
                      <span className="flex min-h-5 items-center gap-2">
                        <span className={cn("truncate text-[13px] font-medium", column.name.trim() && "font-mono", !field && "text-muted-foreground")}>{nameOf(index)}</span>
                        {field && guess[field.id] === index && (
                          <Badge size="sm">
                            <WandSparklesIcon aria-hidden />
                            {labels.automatic}
                          </Badge>
                        )}
                      </span>
                      <span className="truncate text-[13px] text-muted-foreground">{samples.length > 0 ? samples.join(", ") : labels.noSamples}</span>
                    </div>
                    <ArrowRightIcon aria-hidden className={cn("size-4 @max-md:hidden", field ? "text-icon" : "text-border-strong")} />
                    <Select value={field?.id ?? SKIP} onValueChange={(next) => set(index, next === SKIP ? null : next)} disabled={disabled}>
                      <SelectTrigger className={cn("w-full", !field && "text-muted-foreground")} aria-label={labels.select(nameOf(index))} aria-describedby={missing.length > 0 ? statusId : undefined}>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent position="popper">
                        <SelectItem value={SKIP}>{labels.skip}</SelectItem>
                        <SelectSeparator />
                        {fields.map((option) => {
                          const taken = value[option.id]
                          return (
                            <SelectItem key={option.id} value={option.id}>
                              {option.label}
                              {option.required && ` ${labels.required}`}
                              {taken !== undefined && taken !== index && ` ${labels.usedBy(nameOf(taken))}`}
                            </SelectItem>
                          )
                        })}
                      </SelectContent>
                    </Select>
                  </li>
                )
              })}
        </ul>
      </div>
      <p id={statusId} role="status" className="flex min-h-5 items-start gap-1.5 text-[13px] text-muted-foreground">
        {!loading &&
          (missing.length > 0 ? (
            <>
              <CircleAlertIcon aria-hidden className="mt-0.5 size-4 shrink-0 text-warning-subtle-foreground" />
              {labels.missing(missing.map((field) => field.label))}
            </>
          ) : (
            labels.summary(mapped, columns.length - mapped)
          ))}
      </p>
    </div>
  )
}

export { ImportMapper, guessMapping, missingFields, type ImportColumn, type ImportField, type ImportMapperLabels, type ImportMapperProps, type ImportMapping }
