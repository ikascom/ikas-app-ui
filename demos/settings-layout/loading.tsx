"use client"

import { Skeleton } from "@/components/ui/skeleton"
import { SettingsLayout, SettingsLayoutSection } from "@/components/ikas/settings-layout"

const sections = [
  { id: "store", label: "Mağaza", rows: 2 },
  { id: "invoice", label: "Fatura", rows: 3 },
]

/** The names of the sections are known before the values: menu and titles are real, only the fields wait. */
export default function SettingsLayoutLoading() {
  return (
    <SettingsLayout className="w-full max-w-4xl" sections={sections} aria-busy>
      {sections.map(({ id, label, rows }) => (
        <SettingsLayoutSection key={id} id={id} title={label}>
          <div className="flex flex-col gap-5">
            {Array.from({ length: rows }, (_, index) => (
              <div key={index} className="flex flex-col gap-2">
                <Skeleton className="h-3.5 w-28" />
                <Skeleton className="h-9 w-full rounded-lg" />
              </div>
            ))}
          </div>
        </SettingsLayoutSection>
      ))}
    </SettingsLayout>
  )
}
