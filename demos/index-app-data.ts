import type * as React from "react"

import AppStatusBasic from "./app-status/basic"
import AppStatusCheckError from "./app-status/check-error"
import AppStatusFixError from "./app-status/fix-error"
import AppStatusLoading from "./app-status/loading"
import FirstSyncBasic from "./first-sync/basic"
import FirstSyncFailedSource from "./first-sync/failed-source"
import FirstSyncUnknownTotals from "./first-sync/unknown-totals"
import HealthCheckBasic from "./health-check/basic"
import HealthCheckErrors from "./health-check/errors"
import HealthCheckFirstScan from "./health-check/first-scan"
import JobMonitorBasic from "./job-monitor/basic"
import JobMonitorInterrupted from "./job-monitor/interrupted"
import JobMonitorPartialFailure from "./job-monitor/partial-failure"
import JobMonitorStartError from "./job-monitor/start-error"
import PlanUsageBasic from "./plan-usage/basic"
import PlanUsageFull from "./plan-usage/full"
import PlanUsageLoading from "./plan-usage/loading"

export const appDataDemos = {
  "app-status/basic": AppStatusBasic,
  "app-status/check-error": AppStatusCheckError,
  "app-status/fix-error": AppStatusFixError,
  "app-status/loading": AppStatusLoading,
  "first-sync/basic": FirstSyncBasic,
  "first-sync/failed-source": FirstSyncFailedSource,
  "first-sync/unknown-totals": FirstSyncUnknownTotals,
  "health-check/basic": HealthCheckBasic,
  "health-check/errors": HealthCheckErrors,
  "health-check/first-scan": HealthCheckFirstScan,
  "job-monitor/basic": JobMonitorBasic,
  "job-monitor/interrupted": JobMonitorInterrupted,
  "job-monitor/partial-failure": JobMonitorPartialFailure,
  "job-monitor/start-error": JobMonitorStartError,
  "plan-usage/basic": PlanUsageBasic,
  "plan-usage/full": PlanUsageFull,
  "plan-usage/loading": PlanUsageLoading,
} satisfies Record<string, () => React.ReactNode>
