"use client"

import { Skeleton } from "@/components/ui/skeleton"
import { SplitLayout, SplitList } from "@/components/ikas/split-layout"

const noop = () => undefined

/** The first load: the frame is there, rows and record wait in their places. */
export default function SplitLayoutLoading() {
  return (
    <SplitLayout
      className="max-w-5xl"
      height={420}
      aria-busy
      listLabel="Sorular"
      detailLabel="Seçili soru"
      detailOpen={false}
      onBack={noop}
      list={
        <SplitList>
          {[0, 1, 2, 3].map((row) => (
            <li key={row} className="flex gap-3 px-4 py-3">
              <Skeleton className="size-9 shrink-0" />
              <div className="flex flex-1 flex-col gap-2 py-0.5">
                <Skeleton className="h-3.5 w-1/2" />
                <Skeleton className="h-3 w-full" />
                <Skeleton className="h-3 w-2/3" />
              </div>
            </li>
          ))}
        </SplitList>
      }
      detail={
        <div className="flex flex-1 flex-col gap-6 p-6">
          <div className="flex items-center gap-4">
            <Skeleton className="size-14 rounded-lg" />
            <div className="flex flex-1 flex-col gap-2">
              <Skeleton className="h-4 w-40" />
              <Skeleton className="h-3.5 w-20" />
            </div>
          </div>
          <Skeleton className="h-5 w-3/4" />
          <Skeleton className="h-24 w-full rounded-lg" />
        </div>
      }
    />
  )
}
