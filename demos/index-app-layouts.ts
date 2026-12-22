import type * as React from "react"

import BoardLayoutBusy from "./board-layout/busy"
import BoardLayoutCalm from "./board-layout/calm"
import BoardLayoutLoading from "./board-layout/loading"
import BoardLayoutMoveError from "./board-layout/move-error"
import SplitLayoutEmpty from "./split-layout/empty"
import SplitLayoutLoading from "./split-layout/loading"
import SplitLayoutQuestions from "./split-layout/questions"
import StepsBars from "./steps/bars"

export const appLayoutDemos = {
  "board-layout/busy": BoardLayoutBusy,
  "board-layout/calm": BoardLayoutCalm,
  "board-layout/loading": BoardLayoutLoading,
  "board-layout/move-error": BoardLayoutMoveError,
  "split-layout/empty": SplitLayoutEmpty,
  "split-layout/loading": SplitLayoutLoading,
  "split-layout/questions": SplitLayoutQuestions,
  "steps/bars": StepsBars,
} satisfies Record<string, () => React.ReactNode>
