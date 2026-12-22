"use client"

import * as React from "react"

import { BoardLayout } from "@/components/ikas/board-layout"

import { JobCard, jobLabel } from "./_job-card"
import { quietDay, stages, type Job } from "./_jobs"

/** The first move fails: the card goes back and says why. The retry on it goes through. */
export default function BoardLayoutMoveError() {
  const [jobs, setJobs] = React.useState(quietDay)
  const failed = React.useRef(false)

  async function move(job: Job, stage: string) {
    await new Promise((resolve) => setTimeout(resolve, 700))
    if (!failed.current) {
      failed.current = true
      throw new Error("Aşama kaydedilemedi, sipariş yerinde duruyor. Tekrar deneyin.")
    }
    setJobs((list) => list.map((item) => (item.id === job.id ? { ...item, stage } : item)))
  }

  return <BoardLayout stages={stages.slice(0, 3)} cards={jobs} onMove={move} cardLabel={jobLabel} renderCard={(job) => <JobCard job={job} />} />
}
