import type * as React from "react"

import FirstSyncBasic from "./first-sync/basic"
import FirstSyncFailedSource from "./first-sync/failed-source"
import FirstSyncUnknownTotals from "./first-sync/unknown-totals"

export const appDataDemos = {
  "first-sync/basic": FirstSyncBasic,
  "first-sync/failed-source": FirstSyncFailedSource,
  "first-sync/unknown-totals": FirstSyncUnknownTotals,
} satisfies Record<string, () => React.ReactNode>
