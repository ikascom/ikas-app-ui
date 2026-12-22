import type * as React from "react"

import EditorLayoutStorefront from "./editor-layout/storefront"
import RuleBuilderBasic from "./rule-builder/basic"
import RuleBuilderExplain from "./rule-builder/explain"
import RuleBuilderProblems from "./rule-builder/problems"

export const appBuilderDemos = {
  "editor-layout/storefront": EditorLayoutStorefront,
  "rule-builder/basic": RuleBuilderBasic,
  "rule-builder/explain": RuleBuilderExplain,
  "rule-builder/problems": RuleBuilderProblems,
} satisfies Record<string, () => React.ReactNode>
