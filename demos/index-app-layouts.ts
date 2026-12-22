import type * as React from "react"

import BoardLayoutBusy from "./board-layout/busy"
import BoardLayoutCalm from "./board-layout/calm"
import BoardLayoutLoading from "./board-layout/loading"
import BoardLayoutMoveError from "./board-layout/move-error"
import EditorLayoutAnnouncement from "./editor-layout/announcement"
import EditorLayoutCartGoal from "./editor-layout/cart-goal"
import GalleryLayoutLoading from "./gallery-layout/loading"
import GalleryLayoutOpening from "./gallery-layout/opening"
import GalleryLayoutWidgets from "./gallery-layout/widgets"
import ReportLayoutRequestError from "./report-layout/request-error"
import ReportLayoutSales from "./report-layout/sales"
import SettingsLayoutLoading from "./settings-layout/loading"
import SettingsLayoutPageScroll from "./settings-layout/page-scroll"
import SettingsLayoutReminders from "./settings-layout/reminders"
import SplitLayoutEmpty from "./split-layout/empty"
import SplitLayoutLoading from "./split-layout/loading"
import SplitLayoutQuestions from "./split-layout/questions"
import StepsBars from "./steps/bars"
import WidgetSketchBlank from "./widget-sketch/blank"
import WidgetSketchParts from "./widget-sketch/parts"
import WidgetSketchSurfaces from "./widget-sketch/surfaces"
import WizardLayoutNextError from "./wizard-layout/next-error"
import WizardLayoutPriceImport from "./wizard-layout/price-import"

export const appLayoutDemos = {
  "board-layout/busy": BoardLayoutBusy,
  "board-layout/calm": BoardLayoutCalm,
  "board-layout/loading": BoardLayoutLoading,
  "board-layout/move-error": BoardLayoutMoveError,
  "editor-layout/announcement": EditorLayoutAnnouncement,
  "editor-layout/cart-goal": EditorLayoutCartGoal,
  "gallery-layout/loading": GalleryLayoutLoading,
  "gallery-layout/opening": GalleryLayoutOpening,
  "gallery-layout/widgets": GalleryLayoutWidgets,
  "report-layout/request-error": ReportLayoutRequestError,
  "report-layout/sales": ReportLayoutSales,
  "settings-layout/loading": SettingsLayoutLoading,
  "settings-layout/page-scroll": SettingsLayoutPageScroll,
  "settings-layout/reminders": SettingsLayoutReminders,
  "split-layout/empty": SplitLayoutEmpty,
  "split-layout/loading": SplitLayoutLoading,
  "split-layout/questions": SplitLayoutQuestions,
  "steps/bars": StepsBars,
  "widget-sketch/blank": WidgetSketchBlank,
  "widget-sketch/parts": WidgetSketchParts,
  "widget-sketch/surfaces": WidgetSketchSurfaces,
  "wizard-layout/next-error": WizardLayoutNextError,
  "wizard-layout/price-import": WizardLayoutPriceImport,
} satisfies Record<string, () => React.ReactNode>
