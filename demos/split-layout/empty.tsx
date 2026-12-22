"use client"

import * as React from "react"
import { InboxIcon } from "lucide-react"

import { EmptyState } from "@/components/ikas/empty-state"
import { SplitLayout } from "@/components/ikas/split-layout"

/** Nothing in the queue: the left side says why, the right side what will open there. */
export default function SplitLayoutEmpty() {
  const [detailOpen, setDetailOpen] = React.useState(false)

  return (
    <SplitLayout
      className="max-w-5xl"
      height={360}
      listLabel="Sorular"
      detailLabel="Seçili soru"
      detailOpen={detailOpen}
      onBack={() => setDetailOpen(false)}
      list={<EmptyState size="inline" title="Bekleyen soru yok" description="Müşteriler ürün sayfasında soru sorduğunda burada sıralanır." />}
      detail={
        <div className="flex flex-1 items-center">
          <EmptyState media={<InboxIcon />} title="Açık soru yok" description="Yeni soru geldiğinde burada açılır." />
        </div>
      }
    />
  )
}
