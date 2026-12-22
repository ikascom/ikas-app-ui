/**
 * Color helpers for colors the merchant picked or the store's theme uses. Those are data, not
 * design tokens: they arrive as hex strings and may be missing, short or mistyped.
 */

const parse = (color: string) => {
  const text = color.trim().toLowerCase()
  if (text === "white") return [255, 255, 255]
  if (text === "black") return [0, 0, 0]
  const digits = /^#?([0-9a-f]{3,4}|[0-9a-f]{6}|[0-9a-f]{8})$/.exec(text)?.[1]
  if (!digits) return null
  const full = digits.length <= 4 ? digits.replace(/./g, "$&$&") : digits
  return [0, 2, 4].map((at) => parseInt(full.slice(at, at + 2), 16))
}

const write = (channels: number[]) => "#" + channels.map((channel) => Math.round(channel).toString(16).padStart(2, "0")).join("")

/**
 * The color as "#rrggbb" in lowercase, or null when it cannot be read. Takes 3, 4, 6 and 8 digit hex
 * with or without "#", plus "white" and "black". Opacity is dropped.
 */
export function normalizeHex(color: string) {
  const channels = parse(color)
  return channels && write(channels)
}

const luminance = (channels: number[]) => {
  const [r, g, b] = channels.map((channel) => {
    const value = channel / 255
    return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4
  })
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}

/** WCAG contrast of two colors, 1 to 21. Text needs at least 4.5. Null when either cannot be read. */
export function contrastRatio(a: string, b: string) {
  const [first, second] = [parse(a), parse(b)]
  if (!first || !second) return null
  const [one, two] = [luminance(first), luminance(second)]
  return (Math.max(one, two) + 0.05) / (Math.min(one, two) + 0.05)
}

/** The text color that reads better on `color`. Always reaches 4.5. An unreadable color counts as light. */
export function inkOn(color: string): "white" | "black" {
  return (contrastRatio(color, "white") ?? 1) > (contrastRatio(color, "black") ?? 21) ? "white" : "black"
}

/** `from` with `share` (0 to 1) of `to` mixed in, as "#rrggbb". When one cannot be read the other is returned. */
export function mixColors(from: string, to: string, share: number) {
  const [start, end] = [parse(from), parse(to)]
  if (!start || !end) return start ? write(start) : end ? write(end) : from
  const part = Math.min(1, Math.max(0, share))
  return write(start.map((channel, index) => channel * (1 - part) + end[index] * part))
}

/** The closest shade of `color` that reaches `ratio` on `ground`: lighter or darker, same hue. */
export function readableOn(color: string, ground: string, ratio = 4.5) {
  const ink = inkOn(ground)
  for (let step = 0; step < 25; step++) {
    const shade = mixColors(color, ink, step / 25)
    if ((contrastRatio(shade, ground) ?? ratio) >= ratio) return shade
  }
  return mixColors(ink, ink, 0)
}
