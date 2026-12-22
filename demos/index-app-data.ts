import type * as React from "react"

import FirstSyncBasic from "./first-sync/basic"
import FirstSyncFailedSource from "./first-sync/failed-source"
import FirstSyncUnknownTotals from "./first-sync/unknown-totals"
import JobMonitorBasic from "./job-monitor/basic"
import JobMonitorInterrupted from "./job-monitor/interrupted"
import JobMonitorPartialFailure from "./job-monitor/partial-failure"
import JobMonitorStartError from "./job-monitor/start-error"
import PlanUsageBasic from "./plan-usage/basic"
import PlanUsageFull from "./plan-usage/full"
import PlanUsageLoading from "./plan-usage/loading"

export const appDataDemos = {
  "first-sync/basic": FirstSyncBasic,
  "first-sync/failed-source": FirstSyncFailedSource,
  "first-sync/unknown-totals": FirstSyncUnknownTotals,
  "job-monitor/basic": JobMonitorBasic,
  "job-monitor/interrupted": JobMonitorInterrupted,
  "job-monitor/partial-failure": JobMonitorPartialFailure,
  "job-monitor/start-error": JobMonitorStartError,
  "plan-usage/basic": PlanUsageBasic,
  "plan-usage/full": PlanUsageFull,
  "plan-usage/loading": PlanUsageLoading,
} satisfies Record<string, () => React.ReactNode>
