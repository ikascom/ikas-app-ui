"use client"

import * as React from "react"
import { CircleAlertIcon, EyeIcon, EyeOffIcon, PlugIcon, RefreshCwIcon } from "lucide-react"

import { cn } from "@/lib/utils"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { Field, FieldDescription, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { InputGroup, InputGroupAddon, InputGroupButton, InputGroupInput } from "@/components/ui/input-group"
import { Skeleton } from "@/components/ui/skeleton"
import { ConfirmButton } from "@/components/ikas/confirm-button"
import { DescriptionList } from "@/components/ikas/description-list"

type ConnectionField = {
  id: string
  label: string
  /** Hidden while typing and masked once connected. */
  secret?: boolean
  /** Where the merchant finds this value. */
  hint?: React.ReactNode
}

type Connection = {
  /** The account the service answered with, so the merchant sees it is the right one. */
  account: string
  /** When it last worked, ready to read: "2 saat önce sınandı". */
  checkedAt?: string
  /** Saved values by field id. For a secret send only its last 4 characters to the browser. */
  values: Record<string, string>
  /** Set when the service stopped answering since then: why, in the merchant's words. */
  error?: string
}

type ConnectionCardLabels = {
  connected: string
  disconnected: string
  failing: string
  connect: string
  test: string
  disconnect: string
  confirmDisconnect: string
  showValue: (label: string) => string
  hideValue: (label: string) => string
  /** Read by screen readers after each action. */
  connectedNotice: string
  testedNotice: string
  disconnectedNotice: string
  /** Shown when a check rejects without a message. */
  error: string
}

const defaultLabels: ConnectionCardLabels = {
  connected: "Bağlı",
  disconnected: "Bağlı değil",
  failing: "Yanıt vermiyor",
  connect: "Sına ve bağla",
  test: "Bağlantıyı sına",
  disconnect: "Bağlantıyı kes",
  confirmDisconnect: "Bağlantı kesilsin mi?",
  showValue: (label) => `${label} göster`,
  hideValue: (label) => `${label} gizle`,
  connectedNotice: "Bağlantı kuruldu",
  testedNotice: "Bağlantı çalışıyor",
  disconnectedNotice: "Bağlantı kesildi",
  error: "İşlem tamamlanamadı. Biraz sonra yeniden deneyin.",
}

type ConnectionCardProps = Omit<React.ComponentProps<"div">, "children"> & {
  /** Name of the service: "SMS hizmeti". */
  name: string
  /** What it is for. Gives way to the account name once connected. */
  description: string
  icon: React.ReactNode
  /** What the service asks for. All of them are required. */
  fields: ConnectionField[]
  /** Set while connected; without it the card asks for the fields. */
  connection?: Connection | null
  /** The saved connection is still being read: neither the form nor a status shows yet. */
  loading?: boolean
  /** Tries the values against the service and saves them only if it answers. Reject with an Error to say why not. */
  onConnect: (values: Record<string, string>) => Promise<unknown>
  /** Runs the same check with the saved values. Reject with an Error to say what failed. */
  onTest: () => Promise<unknown>
  /** Removes the saved values. */
  onDisconnect: () => Promise<unknown> | void
  /** Replaces the built-in texts. */
  labels?: Partial<ConnectionCardLabels>
}

type Action = "connect" | "test" | "disconnect"

const mask = (value = "") => `••••••${value.slice(-4)}`

/** Credentials for an outside service: tested before they are saved, so "connected" always means "works". */
function ConnectionCard({
  name,
  description,
  icon,
  fields,
  connection,
  loading = false,
  onConnect,
  onTest,
  onDisconnect,
  labels,
  className,
  ...props
}: ConnectionCardProps) {
  const text = { ...defaultLabels, ...labels }
  const id = React.useId()
  const [values, setValues] = React.useState<Record<string, string>>({})
  const [shown, setShown] = React.useState<string[]>([])
  const [busy, setBusy] = React.useState<Action | null>(null)
  const [failure, setFailure] = React.useState<{ action: Action; message: string } | null>(null)
  const [notice, setNotice] = React.useState("")
  const running = React.useRef(false)
  const alive = React.useRef(true)
  const head = React.useRef<HTMLDivElement>(null)
  /** Connecting and disconnecting replace the part that had focus; it goes to the new status instead. */
  const moveFocus = React.useRef(false)
  const connected = Boolean(connection)
  const complete = fields.every((field) => values[field.id]?.trim())
  const error = failure?.message ?? connection?.error
  const failing = connected && (failure ? failure.action === "test" : Boolean(connection?.error))

  React.useEffect(() => {
    alive.current = true
    return () => {
      alive.current = false
    }
  }, [])

  React.useEffect(() => {
    if (!moveFocus.current) return
    moveFocus.current = false
    head.current?.focus({ preventScroll: true })
  }, [connected])

  async function run(action: Action, work: () => Promise<unknown> | void) {
    if (running.current) return
    running.current = true
    moveFocus.current = action !== "test"
    setBusy(action)
    setFailure(null)
    setNotice("")
    try {
      await work()
      if (!alive.current) return
      setValues({})
      setShown([])
      setNotice(action === "connect" ? text.connectedNotice : action === "test" ? text.testedNotice : text.disconnectedNotice)
    } catch (reason) {
      moveFocus.current = false
      if (alive.current) setFailure({ action, message: (reason instanceof Error && reason.message) || text.error })
    } finally {
      running.current = false
      if (alive.current) setBusy(null)
    }
  }

  const errorLine = error && (
    <p id={`${id}-error`} role="alert" className="flex items-start gap-1.5 text-[13px] text-danger-subtle-foreground">
      <CircleAlertIcon aria-hidden className="mt-0.5 size-3.5 shrink-0" />
      <span className="min-w-0 [overflow-wrap:anywhere]">{error}</span>
    </p>
  )

  return (
    <Card data-slot="connection-card" role="group" aria-labelledby={`${id}-name`} aria-busy={loading || undefined} className={cn("gap-0 py-0", className)} {...props}>
      <div ref={head} tabIndex={-1} className="flex items-start gap-3 rounded-t-xl p-4 outline-none focus-visible:ring-3 focus-visible:ring-ring/30 focus-visible:ring-inset">
        <span aria-hidden className="flex size-9 shrink-0 items-center justify-center rounded-lg border bg-muted text-icon [&_svg]:size-4">
          {icon}
        </span>
        <div className="flex min-w-0 flex-1 flex-col gap-0.5">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm font-medium">
            <h3 id={`${id}-name`}>{name}</h3>
            <Skeleton loading={loading}>
              <Badge status={connected ? (failing ? "danger" : "success") : "neutral"} dot>
                {connected ? (failing ? text.failing : text.connected) : text.disconnected}
              </Badge>
            </Skeleton>
          </div>
          <p className="text-[13px] text-muted-foreground">
            {connection && !loading ? [connection.account, connection.checkedAt].filter(Boolean).join(" · ") : description}
          </p>
        </div>
      </div>

      {loading ? (
        <div className="flex flex-col gap-4 border-t p-4">
          <DescriptionList items={fields.map((field) => ({ key: field.id, label: field.label, value: <Skeleton className="h-5 w-28" /> }))} />
        </div>
      ) : connection ? (
        <div className="flex flex-col gap-4 border-t p-4">
          <DescriptionList
            items={fields.map((field) => ({
              key: field.id,
              label: field.label,
              value: <span className="font-mono text-[13px]">{field.secret ? mask(connection.values[field.id]) : connection.values[field.id]}</span>,
            }))}
          />
          {errorLine}
          <div className="flex flex-wrap justify-between gap-2">
            <ConfirmButton
              type="button"
              variant="ghost"
              color="red"
              size="sm"
              confirmLabel={text.confirmDisconnect}
              loading={busy === "disconnect"}
              disabled={busy !== null && busy !== "disconnect"}
              onConfirm={() => void run("disconnect", onDisconnect)}
            >
              {text.disconnect}
            </ConfirmButton>
            <Button type="button" variant="outline" size="sm" loading={busy === "test"} disabled={busy === "disconnect"} onClick={() => void run("test", onTest)}>
              <RefreshCwIcon data-icon="inline-start" data-anim="spin" />
              {text.test}
            </Button>
          </div>
        </div>
      ) : (
        <form
          autoComplete="off"
          className="flex flex-col gap-4 border-t p-4"
          onSubmit={(event) => {
            event.preventDefault()
            // The card may sit in a page that is a form itself (a portal keeps React's bubbling).
            event.stopPropagation()
            if (complete) void run("connect", () => onConnect(Object.fromEntries(fields.map((field) => [field.id, (values[field.id] ?? "").trim()]))))
          }}
        >
          {fields.map((field) => {
            const visible = shown.includes(field.id)
            const control = {
              id: `${id}-${field.id}`,
              value: values[field.id] ?? "",
              // "off" alone still lets browsers offer the merchant's own saved password.
              autoComplete: field.secret ? "new-password" : "off",
              spellCheck: false,
              readOnly: busy !== null,
              "aria-invalid": (failure && field.secret) || undefined,
              "aria-describedby": [field.hint && `${id}-${field.id}-hint`, failure && field.secret && `${id}-error`].filter(Boolean).join(" ") || undefined,
              onChange: (event: React.ChangeEvent<HTMLInputElement>) => setValues({ ...values, [field.id]: event.target.value }),
            }
            return (
              <Field key={field.id}>
                <FieldLabel htmlFor={control.id}>{field.label}</FieldLabel>
                {field.secret ? (
                  <InputGroup>
                    <InputGroupInput {...control} type={visible ? "text" : "password"} className="font-mono" />
                    <InputGroupAddon align="inline-end">
                      <InputGroupButton
                        size="icon-xs"
                        aria-label={visible ? text.hideValue(field.label) : text.showValue(field.label)}
                        onClick={() => setShown(visible ? shown.filter((other) => other !== field.id) : [...shown, field.id])}
                      >
                        {visible ? <EyeOffIcon /> : <EyeIcon />}
                      </InputGroupButton>
                    </InputGroupAddon>
                  </InputGroup>
                ) : (
                  <Input {...control} />
                )}
                {field.hint && (
                  <FieldDescription id={`${id}-${field.id}-hint`} className="text-[13px]">
                    {field.hint}
                  </FieldDescription>
                )}
              </Field>
            )
          })}
          {errorLine}
          <Button type="submit" className="self-end" disabled={!complete} loading={busy === "connect"}>
            <PlugIcon data-icon="inline-start" />
            {text.connect}
          </Button>
        </form>
      )}
      <span role="status" className="sr-only">
        {notice}
      </span>
    </Card>
  )
}

export { ConnectionCard, type Connection, type ConnectionCardLabels, type ConnectionCardProps, type ConnectionField }
