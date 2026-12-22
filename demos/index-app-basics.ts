import type * as React from "react"

import ActivityTimelineBasic from "./activity-timeline/basic"
import ActivityTimelineEmpty from "./activity-timeline/empty"
import ActivityTimelineError from "./activity-timeline/error"
import ActivityTimelineLoadMore from "./activity-timeline/load-more"
import ChangeReviewPartialFailure from "./change-review/partial-failure"
import ChangeReviewPrices from "./change-review/prices"
import ChangeReviewRequestError from "./change-review/request-error"
import ChangeReviewTexts from "./change-review/texts"
import ConfirmMorphInDialog from "./confirm-morph/in-dialog"
import ConfirmMorphPublish from "./confirm-morph/publish"
import ConfirmMorphRules from "./confirm-morph/rules"
import ConnectionCardBasic from "./connection-card/basic"
import ConnectionCardFailing from "./connection-card/failing"
import ConnectionCardLoading from "./connection-card/loading"
import FileUploadBasic from "./file-upload/basic"
import FileUploadFailed from "./file-upload/failed"
import FileUploadInvalid from "./file-upload/invalid"
import FileUploadProgress from "./file-upload/progress"
import HoldButtonBasic from "./hold-button/basic"
import HoldButtonError from "./hold-button/error"
import MediaThumbList from "./media-thumb/list"
import MediaThumbSizes from "./media-thumb/sizes"
import ResourcePickerField from "./resource-picker/field"
import ResourcePickerPanel from "./resource-picker/panel"
import ResourcePickerServerSearch from "./resource-picker/server-search"
import ResourcePickerStates from "./resource-picker/states"
import ScheduleFieldBasic from "./schedule-field/basic"
import ScheduleFieldInvalid from "./schedule-field/invalid"
import ScheduleFieldOpenEnded from "./schedule-field/open-ended"
import SlideButtonBasic from "./slide-button/basic"
import SlideButtonDisabled from "./slide-button/disabled"
import SlideButtonGoLive from "./slide-button/go-live"
import SlideButtonVariants from "./slide-button/variants"
import SliderFields from "./slider/fields"
import SliderMarks from "./slider/marks"
import SliderRange from "./slider/range"
import VariableFieldBasic from "./variable-field/basic"
import VariableFieldPreview from "./variable-field/preview"
import VariableFieldUnknown from "./variable-field/unknown"
import WeeklyHoursBasic from "./weekly-hours/basic"
import WeeklyHoursClosed from "./weekly-hours/closed"
import WeeklyHoursConflict from "./weekly-hours/conflict"

export const appBasicsDemos = {
  "activity-timeline/basic": ActivityTimelineBasic,
  "activity-timeline/empty": ActivityTimelineEmpty,
  "activity-timeline/error": ActivityTimelineError,
  "activity-timeline/load-more": ActivityTimelineLoadMore,
  "change-review/partial-failure": ChangeReviewPartialFailure,
  "change-review/prices": ChangeReviewPrices,
  "change-review/request-error": ChangeReviewRequestError,
  "change-review/texts": ChangeReviewTexts,
  "confirm-morph/in-dialog": ConfirmMorphInDialog,
  "confirm-morph/publish": ConfirmMorphPublish,
  "confirm-morph/rules": ConfirmMorphRules,
  "connection-card/basic": ConnectionCardBasic,
  "connection-card/failing": ConnectionCardFailing,
  "connection-card/loading": ConnectionCardLoading,
  "file-upload/basic": FileUploadBasic,
  "file-upload/failed": FileUploadFailed,
  "file-upload/invalid": FileUploadInvalid,
  "file-upload/progress": FileUploadProgress,
  "hold-button/basic": HoldButtonBasic,
  "hold-button/error": HoldButtonError,
  "media-thumb/list": MediaThumbList,
  "media-thumb/sizes": MediaThumbSizes,
  "resource-picker/field": ResourcePickerField,
  "resource-picker/panel": ResourcePickerPanel,
  "resource-picker/server-search": ResourcePickerServerSearch,
  "resource-picker/states": ResourcePickerStates,
  "schedule-field/basic": ScheduleFieldBasic,
  "schedule-field/invalid": ScheduleFieldInvalid,
  "schedule-field/open-ended": ScheduleFieldOpenEnded,
  "slide-button/basic": SlideButtonBasic,
  "slide-button/disabled": SlideButtonDisabled,
  "slide-button/go-live": SlideButtonGoLive,
  "slide-button/variants": SlideButtonVariants,
  "slider/fields": SliderFields,
  "slider/marks": SliderMarks,
  "slider/range": SliderRange,
  "variable-field/basic": VariableFieldBasic,
  "variable-field/preview": VariableFieldPreview,
  "variable-field/unknown": VariableFieldUnknown,
  "weekly-hours/basic": WeeklyHoursBasic,
  "weekly-hours/closed": WeeklyHoursClosed,
  "weekly-hours/conflict": WeeklyHoursConflict,
} satisfies Record<string, () => React.ReactNode>
