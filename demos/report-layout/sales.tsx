"use client"

import * as React from "react"
import { DownloadIcon } from "lucide-react"
import { toast } from "sonner"

import { formatCount, formatMoney } from "@/lib/store-format"
import { useDelayedLoading } from "@/hooks/use-delayed-loading"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu"
import { Skeleton } from "@/components/ui/skeleton"
import { AreaChart } from "@/components/ikas/area-chart"
import { PageHeader } from "@/components/ikas/page"
import { RecordTable } from "@/components/ikas/record-table"
import { ReportLayout } from "@/components/ikas/report-layout"
import { SegmentedControl } from "@/components/ikas/segmented-control"
import { StatCard } from "@/components/ikas/stat-card"

import { groups, readReport, reports, type Grain } from "./_reports"

/** These stand in for your server. */
const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms))

/** Five reports in one frame. The old numbers stay until the new ones are here. */
export default function ReportLayoutSales() {
  const [id, setId] = React.useState("summary")
  const [grain, setGrain] = React.useState<Grain>("day")
  const [data, setData] = React.useState(() => readReport("summary", "day"))
  const [loading, setLoading] = React.useState(false)
  const [preparing, setPreparing] = React.useState(false)
  const latest = React.useRef(0)
  const placeholder = useDelayedLoading(loading)
  const report = reports[id]

  async function open(nextId: string, nextGrain: Grain) {
    const request = ++latest.current
    setId(nextId)
    setGrain(nextGrain)
    setLoading(true)
    await wait(700)
    // Someone already asked for another report.
    if (request !== latest.current) return
    setData(readReport(nextId, nextGrain))
    setLoading(false)
  }

  async function download(format: string) {
    setPreparing(true)
    await wait(1200)
    setPreparing(false)
    toast.success(`${report.title} ${format} dosyası indirildi`)
  }

  return (
    <div className="flex w-full max-w-6xl flex-col gap-6">
      <PageHeader title="Raporlar" />
      <ReportLayout
        groups={groups}
        value={id}
        onValueChange={(next) => open(next, grain)}
        title={report.title}
        description={`${report.description} Yüzdeler önceki döneme göre.`}
        loading={loading}
        actions={
          <>
            <SegmentedControl
              mode="radio"
              aria-label="Gruplama"
              value={grain}
              onValueChange={(next) => open(id, next)}
              options={[
                { value: "day", label: "Gün" },
                { value: "week", label: "Hafta" },
                { value: "month", label: "Ay" },
              ]}
            />
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button type="button" variant="outline" loading={preparing}>
                  <DownloadIcon data-icon="inline-start" data-anim="drop" />
                  İndir
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                <DropdownMenuItem onSelect={() => download("Excel")}>Excel</DropdownMenuItem>
                <DropdownMenuItem onSelect={() => download("CSV")}>CSV</DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </>
        }
      >
        <div className="grid gap-5 @lg:grid-cols-3">
          {[
            { label: "Net satış", value: formatMoney(data.net), change: 8.4 },
            { label: "Sipariş", value: formatCount(data.orders), change: 5.1 },
            { label: "Ortalama sepet", value: formatMoney(Math.round(data.net / data.orders)), change: -1.2 },
          ].map(({ label, value, change }) => (
            <StatCard
              key={label}
              label={label}
              value={
                <Skeleton loading={placeholder}>
                  <span>{value}</span>
                </Skeleton>
              }
              change={change}
            />
          ))}
        </div>
        <Card>
          <CardContent>
            <AreaChart data={data.points} index="date" series={[{ key: "net", label: "Net satış" }]} loading={placeholder} valueFormat={formatMoney} height={200} aria-label={`${report.title}, dönem içinde net satış`} />
          </CardContent>
        </Card>
        <RecordTable
          label={report.title}
          loading={placeholder}
          rows={data.rows}
          getRowId={(row) => row.id}
          columns={[
            { id: "name", header: report.column, cell: (row) => <span className="font-medium">{row.id}</span> },
            { id: "orders", header: "Sipariş", align: "end", cell: (row) => <span className="tabular-nums">{formatCount(row.orders)}</span> },
            { id: "net", header: "Net satış", align: "end", cell: (row) => <span className="tabular-nums">{formatMoney(row.net)}</span> },
            { id: "share", header: "Pay", align: "end", cell: (row) => <span className="text-muted-foreground tabular-nums">%{Math.round(row.share * 100)}</span> },
          ]}
        />
      </ReportLayout>
    </div>
  )
}
