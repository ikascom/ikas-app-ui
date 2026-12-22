"use client"

import * as React from "react"
import { FileIcon, FileSpreadsheetIcon, FileTextIcon, ImageIcon, RotateCwIcon, UploadIcon, XIcon, type LucideIcon } from "lucide-react"

import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import { ProgressBar } from "@/components/ikas/progress-bar"

/** What the row shows about a file. A browser `File` fits as it is; so does a saved file from your server. */
type UploadedFile = {
  name: string
  /** Bytes. */
  size?: number
}

type FileUploadTools = {
  /** Aborted when the merchant cancels or the component goes away. Pass it to `fetch`. */
  signal: AbortSignal
  /** Report progress in percent, 0 to 100. Until the first call the bar runs without a number. */
  onProgress: (percent: number) => void
}

type FileUploadLabels = {
  /** Second line of the empty area. */
  hint: (extensions: string[], maxSize?: number) => string
  /** Title of the area while a file is held over it. */
  drop: string
  uploading: string
  /** Everything is sent, the server has not answered yet. */
  finishing: string
  uploaded: (name: string) => string
  cancel: string
  replace: string
  retry: string
  /** Accessible name of the remove button. */
  remove: (name: string) => string
  wrongType: (name: string, extensions: string[]) => string
  tooBig: (name: string, size: string, maxSize: number) => string
  emptyFile: (name: string) => string
  tooMany: string
  /** Shown when `onUpload` rejects without a message. */
  failed: string
}

const defaultLabels: FileUploadLabels = {
  hint: (extensions, maxSize) => `Sürükleyin ya da tıklayıp seçin. ${extensions.join(", ")}${maxSize ? `, en çok ${maxSize} MB` : ""}`,
  drop: "Bırakın, yükleyelim",
  uploading: "Yükleniyor",
  finishing: "Tamamlanıyor",
  uploaded: (name) => `${name} yüklendi.`,
  cancel: "İptal",
  replace: "Değiştir",
  retry: "Tekrar dene",
  remove: (name) => `${name} dosyasını kaldır`,
  wrongType: (name, extensions) => `${name} açılamıyor. ${extensions.join(", ")} uzantılı bir dosya seçin.`,
  tooBig: (name, size, maxSize) => `${name} ${size}. En çok ${maxSize} MB yükleyebilirsiniz.`,
  emptyFile: (name) => `${name} boş. İçinde veri olan bir dosya seçin.`,
  tooMany: "Tek seferde bir dosya yükleyebilirsiniz.",
  failed: "Dosya yüklenemedi. Bağlantınızı kontrol edip tekrar deneyin.",
}

type FileUploadProps = Omit<React.ComponentProps<"div">, "children" | "onDrop"> & {
  /** What to upload, e.g. "Fiyat listenizi yükleyin". Title of the area and name of the input. */
  label: string
  /** Allowed extensions with the dot, e.g. `[".csv", ".xlsx"]`. */
  extensions: string[]
  /** Largest allowed size in MB (1 MB is 1,000,000 bytes). */
  maxSize?: number
  /** The chosen or saved file; null shows the empty area. */
  value: UploadedFile | null
  /** The accepted file, after `onUpload` has finished if there is one. Null when it is removed. */
  onValueChange: (file: File | null) => void
  /**
   * Sends the file. Resolve when it is stored; reject to show the message of the `Error` with a retry.
   * Leave it out when the file is only read in the browser.
   */
  onUpload?: (file: File, tools: FileUploadTools) => Promise<void>
  /** Your own check failed, e.g. a missing column. Shown under the file until you clear it. */
  error?: string
  /** Replaces the built-in Turkish texts. */
  labels?: Partial<FileUploadLabels>
}

type Job = { file: File; percent?: number; error?: string }

const formatSize = (bytes: number) => (bytes < 1_000_000 ? `${Math.max(1, Math.round(bytes / 1000))} KB` : `${(bytes / 1_000_000).toLocaleString("tr-TR", { maximumFractionDigits: 1 })} MB`)

const icons: [LucideIcon, RegExp][] = [
  [FileSpreadsheetIcon, /\.(csv|tsv|xlsx?|ods)$/i],
  [ImageIcon, /\.(png|jpe?g|webp|gif|svg|avif)$/i],
  [FileTextIcon, /\.(pdf|txt|docx?|md)$/i],
]
const iconFor = (name: string) => icons.find(([, pattern]) => pattern.test(name))?.[0] ?? FileIcon

/** One file: dropped, clicked or picked with the keyboard. A rejected file is told why, a failed upload can be retried. */
function FileUpload({ label, extensions, maxSize, value, onValueChange, onUpload, error, labels: labelsProp, className, ref, ...props }: FileUploadProps) {
  const labels = { ...defaultLabels, ...labelsProp }
  const id = React.useId()
  const [over, setOver] = React.useState(false)
  const [rejected, setRejected] = React.useState<string | null>(null)
  const [job, setJob] = React.useState<Job | null>(null)
  const [announcement, setAnnouncement] = React.useState("")

  const root = React.useRef<HTMLDivElement>(null)
  React.useImperativeHandle(ref, () => root.current as HTMLDivElement)
  const picker = React.useRef<HTMLInputElement>(null)
  /** What to focus in the current view, when the control that was used is gone. */
  const target = React.useRef<HTMLElement | null>(null)
  const moveFocus = React.useRef(false)
  const running = React.useRef<AbortController | null>(null)

  const uploading = !!job && job.error === undefined
  const problem = rejected ?? (job ? null : error)

  React.useEffect(() => () => running.current?.abort(), [])

  // The button that was pressed often disappears with its view. Without this the focus falls to the top of the page.
  React.useEffect(() => {
    if (!moveFocus.current) return
    moveFocus.current = false
    if (!root.current?.contains(document.activeElement)) target.current?.focus()
  })
  const setTarget = (node: HTMLElement | null) => {
    if (node) target.current = node
  }
  const keepFocus = () => {
    if (root.current?.contains(document.activeElement)) moveFocus.current = true
  }

  function check(file: File) {
    if (!extensions.some((extension) => file.name.toLowerCase().endsWith(extension.toLowerCase()))) return labels.wrongType(file.name, extensions)
    if (maxSize && file.size > maxSize * 1_000_000) return labels.tooBig(file.name, `${(Math.ceil(file.size / 10_000) / 100).toLocaleString("tr-TR")} MB`, maxSize)
    if (file.size === 0) return labels.emptyFile(file.name)
    return null
  }

  async function send(file: File) {
    if (!onUpload) {
      keepFocus()
      setJob(null)
      onValueChange(file)
      return
    }
    running.current?.abort()
    const controller = new AbortController()
    running.current = controller
    const current = () => running.current === controller && !controller.signal.aborted
    keepFocus()
    setAnnouncement(`${labels.uploading}: ${file.name}`)
    setJob({ file })
    try {
      await onUpload(file, {
        signal: controller.signal,
        onProgress: (percent) => {
          // An unknown total ends up as NaN: that is a bar without a number.
          if (current()) setJob({ file, percent: Number.isFinite(percent) ? Math.min(100, Math.max(0, percent)) : undefined })
        },
      })
      if (!current()) return
      keepFocus()
      setJob(null)
      setAnnouncement(labels.uploaded(file.name))
      onValueChange(file)
    } catch (reason) {
      if (!current()) return
      keepFocus()
      setAnnouncement("")
      setJob({ file, error: (reason instanceof Error && reason.message) || labels.failed })
    }
  }

  function take(files: FileList | null) {
    if (!files?.length) return
    const reason = files.length > 1 ? labels.tooMany : check(files[0])
    setRejected(reason)
    if (reason) return setAnnouncement("")
    void send(files[0])
  }

  /** Stops the upload, or drops a failed one. A file that was there before comes back. */
  function dismissJob() {
    running.current?.abort()
    keepFocus()
    setRejected(null)
    setAnnouncement("")
    setJob(null)
  }

  function remove() {
    keepFocus()
    setRejected(null)
    setAnnouncement("")
    onValueChange(null)
  }

  const input = (visible: boolean) => (
    <input
      ref={(node) => {
        picker.current = node
        if (visible) setTarget(node)
      }}
      type="file"
      aria-label={visible ? label : undefined}
      accept={extensions.join(",")}
      aria-invalid={(visible && !!problem) || undefined}
      aria-describedby={visible ? `${id}-hint${problem ? ` ${id}-error` : ""}` : undefined}
      className={visible ? "sr-only" : "hidden"}
      onChange={(event) => {
        take(event.target.files)
        // The same file must be pickable again after it was fixed.
        event.target.value = ""
      }}
    />
  )

  const shown = job?.file ?? value
  const Icon = shown ? iconFor(shown.name) : FileIcon
  const size = shown?.size === undefined ? null : formatSize(shown.size)

  return (
    <div
      ref={root}
      data-slot="file-upload"
      data-state={uploading ? "uploading" : job ? "failed" : value ? "done" : "empty"}
      className={cn("@container flex w-full flex-col gap-2", className)}
      {...props}
      onDragOver={(event) => {
        if (!event.dataTransfer.types.includes("Files")) return
        // Also while uploading: without this the browser would leave the page and open the file.
        event.preventDefault()
        if (!uploading) setOver(true)
      }}
      onDragLeave={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setOver(false)
      }}
      onDrop={(event) => {
        event.preventDefault()
        setOver(false)
        if (!uploading) take(event.dataTransfer.files)
      }}
    >
      {shown ? (
        <div
          className={cn(
            "flex flex-wrap items-center gap-x-3 gap-y-2 rounded-lg border bg-card px-3 py-2.5 transition-colors duration-150",
            (job?.error !== undefined || problem) && "border-destructive",
            over && "border-dashed border-info bg-info-subtle"
          )}
        >
          <Icon aria-hidden className="size-5 shrink-0 text-icon" />
          <div className="flex min-w-0 flex-1 flex-col">
            <span className="truncate text-sm font-medium" title={shown.name}>
              {over ? labels.drop : shown.name}
            </span>
            <span className="text-[13px] text-muted-foreground tabular-nums">
              {uploading ? (job.percent === undefined ? labels.uploading : job.percent >= 100 ? labels.finishing : `${labels.uploading} %${Math.round(job.percent)}`) : null}
              {uploading && size && " · "}
              {size}
            </span>
          </div>
          <div className="flex shrink-0 items-center gap-1">
            {uploading ? (
              <Button ref={setTarget} type="button" variant="ghost" size="sm" onClick={dismissJob}>
                {labels.cancel}
              </Button>
            ) : (
              <>
                {!job && (
                  <Button ref={setTarget} type="button" variant="ghost" size="sm" onClick={() => picker.current?.click()}>
                    {labels.replace}
                  </Button>
                )}
                <Button type="button" variant="ghost" size="icon-sm" aria-label={labels.remove(shown.name)} onClick={job ? dismissJob : remove}>
                  <XIcon />
                </Button>
              </>
            )}
          </div>
          {uploading && <ProgressBar aria-label={`${labels.uploading}: ${shown.name}`} hideValue status="neutral" value={job.percent} indeterminate={job.percent === undefined} className="w-full pb-0.5" />}
          {job?.error !== undefined && (
            <div className="flex w-full flex-col items-start gap-2 @sm:flex-row @sm:items-center @sm:justify-between">
              <p role="alert" className="min-w-0 text-[13px] break-words text-danger-subtle-foreground">
                {job.error}
              </p>
              <Button ref={setTarget} type="button" variant="outline" size="sm" onClick={() => void send(job.file)}>
                <RotateCwIcon data-icon="inline-start" data-anim="spin" />
                {labels.retry}
              </Button>
            </div>
          )}
          {input(false)}
        </div>
      ) : (
        <label
          className={cn(
            "flex cursor-pointer flex-col items-center gap-1 rounded-lg border border-dashed border-border-strong px-4 py-9 text-center transition-colors duration-150 hover:bg-muted/60 has-focus-visible:border-ring has-focus-visible:ring-3 has-focus-visible:ring-ring/20 @sm:px-6",
            problem && "border-destructive",
            over && "border-info bg-info-subtle hover:bg-info-subtle"
          )}
        >
          <UploadIcon aria-hidden className="mb-1 size-5 text-icon" />
          <span className="text-sm font-medium">{over ? labels.drop : label}</span>
          <span id={`${id}-hint`} className="text-[13px] text-balance text-muted-foreground">
            {labels.hint(extensions, maxSize)}
          </span>
          {input(true)}
        </label>
      )}
      {problem && (
        <p id={`${id}-error`} role="alert" className="text-[13px] break-words text-danger-subtle-foreground">
          {problem}
        </p>
      )}
      <span role="status" className="sr-only">
        {announcement}
      </span>
    </div>
  )
}

export { FileUpload, type FileUploadLabels, type FileUploadProps, type FileUploadTools, type UploadedFile }
