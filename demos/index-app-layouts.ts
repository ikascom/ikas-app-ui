import type * as React from "react"

import SplitLayoutEmpty from "./split-layout/empty"
import SplitLayoutLoading from "./split-layout/loading"
import SplitLayoutQuestions from "./split-layout/questions"
import StepsBars from "./steps/bars"

export const appLayoutDemos = {
  "split-layout/empty": SplitLayoutEmpty,
  "split-layout/loading": SplitLayoutLoading,
  "split-layout/questions": SplitLayoutQuestions,
  "steps/bars": StepsBars,
} satisfies Record<string, () => React.ReactNode>
