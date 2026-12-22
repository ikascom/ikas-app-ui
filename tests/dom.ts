import { afterEach, vi } from "vitest"
import { cleanup } from "@testing-library/react"

// jsdom has no layout engine. Use the narrow, non-animated editor and real React events.
vi.stubGlobal("CSS", { escape: (value: string) => value.replace(/[^a-zA-Z0-9_-]/g, "\\$&") })
vi.stubGlobal("ResizeObserver", class {
  observe() {}
  unobserve() {}
  disconnect() {}
})
vi.stubGlobal("matchMedia", (query: string) => ({
  matches: query.includes("reduced-motion"), addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {},
}))
HTMLElement.prototype.scrollIntoView = () => {}
afterEach(() => {
  cleanup()
  vi.restoreAllMocks()
  vi.useRealTimers()
})
