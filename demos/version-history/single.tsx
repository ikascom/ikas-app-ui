"use client"

import { VersionHistory } from "@/components/ikas/version-history"

/** Saved once so far: there is nothing to go back to, and the strip says how versions come to be. */
export default function VersionHistorySingle() {
  return (
    <VersionHistory
      className="max-w-6xl"
      versions={[{ id: "v1", time: "Bugün 09.30", by: "Siz", value: "Ücretsiz kargo 500 TL ve üzerinde" }]}
      diff={() => []}
      onRestore={() => {}}
      renderPreview={(text) => (
        <span className="flex size-full items-center justify-center [container-type:size]">
          <span className="flex w-[100cqw] flex-col overflow-hidden rounded-[0.5em] bg-card text-[calc(100cqw/24)] shadow-card">
            <span className="bg-primary px-[1em] py-[0.6em] text-center font-medium text-primary-foreground">{text}</span>
            <span className="h-[12em]" />
          </span>
        </span>
      )}
    />
  )
}
