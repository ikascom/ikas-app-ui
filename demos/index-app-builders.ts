import type * as React from "react"

import DocumentDesignerBasic from "./document-designer/basic"
import DocumentDesignerExportError from "./document-designer/export-error"
import DocumentDesignerLabel from "./document-designer/label"
import DocumentDesignerOrdersError from "./document-designer/orders-error"
import EditorLayoutStorefront from "./editor-layout/storefront"
import FlowCanvasBasic from "./flow-canvas/basic"
import FlowCanvasEmpty from "./flow-canvas/empty"
import FlowCanvasLoading from "./flow-canvas/loading"
import FlowCanvasProblems from "./flow-canvas/problems"
import FormBuilderBasic from "./form-builder/basic"
import FormBuilderEmpty from "./form-builder/empty"
import FormBuilderLoading from "./form-builder/loading"
import FormBuilderUnfinished from "./form-builder/unfinished"
import OutsideReviewsDisconnected from "./outside-reviews/disconnected"
import OutsideReviewsFirstFetch from "./outside-reviews/first-fetch"
import OutsideReviewsMarketplace from "./outside-reviews/marketplace"
import OutsideReviewsWidget from "./outside-reviews/widget"
import RuleBuilderBasic from "./rule-builder/basic"
import RuleBuilderExplain from "./rule-builder/explain"
import RuleBuilderProblems from "./rule-builder/problems"
import RunHistoryBasic from "./run-history/basic"
import RunHistoryError from "./run-history/error"
import RunHistoryLoadMore from "./run-history/load-more"
import StorefrontPreviewDeliveryNote from "./storefront-preview/delivery-note"
import StorefrontPreviewFirstPlace from "./storefront-preview/first-place"

export const appBuilderDemos = {
  "document-designer/basic": DocumentDesignerBasic,
  "document-designer/export-error": DocumentDesignerExportError,
  "document-designer/label": DocumentDesignerLabel,
  "document-designer/orders-error": DocumentDesignerOrdersError,
  "editor-layout/storefront": EditorLayoutStorefront,
  "flow-canvas/basic": FlowCanvasBasic,
  "flow-canvas/empty": FlowCanvasEmpty,
  "flow-canvas/loading": FlowCanvasLoading,
  "flow-canvas/problems": FlowCanvasProblems,
  "form-builder/basic": FormBuilderBasic,
  "form-builder/empty": FormBuilderEmpty,
  "form-builder/loading": FormBuilderLoading,
  "form-builder/unfinished": FormBuilderUnfinished,
  "outside-reviews/disconnected": OutsideReviewsDisconnected,
  "outside-reviews/first-fetch": OutsideReviewsFirstFetch,
  "outside-reviews/marketplace": OutsideReviewsMarketplace,
  "outside-reviews/widget": OutsideReviewsWidget,
  "rule-builder/basic": RuleBuilderBasic,
  "rule-builder/explain": RuleBuilderExplain,
  "rule-builder/problems": RuleBuilderProblems,
  "run-history/basic": RunHistoryBasic,
  "run-history/error": RunHistoryError,
  "run-history/load-more": RunHistoryLoadMore,
  "storefront-preview/delivery-note": StorefrontPreviewDeliveryNote,
  "storefront-preview/first-place": StorefrontPreviewFirstPlace,
} satisfies Record<string, () => React.ReactNode>
