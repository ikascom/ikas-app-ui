// @vitest-environment jsdom
import "./dom"
import { fireEvent, render, screen, within } from "@testing-library/react"
import { expect, it, vi } from "vitest"
import { TooltipProvider } from "@/components/ui/tooltip"
import CampaignApp from "../archive/examples/campaign-app"

// Use the same countdown for a draft and a scheduled campaign. The fixture clock is
// January 8, the offer ends on January 10 and the planned launch is January 15.
vi.mock("@/demos/campaign-popup/_campaigns", async (importOriginal) => {
  const data = await importOriginal<typeof import("@/demos/campaign-popup/_campaigns")>()
  return {
    ...data,
    welcome: { ...data.weekend, name: "Immediate" },
    sale: { ...data.weekend, name: "Scheduled" },
  }
})

it.each([["Immediate", false], ["Scheduled", true]] as const)("checks countdown expiry at launch for %s", (name, blocked) => {
  vi.spyOn(window, "scrollTo").mockImplementation(() => {})
  render(<CampaignApp />, { wrapper: TooltipProvider })
  fireEvent.click(screen.getByLabelText(name + ": düzenle"))
  fireEvent.click(screen.getByText("Yayınla"))
  const dialog = within(screen.getByRole("dialog"))
  const confirm = dialog.getByRole("button", { name: blocked ? "Planla" : "Yayınla" })
  expect((confirm as HTMLButtonElement).disabled).toBe(blocked)
  expect(Boolean(dialog.queryByText("Geri sayımın bitiş zamanı geçmişte kaldı"))).toBe(blocked)
})
