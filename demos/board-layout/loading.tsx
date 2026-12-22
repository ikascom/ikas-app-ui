"use client"

import { BoardLayout } from "@/components/ikas/board-layout"

import { stages } from "./_jobs"

/** The first load. The stages are known, the cards are on their way. */
export default function BoardLayoutLoading() {
  return <BoardLayout loading height={320} stages={stages} cards={[]} onMove={() => undefined} cardLabel={() => ""} renderCard={() => null} />
}
