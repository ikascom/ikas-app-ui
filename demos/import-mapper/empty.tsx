"use client"

import { ImportMapper } from "@/components/ikas/import-mapper"

export default function ImportMapperEmpty() {
  return <ImportMapper columns={[]} fields={[]} value={{}} onValueChange={() => {}} className="max-w-xl" />
}
