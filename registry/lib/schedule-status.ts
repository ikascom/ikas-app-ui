/** When something is live. No React here: lists, the server job and the storefront script use the same answer as `ScheduleField`. */

import { format } from "date-fns"
import { tr } from "date-fns/locale"

export type Schedule = {
  /** `null`: goes live as soon as it is published. */
  start: Date | null
  /** `null`: runs until it is turned off. */
  end: Date | null
}

export type ScheduleState = "invalid" | "ended" | "scheduled" | "live"

type ScheduleTone = "danger" | "neutral" | "info" | "success"

/** Texts and badge colors of each state. */
export const scheduleStates: Record<ScheduleState, { label: string; status: ScheduleTone }> = {
  invalid: { label: "Geçersiz", status: "danger" },
  ended: { label: "Sona erdi", status: "neutral" },
  scheduled: { label: "Planlandı", status: "info" },
  live: { label: "Yayında", status: "success" },
}

/**
 * Where a schedule stands at `now`: `label` and `status` go straight into a `Badge` in lists, `state` is for your
 * own logic. Before publishing refuse both "invalid" and "ended".
 */
export function scheduleStatus({ start, end }: Schedule, now: Date): { state: ScheduleState; label: string; status: ScheduleTone } {
  const invalid = [start, end, now].some((date) => date !== null && !Number.isFinite(date.getTime()))
  const state: ScheduleState = invalid || (start && end && end <= start) ? "invalid" : end && end <= now ? "ended" : start && start > now ? "scheduled" : "live"
  return { state, ...scheduleStates[state] }
}

const DAY = 86_400_000

function duration(ms: number) {
  const total = Math.round(ms / 60_000)
  const days = Math.floor(total / 1440)
  const hours = Math.floor((total % 1440) / 60)
  // Next to days, minutes are noise.
  const minutes = days ? 0 : total % 60
  return [days && `${days} gün`, hours && `${hours} saat`, minutes && `${minutes} dakika`].filter(Boolean).join(" ")
}

/** A schedule as one sentence, for lists and confirmations. Uses the time zone of the machine it runs on. */
export function describeSchedule({ start, end }: Schedule, now: Date) {
  if (scheduleStatus({ start, end }, now).state === "invalid") return scheduleStates.invalid.label
  // The year is written only when the day and month alone could mean another year.
  const stamp = (date: Date) => format(date, Math.abs(date.getTime() - now.getTime()) < 300 * DAY ? "d MMMM HH:mm" : "d MMMM yyyy HH:mm", { locale: tr })
  const from = start ?? now
  const begins = start ? `${stamp(start)} ${start > now ? "başlar" : "başladı"}` : "Yayınladığınız an başlar"
  return end ? `${begins}, ${stamp(end)} ${end > now ? "biter" : "bitti"}. Toplam ${duration(end.getTime() - from.getTime())}.` : `${begins}, siz kapatana kadar sürer.`
}
