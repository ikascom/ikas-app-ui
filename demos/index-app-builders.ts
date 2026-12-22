import type * as React from "react"

import CampaignPopupChecks from "./campaign-popup/checks"
import CampaignPopupLayouts from "./campaign-popup/layouts"
import CampaignPopupTemplates from "./campaign-popup/templates"
import CampaignStudioBasic from "./campaign-studio/basic"
import CampaignStudioErrors from "./campaign-studio/errors"
import CampaignStudioTemplates from "./campaign-studio/templates"
import DisplayRulesBasic from "./display-rules/basic"
import DisplayRulesList from "./display-rules/list"
import DocumentDesignerBasic from "./document-designer/basic"
import DocumentDesignerExportError from "./document-designer/export-error"
import DocumentDesignerLabel from "./document-designer/label"
import DocumentDesignerOrdersError from "./document-designer/orders-error"
import EditorLayoutStorefront from "./editor-layout/storefront"
import EmailEditorBasic from "./email-editor/basic"
import EmailEditorEmpty from "./email-editor/empty"
import EmailEditorErrors from "./email-editor/errors"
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
import TemplateEditorEmail from "./template-editor/email"
import TemplateEditorProblems from "./template-editor/problems"
import TemplateEditorSms from "./template-editor/sms"
import VersionHistoryBasic from "./version-history/basic"
import VersionHistoryLoading from "./version-history/loading"
import VersionHistoryRestoreError from "./version-history/restore-error"
import VersionHistorySingle from "./version-history/single"

export const appBuilderDemos = {
  "campaign-popup/checks": CampaignPopupChecks,
  "campaign-popup/layouts": CampaignPopupLayouts,
  "campaign-popup/templates": CampaignPopupTemplates,
  "campaign-studio/basic": CampaignStudioBasic,
  "campaign-studio/errors": CampaignStudioErrors,
  "campaign-studio/templates": CampaignStudioTemplates,
  "display-rules/basic": DisplayRulesBasic,
  "display-rules/list": DisplayRulesList,
  "document-designer/basic": DocumentDesignerBasic,
  "document-designer/export-error": DocumentDesignerExportError,
  "document-designer/label": DocumentDesignerLabel,
  "document-designer/orders-error": DocumentDesignerOrdersError,
  "editor-layout/storefront": EditorLayoutStorefront,
  "email-editor/basic": EmailEditorBasic,
  "email-editor/empty": EmailEditorEmpty,
  "email-editor/errors": EmailEditorErrors,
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
  "template-editor/email": TemplateEditorEmail,
  "template-editor/problems": TemplateEditorProblems,
  "template-editor/sms": TemplateEditorSms,
  "version-history/basic": VersionHistoryBasic,
  "version-history/loading": VersionHistoryLoading,
  "version-history/restore-error": VersionHistoryRestoreError,
  "version-history/single": VersionHistorySingle,
} satisfies Record<string, () => React.ReactNode>
