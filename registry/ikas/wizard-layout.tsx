"use client"

import * as React from "react"

import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader } from "@/components/ui/card"
import { Banner } from "@/components/ikas/banner"
import { Steps, type StepsItem } from "@/components/ikas/steps"

type WizardLayoutProps = Omit<React.ComponentProps<"div">, "title"> & {
  /** Up to five steps. Change a step's `note` from what it asks to what was chosen once it is done. */
  steps: StepsItem[]
  /** Index of the current step; `steps.length` when everything is done. */
  current: number
  /** Heading of the card: what to do in this step. */
  title: React.ReactNode
  description?: React.ReactNode
  /** Goes back to a finished step. Leave it out once there is no way back. */
  onStepSelect?: (index: number) => void
  /** Adds the back button. Leave it out on the first step. */
  onBack?: () => void
  /**
   * Adds the main button. Return a promise to do work before moving on: the button waits for it and a
   * rejection is shown above it, with the step and everything in it still in place. Leave it out when
   * the step has its own main button.
   */
  onNext?: () => unknown
  /** Says what comes next, e.g. "Sütunları eşle". */
  nextLabel?: string
  /** Something in the step is still missing. */
  nextDisabled?: boolean
  backLabel?: string
  /** Shown when `onNext` is rejected, together with the message of the `Error`. */
  errorTitle?: string
  /** Stands in for the message when the rejection has none. */
  errorDescription?: string
}

const isPromise = (value: unknown): value is PromiseLike<unknown> => typeof (value as PromiseLike<unknown> | null | undefined)?.then === "function"

/** One task over a few steps: progress on top, one card, back on the left and forward on the right. */
function WizardLayout({
  steps,
  current,
  title,
  description,
  onStepSelect,
  onBack,
  onNext,
  nextLabel = "Devam et",
  nextDisabled = false,
  backLabel = "Geri",
  errorTitle = "Tamamlanamadı",
  errorDescription = "Bağlantınızı kontrol edip tekrar deneyin.",
  className,
  children,
  ...props
}: WizardLayoutProps) {
  const root = React.useRef<HTMLDivElement>(null)
  const heading = React.useRef<HTMLHeadingElement>(null)
  const shown = React.useRef(current)
  const busy = React.useRef(false)
  const [running, setRunning] = React.useState(false)
  /** Kept with its step, so it is gone as soon as another one opens. */
  const [failure, setFailure] = React.useState<{ step: number; message: string } | null>(null)
  if (failure && failure.step !== current) setFailure(null)
  const failed = failure?.step === current && !running

  // A new step starts from its heading, for keyboard and screen reader users as well. Only a real change
  // moves the focus: a mount must not, also when effects run twice in development.
  React.useEffect(() => {
    if (shown.current === current) return
    shown.current = current
    heading.current?.focus({ preventScroll: true })
    // After a long step the page is still scrolled down to its buttons.
    if (root.current && root.current.getBoundingClientRect().top < 0) root.current.scrollIntoView({ block: "start" })
  }, [current])

  async function next() {
    if (busy.current) return
    busy.current = true
    setFailure(null)
    try {
      const result = onNext?.()
      if (isPromise(result)) {
        setRunning(true)
        await result
      }
    } catch (reason) {
      setFailure({ step: current, message: (reason instanceof Error && reason.message) || errorDescription })
    }
    busy.current = false
    setRunning(false)
  }

  return (
    <div ref={root} data-slot="wizard-layout" className={cn("flex w-full scroll-mt-4 flex-col gap-6", className)} {...props}>
      <Steps
        orientation="bars"
        steps={failed ? steps.map((step, index) => (index === current ? { ...step, error: step.error ?? errorTitle } : step)) : steps}
        current={current}
        onStepSelect={running ? undefined : onStepSelect}
      />
      <Card aria-busy={running || undefined}>
        <CardHeader>
          <h2 ref={heading} tabIndex={-1} className="font-heading text-[15px] leading-snug font-semibold outline-none">
            {title}
          </h2>
          {description && <CardDescription>{description}</CardDescription>}
        </CardHeader>
        {/* Keyed, so a field of one step never carries over into the same place of the next. */}
        <CardContent key={steps[current]?.id ?? "done"}>{children}</CardContent>
      </Card>
      {failed && (
        <Banner status="danger" title={errorTitle}>
          {failure.message}
        </Banner>
      )}
      {(onBack || onNext) && (
        <div className="flex items-center justify-between gap-3">
          {onBack && (
            <Button type="button" variant="outline" disabled={running} onClick={onBack}>
              {backLabel}
            </Button>
          )}
          {onNext && (
            <Button type="button" className="ml-auto" disabled={nextDisabled} loading={running} onClick={next}>
              {nextLabel}
            </Button>
          )}
        </div>
      )}
    </div>
  )
}

export { WizardLayout, type WizardLayoutProps }
