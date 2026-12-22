// @vitest-environment jsdom
import "./dom"
import { act, fireEvent, render, screen } from "@testing-library/react"
import { expect, it, vi } from "vitest"
import { Button } from "@/components/ui/button"
import { HoldButton } from "@/components/ikas/hold-button"
import { SlideButton } from "@/components/ikas/slide-button"
import { ConfirmMorph } from "@/components/ikas/confirm-morph"

const labels = { label: "Sil", consequence: "Silinecek", pendingLabel: "Bekle", doneLabel: "Bitti", question: "Emin misiniz?", confirmLabel: "Onayla" }

it.each([["HoldButton", HoldButton], ["SlideButton", SlideButton]] as const)("locks the open alternative confirmation in %s", (_, Control) => {
  const onConfirm = vi.fn(async () => {})
  const { rerender } = render(<Control {...labels} onConfirm={onConfirm} />)
  const trigger = screen.getByRole("button", { name: "Sil" })
  if (Control === HoldButton) {
    fireEvent.keyDown(trigger, { key: "Enter" })
    fireEvent.keyUp(trigger, { key: "Enter" })
  } else fireEvent.click(trigger, { detail: 0 })
  const action = screen.getByRole("alertdialog").querySelector<HTMLButtonElement>('[data-slot="alert-dialog-action"]')!
  rerender(<Control {...labels} disabled onConfirm={onConfirm} />)
  if (action.isConnected) {
    fireEvent.click(action)
    expect(action.disabled).toBe(true)
  }
  expect(onConfirm).not.toHaveBeenCalled()
})

it("locks ConfirmMorph when the form becomes invalid after asking", () => {
  const onConfirm = vi.fn(async () => {})
  const { rerender } = render(<ConfirmMorph {...labels} onConfirm={onConfirm} />)
  fireEvent.click(screen.getByText("Sil", { selector: "button" }))
  rerender(<ConfirmMorph {...labels} disabled onConfirm={onConfirm} />)
  fireEvent.click(screen.getByText("Onayla"))
  expect(onConfirm).not.toHaveBeenCalled()
})

it.each(["pending", "done", "after", "rejected"])("finishes a successful action exactly once when closing at %s", async (phase) => {
  vi.useFakeTimers()
  let finish!: () => void
  const onConfirm = () => new Promise<void>((resolve, reject) => {
    finish = () => phase === "rejected" ? reject(new Error("failed")) : resolve()
  })
  const done = vi.fn()
  const { unmount } = render(<ConfirmMorph {...labels} direct onConfirm={onConfirm} onDone={done} />)
  fireEvent.click(screen.getByText("Sil", { selector: "button" }))
  if (phase === "pending" || phase === "rejected") unmount()
  expect(done).not.toHaveBeenCalled()
  await act(async () => finish())
  if (phase === "done") unmount()
  await act(async () => { await vi.advanceTimersByTimeAsync(1500) })
  if (phase === "after") unmount()
  expect(done).toHaveBeenCalledTimes(phase === "rejected" ? 0 : 1)
})

it("blocks native form submission while loading and restores it afterwards", () => {
  const submit = vi.fn()
  const form = (loading: boolean) => (
    <form onSubmit={(event) => { event.preventDefault(); submit() }}>
      <Button type="submit" loading={loading}>Kaydet</Button>
    </form>
  )
  const { rerender } = render(form(true))
  fireEvent.click(screen.getByRole("button"))
  expect(submit).not.toHaveBeenCalled()
  rerender(form(false))
  fireEvent.click(screen.getByRole("button"))
  expect(submit).toHaveBeenCalledOnce()
})

it.each(["a", "button"] as const)("stops the slotted %s before its own click handler runs", (Child) => {
  const save = vi.fn()
  const button = (loading: boolean) => <Button asChild loading={loading}><Child href="#save" onClick={save}>Kaydet</Child></Button>
  const { rerender } = render(button(true))
  fireEvent.click(screen.getByText("Kaydet"), { detail: 0 })
  expect(save).not.toHaveBeenCalled()
  rerender(button(false))
  fireEvent.click(screen.getByText("Kaydet"))
  expect(save).toHaveBeenCalledOnce()
})

it("does not forward capture events to a busy child", () => {
  const child = vi.fn()
  render(<Button asChild loading><button onClickCapture={child}>Wait</button></Button>)
  fireEvent.click(screen.getByText("Wait"))
  expect(child).not.toHaveBeenCalled()
})

it("keeps native action focus and blocks repeat activation while loading", () => {
  const save = vi.fn()
  const { rerender } = render(<Button onClick={save}>Save</Button>)
  const button = screen.getByRole("button")
  button.focus()
  rerender(<Button loading onClick={save}>Save</Button>)
  fireEvent.click(button, { detail: 0 })
  expect((button as HTMLButtonElement).disabled).toBe(false)
  expect(document.activeElement).toBe(button)
  expect(save).not.toHaveBeenCalled()
})
