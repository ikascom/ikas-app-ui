import type * as React from "react"

import EditorLayoutStorefront from "./editor-layout/storefront"
import FlowCanvasBasic from "./flow-canvas/basic"
import FlowCanvasEmpty from "./flow-canvas/empty"
import FlowCanvasLoading from "./flow-canvas/loading"
import FlowCanvasProblems from "./flow-canvas/problems"
import RuleBuilderBasic from "./rule-builder/basic"
import RuleBuilderExplain from "./rule-builder/explain"
import RuleBuilderProblems from "./rule-builder/problems"
import RunHistoryBasic from "./run-history/basic"
import RunHistoryError from "./run-history/error"
import RunHistoryLoadMore from "./run-history/load-more"

export const appBuilderDemos = {
  "editor-layout/storefront": EditorLayoutStorefront,
  "flow-canvas/basic": FlowCanvasBasic,
  "flow-canvas/empty": FlowCanvasEmpty,
  "flow-canvas/loading": FlowCanvasLoading,
  "flow-canvas/problems": FlowCanvasProblems,
  "rule-builder/basic": RuleBuilderBasic,
  "rule-builder/explain": RuleBuilderExplain,
  "rule-builder/problems": RuleBuilderProblems,
  "run-history/basic": RunHistoryBasic,
  "run-history/error": RunHistoryError,
  "run-history/load-more": RunHistoryLoadMore,
} satisfies Record<string, () => React.ReactNode>
