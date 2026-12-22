import { BackpackIcon, CoffeeIcon, ShirtIcon, WatchIcon } from "lucide-react"

import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import { Badge } from "@/components/ui/badge"
import { MediaThumb } from "@/components/ikas/media-thumb"
import { products } from "@/demos/_products"

import { people, type Job } from "./_jobs"

const icons = { tisort: <ShirtIcon />, gomlek: <ShirtIcon />, canta: <BackpackIcon />, saat: <WatchIcon />, kupa: <CoffeeIcon /> }

export const titleOf = (job: Job) => products.find((product) => product.id === job.product)?.title ?? ""
export const jobLabel = (job: Job) => `${job.id}, ${titleOf(job)}`

export function JobCard({ job }: { job: Job }) {
  return (
    <>
      <div className="flex items-center justify-between gap-2">
        <span className="truncate text-xs text-muted-foreground">
          {job.id}, {job.customer}
        </span>
        <Badge size="sm" status={job.due.when === "late" ? "danger" : job.due.when === "soon" ? "warning" : "neutral"}>
          {job.due.label}
        </Badge>
      </div>
      <div className="flex gap-2.5">
        <MediaThumb size="sm">{icons[job.product]}</MediaThumb>
        <div className="flex min-w-0 flex-col">
          <span className="truncate text-sm font-medium">{titleOf(job)}</span>
          <span className="text-[13px] text-muted-foreground">{job.detail}</span>
        </div>
      </div>
    </>
  )
}

export function JobPerson({ job }: { job: Job }) {
  return (
    <Avatar size="sm" role="img" aria-label={people[job.person]}>
      <AvatarFallback>{job.person}</AvatarFallback>
    </Avatar>
  )
}
