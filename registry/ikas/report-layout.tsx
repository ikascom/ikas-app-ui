"use client"

import * as React from "react"

import { cn } from "@/lib/utils"
import { Select, SelectContent, SelectGroup, SelectItem, SelectLabel, SelectTrigger, SelectValue } from "@/components/ui/select"
import { EmptyState } from "@/components/ikas/empty-state"

type ReportNavGroup = {
  /** Heading of the group, e.g. "Satış". */
  label: string
  items: { id: string; label: string }[]
}

type ReportLayoutProps = Omit<React.ComponentProps<"div">, "title"> & {
  /** The reports, grouped. Order them by how often they are opened. */
  groups: ReportNavGroup[]
  /** Id of the open report. */
  value: string
  onValueChange: (id: string) => void
  /** Heading of the open report. Its name in the navigation by default. */
  title?: React.ReactNode
  /** One sentence on what the report counts. */
  description?: React.ReactNode
  /** Controls next to the heading: range, grouping, download. They stay usable while a report loads. */
  actions?: React.ReactNode
  /**
   * The open report is loading. Keep its cards, chart and table in `children` with their own `loading`,
   * so nothing moves when the numbers arrive.
   */
  loading?: boolean
  /** The open report failed. Replaces `children`; `true` uses the default message, a text becomes the description. */
  error?: React.ReactNode
  /** Adds "Tekrar dene" to the error. Set `loading` while it runs. */
  onRetry?: () => void
  /** Accessible name of the navigation, and of the menu that takes its place on narrow widths. */
  navLabel?: string
  errorTitle?: string
  retryLabel?: string
}

/** Many reports in one frame: pick on the left, everything on the right keeps its place. */
function ReportLayout({
  groups,
  value,
  onValueChange,
  title,
  description,
  actions,
  loading = false,
  error,
  onRetry,
  navLabel = "Raporlar",
  errorTitle = "Rapor yüklenemedi",
  retryLabel = "Tekrar dene",
  className,
  children,
  ...props
}: ReportLayoutProps) {
  const id = React.useId()
  const current = groups.reduce<string | undefined>((found, group) => found ?? group.items.find((item) => item.id === value)?.label, undefined)
  const failed = error !== undefined && error !== null && error !== false
  const heading = React.useRef<HTMLHeadingElement>(null)
  const retried = React.useRef(false)

  // The retry button goes away with the error. Whoever pressed it continues from the report's heading.
  React.useEffect(() => {
    if (failed || !retried.current) return
    retried.current = false
    if (!document.activeElement || document.activeElement === document.body) heading.current?.focus({ preventScroll: true })
  }, [failed])

  function retry() {
    retried.current = true
    onRetry?.()
  }

  return (
    <div data-slot="report-layout" className={cn("@container w-full", className)} {...props}>
      <div className="grid grid-cols-1 items-start gap-5 @2xl:grid-cols-[10.5rem_minmax(0,1fr)] @2xl:gap-6 @4xl:grid-cols-[13rem_minmax(0,1fr)]">
        <Select value={value} onValueChange={onValueChange}>
          <SelectTrigger className="w-full @2xl:hidden" aria-label={navLabel}>
            <SelectValue />
          </SelectTrigger>
          <SelectContent position="popper">
            {groups.map((group) => (
              <SelectGroup key={group.label}>
                <SelectLabel>{group.label}</SelectLabel>
                {group.items.map((item) => (
                  <SelectItem key={item.id} value={item.id}>
                    {item.label}
                  </SelectItem>
                ))}
              </SelectGroup>
            ))}
          </SelectContent>
        </Select>

        <nav aria-label={navLabel} className="hidden flex-col gap-5 @2xl:sticky @2xl:top-6 @2xl:flex">
          {groups.map((group, index) => (
            <div key={group.label} className="flex flex-col gap-0.5">
              <span id={`${id}-${index}`} className="px-2.5 pb-1 text-[13px] text-muted-foreground">
                {group.label}
              </span>
              <ul aria-labelledby={`${id}-${index}`} className="flex flex-col gap-0.5">
                {group.items.map((item) => (
                  <li key={item.id}>
                    <button
                      type="button"
                      aria-current={item.id === value ? "page" : undefined}
                      onClick={() => item.id !== value && onValueChange(item.id)}
                      className={cn(
                        "w-full rounded-md px-2.5 py-1.5 text-left text-sm transition-colors duration-150 outline-none focus-visible:ring-3 focus-visible:ring-ring/30",
                        item.id === value ? "bg-foreground/[0.07] font-medium" : "text-muted-foreground hover:bg-foreground/[0.04] hover:text-foreground"
                      )}
                    >
                      {item.label}
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </nav>

        <section aria-labelledby={`${id}-title`} aria-busy={loading || undefined} data-slot="report-layout-content" className="@container flex min-w-0 flex-col gap-5">
          <div className="flex flex-col gap-3 @xl:flex-row @xl:items-end @xl:justify-between @xl:gap-4">
            <div className="flex min-w-0 flex-col gap-0.5">
              <h2 ref={heading} id={`${id}-title`} tabIndex={-1} className="font-heading text-[15px] font-semibold outline-none">
                {title ?? current}
              </h2>
              {description && <p className="text-sm text-muted-foreground">{description}</p>}
            </div>
            {actions && <div className="flex shrink-0 flex-wrap items-center gap-2">{actions}</div>}
          </div>
          {failed ? (
            <div className="rounded-xl bg-card shadow-card">
              <EmptyState
                status="danger"
                title={errorTitle}
                description={error === true ? "Bağlantınızı kontrol edip tekrar deneyin. Diğer raporlar açılabilir." : error}
                onRetry={onRetry && retry}
                retryLabel={retryLabel}
                retrying={loading}
              />
            </div>
          ) : (
            children
          )}
        </section>
      </div>
    </div>
  )
}

export { ReportLayout, type ReportLayoutProps, type ReportNavGroup }
