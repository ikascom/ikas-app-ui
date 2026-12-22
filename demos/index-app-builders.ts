import type * as React from "react"

import EditorLayoutStorefront from "./editor-layout/storefront"

export const appBuilderDemos = {
  "editor-layout/storefront": EditorLayoutStorefront,
} satisfies Record<string, () => React.ReactNode>
