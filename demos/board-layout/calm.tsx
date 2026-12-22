"use client"

import * as React from "react"
import { toast } from "sonner"

import { BoardLayout } from "@/components/ikas/board-layout"

import { JobCard, JobPerson, jobLabel } from "./_job-card"
import { quietDay, stages, type Job } from "./_jobs"

/** Stands in for your API. */
const saveStage = () => new Promise((resolve) => setTimeout(resolve, 500))

/** Personalized orders on a quiet day. Drag a card, press its arrow or pick a stage from its menu. */
export default function BoardLayoutCalm() {
  const [jobs, setJobs] = React.useState(quietDay)
  const place = (id: string, stage: string) => setJobs((list) => list.map((job) => (job.id === id ? { ...job, stage } : job)))

  async function move(job: Job, stage: string) {
    await saveStage()
    place(job.id, stage)
    toast(`${job.id} taşındı`, { action: { label: "Geri al", onClick: () => place(job.id, job.stage) } })
  }

  return (
    <BoardLayout
      stages={stages}
      cards={jobs}
      onMove={move}
      cardLabel={jobLabel}
      renderCard={(job) => <JobCard job={job} />}
      renderMeta={(job) => <JobPerson job={job} />}
      labels={{ empty: "Bu aşamada sipariş yok" }}
    />
  )
}
