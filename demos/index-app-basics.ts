import type * as React from "react"

import MediaThumbList from "./media-thumb/list"
import MediaThumbSizes from "./media-thumb/sizes"

export const appBasicsDemos = {
  "media-thumb/list": MediaThumbList,
  "media-thumb/sizes": MediaThumbSizes,
} satisfies Record<string, () => React.ReactNode>
