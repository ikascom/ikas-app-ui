import { expect, it } from "vitest"
import { Button } from "@/components/ui/button"

// The RSC serializer rejects function props on host elements, even on a static loading screen.
it.each([false, true])("does not create event handlers for server markup (loading=%s)", (loading) => {
  const element = Button({ loading, children: "Kaydet" })
  expect(element.type).toBe("button")
  expect(Object.values(element.props).filter((value) => typeof value === "function")).toEqual([])
})
