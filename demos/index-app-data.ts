import type * as React from "react"

import AiProposalBasic from "./ai-proposal/basic"
import AiProposalRequestError from "./ai-proposal/request-error"
import AiProposalStates from "./ai-proposal/states"
import AppStatusBasic from "./app-status/basic"
import AppStatusCheckError from "./app-status/check-error"
import AppStatusFixError from "./app-status/fix-error"
import AppStatusLoading from "./app-status/loading"
import BrandImportBasic from "./brand-import/basic"
import BrandImportNotFound from "./brand-import/not-found"
import BrandImportStates from "./brand-import/states"
import DataViewerBroken from "./data-viewer/broken"
import DataViewerEmpty from "./data-viewer/empty"
import DataViewerLarge from "./data-viewer/large"
import DataViewerRequestError from "./data-viewer/request-error"
import DataViewerSpreadsheet from "./data-viewer/spreadsheet"
import DataViewerXml from "./data-viewer/xml"
import DeliveryCapacityBasic from "./delivery-capacity/basic"
import DeliveryCapacityLoading from "./delivery-capacity/loading"
import DeliveryCapacityNoFreeDay from "./delivery-capacity/no-free-day"
import DeliveryCapacityTwoWeeks from "./delivery-capacity/two-weeks"
import ExperimentVerdictBasic from "./experiment-verdict/basic"
import ExperimentVerdictFewOrders from "./experiment-verdict/few-orders"
import ExperimentVerdictLoading from "./experiment-verdict/loading"
import ExperimentVerdictNoWinner from "./experiment-verdict/no-winner"
import FirstSyncBasic from "./first-sync/basic"
import FirstSyncFailedSource from "./first-sync/failed-source"
import FirstSyncUnknownTotals from "./first-sync/unknown-totals"
import HealthCheckBasic from "./health-check/basic"
import HealthCheckErrors from "./health-check/errors"
import HealthCheckFirstScan from "./health-check/first-scan"
import ImportMapperBasic from "./import-mapper/basic"
import ImportMapperEmpty from "./import-mapper/empty"
import ImportMapperLoading from "./import-mapper/loading"
import ImportMapperRequestError from "./import-mapper/request-error"
import JobMonitorBasic from "./job-monitor/basic"
import JobMonitorInterrupted from "./job-monitor/interrupted"
import JobMonitorPartialFailure from "./job-monitor/partial-failure"
import JobMonitorStartError from "./job-monitor/start-error"
import MeasureGridBasic from "./measure-grid/basic"
import MeasureGridEmpty from "./measure-grid/empty"
import MeasureGridVariantSizes from "./measure-grid/variant-sizes"
import OddsEditorBasic from "./odds-editor/basic"
import OddsEditorFull from "./odds-editor/full"
import OddsEditorNoWeight from "./odds-editor/no-weight"
import PlanUsageBasic from "./plan-usage/basic"
import PlanUsageFull from "./plan-usage/full"
import PlanUsageGauge from "./plan-usage/gauge"
import PlanUsageLoading from "./plan-usage/loading"
import PlanUsageStatCards from "./plan-usage/stat-cards"
import PriorityResolverBasic from "./priority-resolver/basic"
import PriorityResolverEmpty from "./priority-resolver/empty"
import PriorityResolverSinglePolicy from "./priority-resolver/single-policy"
import ProfitBreakdownBasic from "./profit-breakdown/basic"
import ProfitBreakdownError from "./profit-breakdown/error"
import ProfitBreakdownLoss from "./profit-breakdown/loss"
import ProfitBreakdownNoSales from "./profit-breakdown/no-sales"
import RecordMatcherBasic from "./record-matcher/basic"
import RecordMatcherServerSearch from "./record-matcher/server-search"
import RecordMatcherStates from "./record-matcher/states"
import TierEditorBasic from "./tier-editor/basic"
import TierEditorEmpty from "./tier-editor/empty"
import TierEditorProblems from "./tier-editor/problems"

export const appDataDemos = {
  "ai-proposal/basic": AiProposalBasic,
  "ai-proposal/request-error": AiProposalRequestError,
  "ai-proposal/states": AiProposalStates,
  "app-status/basic": AppStatusBasic,
  "app-status/check-error": AppStatusCheckError,
  "app-status/fix-error": AppStatusFixError,
  "app-status/loading": AppStatusLoading,
  "brand-import/basic": BrandImportBasic,
  "brand-import/not-found": BrandImportNotFound,
  "brand-import/states": BrandImportStates,
  "data-viewer/broken": DataViewerBroken,
  "data-viewer/empty": DataViewerEmpty,
  "data-viewer/large": DataViewerLarge,
  "data-viewer/request-error": DataViewerRequestError,
  "data-viewer/spreadsheet": DataViewerSpreadsheet,
  "data-viewer/xml": DataViewerXml,
  "delivery-capacity/basic": DeliveryCapacityBasic,
  "delivery-capacity/loading": DeliveryCapacityLoading,
  "delivery-capacity/no-free-day": DeliveryCapacityNoFreeDay,
  "delivery-capacity/two-weeks": DeliveryCapacityTwoWeeks,
  "experiment-verdict/basic": ExperimentVerdictBasic,
  "experiment-verdict/few-orders": ExperimentVerdictFewOrders,
  "experiment-verdict/loading": ExperimentVerdictLoading,
  "experiment-verdict/no-winner": ExperimentVerdictNoWinner,
  "first-sync/basic": FirstSyncBasic,
  "first-sync/failed-source": FirstSyncFailedSource,
  "first-sync/unknown-totals": FirstSyncUnknownTotals,
  "health-check/basic": HealthCheckBasic,
  "health-check/errors": HealthCheckErrors,
  "health-check/first-scan": HealthCheckFirstScan,
  "import-mapper/basic": ImportMapperBasic,
  "import-mapper/empty": ImportMapperEmpty,
  "import-mapper/loading": ImportMapperLoading,
  "import-mapper/request-error": ImportMapperRequestError,
  "job-monitor/basic": JobMonitorBasic,
  "job-monitor/interrupted": JobMonitorInterrupted,
  "job-monitor/partial-failure": JobMonitorPartialFailure,
  "job-monitor/start-error": JobMonitorStartError,
  "measure-grid/basic": MeasureGridBasic,
  "measure-grid/empty": MeasureGridEmpty,
  "measure-grid/variant-sizes": MeasureGridVariantSizes,
  "odds-editor/basic": OddsEditorBasic,
  "odds-editor/full": OddsEditorFull,
  "odds-editor/no-weight": OddsEditorNoWeight,
  "plan-usage/basic": PlanUsageBasic,
  "plan-usage/full": PlanUsageFull,
  "plan-usage/gauge": PlanUsageGauge,
  "plan-usage/loading": PlanUsageLoading,
  "plan-usage/stat-cards": PlanUsageStatCards,
  "priority-resolver/basic": PriorityResolverBasic,
  "priority-resolver/empty": PriorityResolverEmpty,
  "priority-resolver/single-policy": PriorityResolverSinglePolicy,
  "profit-breakdown/basic": ProfitBreakdownBasic,
  "profit-breakdown/error": ProfitBreakdownError,
  "profit-breakdown/loss": ProfitBreakdownLoss,
  "profit-breakdown/no-sales": ProfitBreakdownNoSales,
  "record-matcher/basic": RecordMatcherBasic,
  "record-matcher/server-search": RecordMatcherServerSearch,
  "record-matcher/states": RecordMatcherStates,
  "tier-editor/basic": TierEditorBasic,
  "tier-editor/empty": TierEditorEmpty,
  "tier-editor/problems": TierEditorProblems,
} satisfies Record<string, () => React.ReactNode>
