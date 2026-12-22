import type * as React from "react"

import MediaThumbList from "./media-thumb/list"
import MediaThumbSizes from "./media-thumb/sizes"
import SliderFields from "./slider/fields"
import SliderMarks from "./slider/marks"
import SliderRange from "./slider/range"

export const appBasicsDemos = {
  "media-thumb/list": MediaThumbList,
  "media-thumb/sizes": MediaThumbSizes,
  "slider/fields": SliderFields,
  "slider/marks": SliderMarks,
  "slider/range": SliderRange,
} satisfies Record<string, () => React.ReactNode>
