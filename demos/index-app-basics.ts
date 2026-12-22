import type * as React from "react"

import MediaThumbList from "./media-thumb/list"
import MediaThumbSizes from "./media-thumb/sizes"
import ResourcePickerField from "./resource-picker/field"
import ResourcePickerPanel from "./resource-picker/panel"
import ResourcePickerServerSearch from "./resource-picker/server-search"
import ResourcePickerStates from "./resource-picker/states"
import SliderFields from "./slider/fields"
import SliderMarks from "./slider/marks"
import SliderRange from "./slider/range"

export const appBasicsDemos = {
  "media-thumb/list": MediaThumbList,
  "media-thumb/sizes": MediaThumbSizes,
  "resource-picker/field": ResourcePickerField,
  "resource-picker/panel": ResourcePickerPanel,
  "resource-picker/server-search": ResourcePickerServerSearch,
  "resource-picker/states": ResourcePickerStates,
  "slider/fields": SliderFields,
  "slider/marks": SliderMarks,
  "slider/range": SliderRange,
} satisfies Record<string, () => React.ReactNode>
