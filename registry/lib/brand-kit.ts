import { normalizeHex } from "@/lib/store-color"

/** The look of the store. Colors are hex strings. */
export type BrandKit = {
  /** Buttons and highlights. */
  accent: string
  background: string
  text: string
  /** `value` of one of the font options. */
  font: string
  /** Corner radius in pixels. */
  radius: number
}

export type BrandFont = {
  value: string
  label: string
  /** CSS font-family with a fallback, e.g. "Georgia, serif". Your app loads the font itself. */
  family: string
}

/** Hex values in one spelling; anything unusable, or a font that is not offered, counts as not given. */
export function cleanBrandKit(kit: Partial<BrandKit>, fonts: BrandFont[]): Partial<BrandKit> {
  const color = (value?: string) => (value && normalizeHex(value)) || undefined
  return {
    accent: color(kit.accent),
    background: color(kit.background),
    text: color(kit.text),
    font: fonts.some((font) => font.value === kit.font) ? kit.font : undefined,
    radius: typeof kit.radius === "number" && Number.isFinite(kit.radius) ? kit.radius : undefined,
  }
}

type BrandKitSources = {
  /** What was read from the store's theme. */
  store: Partial<BrandKit>
  /** What the merchant changed, as `BrandImport` hands it to you. */
  changes?: Partial<BrandKit>
  /** Used for what the store did not give. */
  defaults?: Partial<BrandKit>
  /** The fonts you offer. A saved font that is no longer among them gives way to the store's. */
  fonts: BrandFont[]
}

/** The look to use: the merchant's changes, then the store, then your defaults. The same answer `BrandImport` previews. */
export function resolveBrandKit({ store, changes = {}, defaults = {}, fonts }: BrandKitSources): BrandKit {
  const [own, theme, spare] = [changes, store, defaults].map((kit) => cleanBrandKit(kit, fonts))
  return {
    accent: own.accent ?? theme.accent ?? spare.accent ?? normalizeHex("black") ?? "black",
    background: own.background ?? theme.background ?? spare.background ?? normalizeHex("white") ?? "white",
    text: own.text ?? theme.text ?? spare.text ?? normalizeHex("black") ?? "black",
    font: own.font ?? theme.font ?? spare.font ?? fonts[0]?.value ?? "",
    radius: own.radius ?? theme.radius ?? spare.radius ?? 6,
  }
}
