"use client"

import * as React from "react"
import { SearchIcon } from "lucide-react"

import { foldText } from "@/lib/store-format"
import { Button } from "@/components/ui/button"
import { InputGroup, InputGroupAddon, InputGroupInput } from "@/components/ui/input-group"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { BoardLayout } from "@/components/ikas/board-layout"
import { PageHeader } from "@/components/ikas/page"
import { SegmentedControl } from "@/components/ikas/segmented-control"

import { JobCard, JobPerson, jobLabel, titleOf } from "./_job-card"
import { busyWeek, people, stages, type Job } from "./_jobs"

type Due = "all" | "soon" | "late"

/** Stands in for your API. */
const saveStage = () => new Promise((resolve) => setTimeout(resolve, 500))

/** The busiest week of the year: filters, a stage over its limit, columns that scroll on their own. */
export default function BoardLayoutBusy() {
  const [jobs, setJobs] = React.useState(busyWeek)
  const [query, setQuery] = React.useState("")
  const [due, setDue] = React.useState<Due>("all")
  const [person, setPerson] = React.useState("all")

  // Each choice counts what it would show together with the others, so no click ends in a surprise.
  const matching = jobs.filter((job) => (person === "all" || job.person === person) && foldText(`${job.id} ${job.customer} ${titleOf(job)} ${job.detail}`).includes(foldText(query.trim())))
  const shown = matching.filter((job) => due === "all" || job.due.when === due)
  const filtered = due !== "all" || person !== "all" || query.trim() !== ""
  const totals = Object.fromEntries(stages.map((stage) => [stage.id, jobs.filter((job) => job.stage === stage.id).length]))

  async function move(job: Job, stage: string) {
    await saveStage()
    setJobs((list) => list.map((item) => (item.id === job.id ? { ...item, stage } : item)))
  }

  function clear() {
    setQuery("")
    setDue("all")
    setPerson("all")
  }

  return (
    <div className="flex w-full flex-col gap-6">
      <PageHeader title="Üretim" description="Kişiye özel siparişlerin hangi aşamada olduğu." />
      <div className="flex flex-col gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <InputGroup className="w-full sm:w-56">
            <InputGroupAddon>
              <SearchIcon />
            </InputGroupAddon>
            <InputGroupInput aria-label="Siparişlerde ara" placeholder="Sipariş, müşteri, ürün" value={query} onChange={(event) => setQuery(event.target.value)} />
          </InputGroup>
          <SegmentedControl
            mode="radio"
            aria-label="Teslim tarihine göre süz"
            value={due}
            onValueChange={setDue}
            options={[
              { value: "all", label: "Tümü" },
              { value: "soon", label: "Bugün ve yarın", badge: matching.filter((job) => job.due.when === "soon").length },
              { value: "late", label: "Geciken", badge: matching.filter((job) => job.due.when === "late").length },
            ]}
          />
          <Select value={person} onValueChange={setPerson}>
            <SelectTrigger aria-label="Kişiye göre süz" className="w-32">
              <SelectValue />
            </SelectTrigger>
            <SelectContent position="popper">
              <SelectItem value="all">Tüm ekip</SelectItem>
              {Object.entries(people).map(([id, name]) => (
                <SelectItem key={id} value={id}>
                  {name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <span className="ml-auto flex items-center gap-2 text-[13px] text-muted-foreground tabular-nums">
            {filtered && (
              <Button type="button" variant="ghost" size="sm" onClick={clear}>
                Süzgeci temizle
              </Button>
            )}
            <span role="status">{filtered ? `${jobs.length} siparişin ${shown.length} tanesi` : `${jobs.length} sipariş`}</span>
          </span>
        </div>
        <BoardLayout
          stages={stages}
          cards={shown}
          totals={totals}
          height={680}
          onMove={move}
          cardLabel={jobLabel}
          renderCard={(job) => <JobCard job={job} />}
          renderMeta={(job) => <JobPerson job={job} />}
          labels={{ empty: "Bu aşamada sipariş yok" }}
        />
      </div>
    </div>
  )
}
