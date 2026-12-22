// @vitest-environment jsdom
import "./dom"
import { act, fireEvent, render, screen } from "@testing-library/react"
import { expect, it, vi } from "vitest"
import { TooltipProvider } from "@/components/ui/tooltip"
import { EmailEditor } from "@/components/ikas/email-editor"
import { CampaignStudio } from "@/components/ikas/campaign-studio"
import { TierEditor } from "@/components/ikas/tier-editor"
import { RuleBuilder } from "@/components/ikas/rule-builder"
import { ScheduleField } from "@/components/ikas/schedule-field"
import { blankEmail } from "@/lib/email-content"
import { blankCampaign, type CampaignBlock } from "@/lib/campaign-content"
import { isValidTiers, tierProgress, type Tier } from "@/lib/cart-tiers"

const email = { ...blankEmail, subject: "Haber", blocks: [{ id: "a", kind: "text" as const, text: "Merhaba", size: 16 }] }

it("validates the latest email on retry and saves the corrected subject", async () => {
  const save = vi.fn(async () => {}).mockRejectedValueOnce(new Error("offline"))
  render(<EmailEditor sender="Test" address="Test" defaultValue={email} onSave={save} />, { wrapper: TooltipProvider })
  fireEvent.click(screen.getByText("Kaydet"))
  const retry = await screen.findByText("Tekrar dene")
  const subject = screen.getByLabelText("Konu")
  fireEvent.change(subject, { target: { value: "" } })
  expect(screen.getByText("Konu boş")).toBeDefined()
  await act(async () => { fireEvent.click(retry) })
  expect(save).toHaveBeenCalledOnce()
  fireEvent.change(subject, { target: { value: "Güncel" } })
  await act(async () => { fireEvent.click(screen.getByText("Tekrar dene")) })
  expect(save).toHaveBeenLastCalledWith(expect.objectContaining({ subject: "Güncel" }))
})

it.each(["email", "campaign"])("discards a late image after removing and replacing its block in %s", async (kind) => {
  let complete!: (url: string) => void
  const upload = vi.fn(() => new Promise<string>((resolve) => { complete = resolve }))
  let blocks: CampaignBlock[] = [
    { id: "oge-1", kind: "image", size: 120, text: "A", image: "a.png" },
    { id: "oge-2", kind: "image", size: 120, text: "B" },
  ]
  const props = { onImageUpload: upload, onValueChange: (value: { blocks: CampaignBlock[] }) => { blocks = value.blocks } }
  const { container } = render(kind === "email"
    ? <EmailEditor sender="Test" address="Test" defaultValue={{ ...email, blocks }} {...props} />
    : <CampaignStudio defaultValue={{ ...blankCampaign, blocks }} {...props} />, { wrapper: TooltipProvider })
  fireEvent.click(container.querySelector('[data-part="oge-2"]')!)
  if (kind === "campaign") fireEvent.click(screen.getByLabelText("Görseli seç"))
  fireEvent.change(document.querySelector('input[type=file]')!, { target: { files: [new File(["b"], "b.png", { type: "image/png" })] } })
  expect(upload).toHaveBeenCalledOnce()
  fireEvent.click(screen.getByLabelText("Kaldır"))
  if (kind === "email") {
    fireEvent.click(container.querySelector('[data-part="oge-1"]')!)
    fireEvent.click(screen.getByLabelText("Çoğalt"))
  } else {
    fireEvent.click(screen.getByText("Öğe ekle"))
    fireEvent.click(screen.getByText("Görsel"))
  }
  expect(blocks).toHaveLength(2)
  const replacement = blocks[1]
  await act(async () => complete("b.png"))
  expect(blocks[1]).toEqual(replacement)
  expect(blocks[1].id).not.toBe("oge-2")
})

it.each([["1,500.00", 1500], [".50", 0.5], ["1.2.3", 0], ["-10", 0]] as const)("reads %s consistently in both editors", (text, expected) => {
  let tiers: Tier[] = [{ id: "a", threshold: 100, reward: "percent", percent: 10 }]
  const { unmount, container } = render(<TierEditor value={tiers} onValueChange={(next) => { tiers = next }} />)
  fireEvent.change(container.querySelector('input[data-focus="threshold-a"]')!, { target: { value: text } })
  expect(tiers[0].threshold).toBe(expected)
  expect(isValidTiers(tiers)).toBe(expected > 0)
  expect(tierProgress(tiers, 10).earned).toHaveLength(expected === 0.5 ? 1 : 0)
  unmount()
  const change = vi.fn()
  render(<RuleBuilder fields={[{ id: "price", type: "number", label: "Fiyat" }]} value={{
    id: "group", kind: "group", join: "all", items: [{ id: "a", kind: "condition", field: "price", operator: "min", value: "100" }],
  }} onValueChange={change} />)
  fireEvent.change(screen.getByRole("textbox"), { target: { value: text } })
  expect(change.mock.lastCall?.[0].items[0].value).toBe(expected ? String(expected) : "")
})

it("forgets a failed save when switching to another email", async () => {
  const save = vi.fn(async () => { throw new Error("offline") })
  const { rerender } = render(<EmailEditor sender="Test" address="Test" value={email} onSave={save} />, { wrapper: TooltipProvider })
  fireEvent.click(screen.getByText("Kaydet"))
  await screen.findByText("Tekrar dene")
  rerender(<EmailEditor sender="Test" address="Test" value={{ ...email, name: "B" }} onSave={save} />)
  expect(screen.queryByText("Tekrar dene")).toBeNull()
})

it("marks a corrupt date invalid and lets the merchant clear it", () => {
  const change = vi.fn()
  const { container } = render(<ScheduleField value={{ start: new Date(NaN), end: null }} now={new Date(0)} onValueChange={change} />)
  expect(container.querySelector('[data-slot=schedule-field]')?.getAttribute("data-state")).toBe("invalid")
  fireEvent.click(screen.getByText("Yayınlayınca"))
  expect(change).toHaveBeenCalledWith({ start: null, end: null })
})
