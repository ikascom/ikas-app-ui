"use client"

import * as React from "react"

import { formatCount, formatMoney } from "@/lib/store-format"
import { Skeleton } from "@/components/ui/skeleton"
import { RecordTable } from "@/components/ikas/record-table"
import { ReportLayout } from "@/components/ikas/report-layout"
import { StatCard } from "@/components/ikas/stat-card"

import { groups, readReport, reports, type ReportData } from "./_reports"

type State = { status: "loading" | "retrying" | "failed"; data?: undefined } | { status: "ready"; data: ReportData }

/** Every report loads on its own. "Kupon kullanımı" fails the first time; the others keep working. */
export default function ReportLayoutRequestError() {
  const [id, setId] = React.useState("coupon")
  const [attempt, setAttempt] = React.useState(0)
  const [state, setState] = React.useState<State>({ status: "loading" })
  const report = reports[id]

  React.useEffect(() => {
    // Stands in for your request.
    const timer = setTimeout(() => setState(id === "coupon" && attempt === 0 ? { status: "failed" } : { status: "ready", data: readReport(id, "week") }), 900)
    return () => clearTimeout(timer)
  }, [id, attempt])

  const pending = state.status === "loading"
  // Placeholder numbers only give the hidden text its size.
  const data = state.data ?? { net: 100000, orders: 100, rows: [] }

  return (
    <ReportLayout
      className="max-w-5xl"
      groups={groups}
      value={id}
      onValueChange={(next) => {
        setId(next)
        setState({ status: "loading" })
      }}
      title={report.title}
      description={report.description}
      loading={pending || state.status === "retrying"}
      error={state.status === "failed" || state.status === "retrying" ? "Kupon verisi şu anda alınamıyor. Diğer raporları açabilirsiniz." : undefined}
      onRetry={() => {
        setState({ status: "retrying" })
        setAttempt(attempt + 1)
      }}
    >
      <div className="grid gap-5 @lg:grid-cols-2">
        <StatCard label="Net satış" value={<Skeleton loading={pending}><span>{formatMoney(data.net)}</span></Skeleton>} />
        <StatCard label="Sipariş" value={<Skeleton loading={pending}><span>{formatCount(data.orders)}</span></Skeleton>} />
      </div>
      <RecordTable
        label={report.title}
        loading={pending}
        rows={data.rows}
        getRowId={(row) => row.id}
        columns={[
          { id: "name", header: report.column, cell: (row) => <span className="font-medium">{row.id}</span> },
          { id: "orders", header: "Sipariş", align: "end", cell: (row) => <span className="tabular-nums">{formatCount(row.orders)}</span> },
          { id: "net", header: "Net satış", align: "end", cell: (row) => <span className="tabular-nums">{formatMoney(row.net)}</span> },
        ]}
      />
    </ReportLayout>
  )
}
