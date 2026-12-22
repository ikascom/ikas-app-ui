#!/usr/bin/env node
/**
 * Generates registry.json from registry/. `shadcn build` then writes one JSON
 * per item to dist/r, which builders.ikas.com serves at /r/{name}.json.
 *
 *   registry/theme.css        -> @ikas/theme  (cssVars light/dark/theme + raw CSS)
 *   registry/lib/*.ts         -> @ikas/<name> (registry:lib)
 *   registry/ui/*.tsx         -> @ikas/<name> (registry:ui)
 *   registry/ikas/*.tsx       -> @ikas/<name> (registry:component, components/ikas)
 *   registry/hooks/*.ts       -> @ikas/<name> (registry:hook)
 *   registry/rules/ikas-ui.md -> @ikas/ui-rules (registry:file)
 *
 * Source files import each other through the aliases every shadcn project has
 * (@/components/ui, @/lib, @/hooks); tsconfig maps them onto registry/ here and
 * the shadcn CLI rewrites them to the consumer's aliases on install.
 *
 * Dependencies are inferred from imports, so the only thing to maintain by
 * hand is the metadata map below (title, description and categories per item;
 * the build fails if an item is missing from it).
 */
import fs from "node:fs"
import path from "node:path"

const root = path.resolve(import.meta.dirname, "..")
const read = (p) => fs.readFileSync(path.join(root, p), "utf8")
const NAMESPACE = "@ikas"
const DOCS = "https://builders.ikas.com/tr/docs/app-development/ui-kit"

/** Builders has a page per pattern; items without one point at the overview. */
const docsPages = new Set(
  fs.existsSync(path.join(root, "registry/ikas"))
    ? fs.readdirSync(path.join(root, "registry/ikas")).map((f) => f.replace(/\.\w+$/, ""))
    : []
)
for (const name of ["accordion", "alert-dialog", "badge", "breadcrumb", "button", "button-group", "calendar", "card", "combobox", "drawer", "questionnaire", "sheet", "slider", "wheel-picker"])
  docsPages.add(name)
/** Items documented on a page with another path. */
const docsPaths = {
  sonner: "components/toast",
  "island-toast": "components/toast",
  "use-delayed-loading": "components/primitives",
  status: "tokens",
  "store-format": "tokens",
  "schedule-status": "components/schedule-field",
  "brand-kit": "components/brand-import",
  "flow-logic": "components/flow-canvas",
  "rule-logic": "components/rule-builder",
  "document-file-names": "components/document-designer",
  "sms-length": "components/template-editor",
  "form-answers": "components/form-builder",
  "email-content": "components/email-editor",
  "campaign-content": "components/campaign-popup",
  "visitor-rules": "components/display-rules",
  "review-display": "components/outside-reviews",
  "cart-tiers": "components/tier-editor",
  "prize-draw": "components/odds-editor",
  "experiment-result": "components/experiment-verdict",
  "parse-csv": "components/data-viewer",
  "store-color": "components/brand-import",
  "template-text": "components/variable-field",
  theme: "tokens",
  motion: "motion",
  "ui-rules": "ai-agent",
  ...Object.fromEntries(["field", "input", "input-group", "label", "select", "checkbox", "switch", "textarea"].map((n) => [n, "components/form"])),
  ...Object.fromEntries(
    ["alert", "avatar", "chart", "dialog", "dropdown-menu", "kbd", "popover", "progress", "radio-group", "separator", "skeleton", "spinner", "table", "tabs", "tooltip"].map((n) => [n, "components/primitives"])
  ),
}
const docsUrl = (name) => (docsPaths[name] ? `${DOCS}/${docsPaths[name]}` : docsPages.has(name) ? `${DOCS}/components/${name}` : DOCS)

/**
 * Fixed category vocabulary. Every item gets one or two of these in `meta`;
 * the build fails on anything else so the docs index stays consistent.
 */
const CATEGORIES = /** @type {const} */ ([
  "theme", // design tokens
  "primitives", // restyled shadcn/ui building blocks
  "forms", // inputs, controls and form structure
  "layout", // page structure and containers
  "data-display", // tables, lists, metrics, badges
  "charts", // data visualization
  "feedback", // status, alerts, toasts, loading, empty states
  "overlays", // dialogs, sheets, popovers, menus, tooltips
  "navigation", // tabs, view switching, search, toolbars
  "motion", // animation helpers and animated components
  "utilities", // non-visual helpers
  "ai", // material for AI coding agents
])

/**
 * Title, description (at most 15 words, plain English) and 1–2 categories per item.
 * Required for every item: the build fails if one is missing.
 * @type {Record<string, { title?: string, description: string, categories: (typeof CATEGORIES)[number][] }>}
 */
const meta = {
  // Theme, helpers, rules
  theme: { title: "ikas Theme", description: "Light-first neutral theme tokens: surfaces, six-color palette, status colors, radius and elevation. Install first.", categories: ["theme"] },
  utils: { description: "The cn() helper that merges Tailwind class names; used by every component.", categories: ["utilities"] },
  motion: { description: "Shared spring and easing tokens so all animations in the app move the same way.", categories: ["motion", "utilities"] },
  status: { description: "Status tint classes (info, success, warning, danger, neutral) for surfaces, text, icons and actions.", categories: ["utilities", "feedback"] },
  "store-format": { description: "Turkish money and count formatting, plus accent-insensitive search keys for product names.", categories: ["utilities"] },
  "template-text": { description: "Fills {variables} in a message with a record's values, on the client or the server.", categories: ["utilities"] },
  "store-color": { description: "Contrast, readable text color and mixing for hex colors picked by the merchant.", categories: ["utilities"] },
  "parse-csv": { description: "Reads CSV text into rows, on the client or server; reports unclosed quotes.", categories: ["utilities"] },
  "experiment-result": { description: "A/B test verdict from visitors and orders, safe to check daily, on client or server.", categories: ["utilities"] },
  "prize-draw": { description: "Weighted prize draw and trial runs for wheels and scratch cards; draw on the server.", categories: ["utilities"] },
  "cart-tiers": { description: "Works out which cart goal rewards a total has earned, on the client or server.", categories: ["utilities"] },
  "review-display": { description: "Picks, sorts and counts store reviews and masks customer names, on server or client.", categories: ["utilities"] },
  "visitor-rules": { description: "Type and one-sentence summary of storefront display rules, for client, server and script.", categories: ["utilities"] },
  "campaign-content": { description: "Campaign data types, publish checks, countdown and text colors, on the client or server.", categories: ["utilities"] },
  "email-content": { description: "Email data type and the checks to run before saving or sending, client or server.", categories: ["utilities"] },
  "form-answers": { description: "Decides which form questions are asked and checks the customer's answers.", categories: ["utilities"] },
  "sms-length": { description: "Counts how many SMS a text is billed as, with Turkish letters.", categories: ["utilities"] },
  "document-file-names": { description: "Builds safe, unique file names for exported documents from a template.", categories: ["utilities"] },
  "rule-logic": { description: "Checks a record against and/or conditions and writes the rule as a sentence.", categories: ["utilities"] },
  "flow-logic": { description: "Follows a record through a branching flow and lists what is still missing.", categories: ["utilities"] },
  "brand-kit": { description: "Works out the look to use from store, merchant changes and defaults, client or server.", categories: ["utilities"] },
  "schedule-status": { description: "Whether a schedule is planned, live or over, and one sentence about it.", categories: ["utilities"] },
  "ui-rules": { title: "UI Rules for AI agents", description: "ikas-ui.md design rules for AI coding agents; reference it from AGENTS.md or CLAUDE.md.", categories: ["ai"] },

  // Primitives (registry/ui)
  accordion: { description: "Stacked sections that expand one at a time or together, as a list or cards.", categories: ["primitives", "layout"] },
  alert: { description: "Plain inline callout in default or destructive style; use Banner for status messages.", categories: ["primitives", "feedback"] },
  "alert-dialog": { description: "Modal that asks to confirm or cancel an action, with a status-tinted icon.", categories: ["primitives", "overlays"] },
  avatar: { description: "Round user or store image with fallback initials, badge, and stacked groups.", categories: ["primitives", "data-display"] },
  badge: { description: "Small label for statuses (info, success, warning, danger) or counts, with optional dot.", categories: ["primitives", "data-display"] },
  breadcrumb: { description: "Trail of links to the current page; one separator prop restyles the whole trail.", categories: ["primitives", "navigation"] },
  button: { description: "Button in solid, soft, outline, ghost and link variants, any palette color, loading state.", categories: ["primitives", "forms"] },
  "button-group": { description: "Joins buttons, inputs or selects into one connected horizontal or vertical group.", categories: ["primitives", "forms"] },
  card: { description: "Raised surface with header, title, description, action, content and footer slots.", categories: ["primitives", "layout"] },
  chart: { description: "Recharts container, tooltip and legend wired to theme colors; base for the ikas charts.", categories: ["primitives", "charts"] },
  calendar: { description: "Month grid for picking a day, range or several days; Turkish, Monday first.", categories: ["primitives", "forms"] },
  checkbox: { description: "Checkbox for on/off choices in forms and table row selection.", categories: ["primitives", "forms"] },
  combobox: { description: "Searchable select with single or multiple choice, chips and groups; built on Base UI.", categories: ["primitives", "forms"] },
  dialog: { description: "Modal window for focused tasks and confirmations, with header, footer and close button.", categories: ["primitives", "overlays"] },
  drawer: { description: "Panel that slides in from an edge and drags closed; suits mobile actions.", categories: ["primitives", "overlays"] },
  "dropdown-menu": { description: "Menu of actions opened from a button, with groups, checkboxes, radios and submenus.", categories: ["primitives", "overlays"] },
  field: { description: "Form structure: label, description, error and grouping for any input control.", categories: ["primitives", "forms"] },
  input: { description: "Single-line text input styled with the theme's inset field surface.", categories: ["primitives", "forms"] },
  "input-group": { description: "Input or textarea with attached addons: icons, text, prefixes and buttons.", categories: ["primitives", "forms"] },
  kbd: { description: "Shows keyboard keys and shortcuts, alone or grouped.", categories: ["primitives", "data-display"] },
  label: { description: "Accessible text label for form controls.", categories: ["primitives", "forms"] },
  popover: { description: "Floating panel anchored to a trigger for small forms, pickers or extra details.", categories: ["primitives", "overlays"] },
  progress: { description: "Thin horizontal bar showing how far a task has progressed.", categories: ["primitives", "feedback"] },
  questionnaire: { description: "Multi-step form, one question at a time: choices, free text, skip, validation, progress.", categories: ["primitives", "forms"] },
  "radio-group": { description: "Set of radio buttons for picking exactly one option.", categories: ["primitives", "forms"] },
  select: { description: "Dropdown for picking one value from a list, with groups and separators.", categories: ["primitives", "forms"] },
  separator: { description: "Thin horizontal or vertical line that divides content.", categories: ["primitives", "layout"] },
  sheet: { description: "Panel that slides in from a screen edge for side tasks and details.", categories: ["primitives", "overlays"] },
  skeleton: { description: "Placeholder block or wrapper for loading content; pulses or shimmers, set app-wide by a provider.", categories: ["primitives", "feedback"] },
  "use-delayed-loading": { description: "Delays a loading flag and holds it briefly so quick loads never flash.", categories: ["feedback", "utilities"] },
  "island-toast": { description: "Dynamic-island toast stack: pills that open, fold behind each other and swipe away.", categories: ["feedback", "motion"] },
  sonner: { description: "Toaster for short confirmations: status types, surface or soft variant, optional countdown bar.", categories: ["primitives", "feedback"] },
  slider: { description: "Drag to pick a number or a range; SliderField adds the label and value.", categories: ["primitives", "forms"] },
  spinner: { description: "Loading indicator for buttons and pending sections; rotating, dots, bars, pulse and shape variants.", categories: ["primitives", "feedback"] },
  switch: { description: "Toggle switch for settings that turn on or off immediately.", categories: ["primitives", "forms"] },
  table: { description: "Basic table building blocks: header, body, rows, cells, footer and caption.", categories: ["primitives", "data-display"] },
  tabs: { description: "Tab list for switching between views of the same screen, in pill or line style.", categories: ["primitives", "navigation"] },
  textarea: { description: "Multi-line text input that grows with its content.", categories: ["primitives", "forms"] },
  tooltip: { description: "Hint on hover or keyboard focus, with an optional shortcut; neighbours open instantly.", categories: ["primitives", "overlays"] },
  "wheel-picker": { description: "iOS-style picker wheel you drag, flick, scroll or step; groups side by side.", categories: ["forms", "motion"] },

  // Patterns (registry/ikas)
  "action-bar": { description: "Icon toolbar whose labels appear on hover or focus; saves room in dense headers.", categories: ["navigation"] },
  "animated-badge": { title: "Animated Badge", description: "Badge whose icon, label and width animate on status change; loading spin and live pulse.", categories: ["motion", "data-display"] },
  "animated-check": { description: "Self-drawing check icon, plus a copy-to-clipboard button that confirms with it.", categories: ["motion", "forms"] },
  "animated-number": { description: "Number that rolls up or down when its value changes.", categories: ["motion", "data-display"] },
  "area-chart": { description: "Area or line chart over time, with stacking, legend, tooltip and estimated points.", categories: ["charts"] },
  banner: { title: "Banner", description: "Persistent message in info, success, warning or danger, with optional actions and dismiss.", categories: ["feedback"] },
  "bar-chart": { description: "Vertical or horizontal bar chart, grouped or stacked, with hover trace and in-progress bars.", categories: ["charts"] },
  "bar-list": { description: "Ranked list of labels with proportional bars and values, e.g. top products.", categories: ["charts", "data-display"] },
  "chart-card": { description: "Dashboard chart frame with title, headline value, change and a time range switch.", categories: ["charts", "layout"] },
  "chart-kit": { description: "Shared chart parts: colors, fills, legend, tooltip, loading and reveal used by ikas charts.", categories: ["charts", "utilities"] },
  "color-picker": { description: "Color field with saturation area, hue and opacity sliders, formats, eyedropper and saved swatches.", categories: ["forms"] },
  collapse: { description: "Animates content open and closed between zero and full height.", categories: ["motion", "layout"] },
  "confirm-button": { description: "Two-click inline confirm for destructive actions that do not need a dialog.", categories: ["forms", "feedback"] },
  "date-picker": { description: "Outline button that opens a calendar and shows the picked date as dd.MM.yyyy.", categories: ["forms"] },
  "date-wheel-picker": { description: "Day, month and year wheels in one frame, with min and max dates.", categories: ["forms"] },
  "date-range-picker": { description: "Date range picker with presets, two months, and Apply and Clear buttons.", categories: ["forms"] },
  "description-list": { title: "Description List", description: "Label and value pairs for detail pages, side by side or stacked.", categories: ["data-display"] },
  "donut-chart": { description: "Donut chart for part-to-whole data, with the total in the center and a legend.", categories: ["charts"] },
  "empty-state": { title: "Empty State", description: "Explains an empty or failed view and offers the next step or a retry.", categories: ["feedback"] },
  "feature-gate": { title: "Feature Gate", description: "Locks a feature outside the plan with a plan badge, preview and upgrade action.", categories: ["feedback"] },
  "expandable-search": { description: "Search icon that expands into a text input and stays open while filled.", categories: ["forms", "navigation"] },
  launchpad: { title: "Launchpad", description: "First-run setup steps for the app home; the active step opens with its actions.", categories: ["feedback", "layout"] },
  layout: { title: "Layout", description: "Column presets (main-aside, half, third) and numbered SettingsGroup sections for settings screens.", categories: ["layout"] },
  "media-thumb": { description: "Product image for lists and panels, with a neutral area when it is missing.", categories: ["data-display"] },
  "file-upload": { description: "Takes one file by drop or click, with checks, progress, cancel and retry.", categories: ["forms"] },
  "variable-field": { description: "Text field with variables: insert at the caret, highlight, and flag missing values.", categories: ["forms"] },
  "schedule-field": { description: "Start and end date with time, a plain summary sentence and a status badge.", categories: ["forms"] },
  "weekly-hours": { description: "Opening hours by weekday with breaks, copy to other days and a weekly total.", categories: ["forms"] },
  "resource-picker": { description: "Pick products and variants with search, filters and a limit; field, dialog or inline list.", categories: ["forms"] },
  "change-review": { description: "Review old and new values, apply the ticked changes, retry failures and undo.", categories: ["data-display", "feedback"] },
  "confirm-morph": { description: "Dialog footer action that asks, runs and reports its result in place.", categories: ["feedback", "overlays"] },
  "hold-button": { description: "Button that runs an irreversible action only after an unbroken 1.2 second press.", categories: ["feedback", "forms"] },
  "connection-card": { description: "Credentials for an outside service, tested before saving, with retest and disconnect.", categories: ["forms", "data-display"] },
  "activity-timeline": { description: "Log of what happened, when and by whom, grouped by day with repeats counted.", categories: ["data-display"] },
  "record-matcher": { description: "Matches a marketplace's products with the store's, one decision at a time, with undo.", categories: ["data-display", "forms"] },
  "brand-import": { description: "Starts from the store's colors, font and corners, and tracks what the merchant changed.", categories: ["forms", "theme"] },
  "ai-proposal": { description: "Shows an AI text suggestion with its reasons, flagged sentences, versions and undo.", categories: ["ai", "forms"] },
  "first-sync": { description: "First screen after install: store data arriving per source, tasks meanwhile, failed sources with retry.", categories: ["feedback"] },
  "plan-usage": { description: "Usage against the plan limit, what happens at the limit, and switching plans.", categories: ["data-display"] },
  "job-monitor": { description: "Bulk job progress: plan limit before the start, time left, stop, resume, failures by reason.", categories: ["feedback"] },
  "app-status": { description: "Shows whether the app works in the store and the most important fix first.", categories: ["feedback"] },
  "health-check": { description: "Scan score with the issues behind it, their effect and one-click fixes.", categories: ["data-display", "feedback"] },
  "measure-grid": { description: "Size chart edited cell by cell, with spreadsheet paste, cm/inch and suspicious values marked.", categories: ["forms"] },
  "priority-resolver": { description: "Orders overlapping campaigns and shows which one wins for a sample cart, and why.", categories: ["forms", "data-display"] },
  "import-mapper": { description: "Matches columns of an uploaded file to ikas fields, with a first guess and samples.", categories: ["forms"] },
  "data-viewer": { description: "Looks into spreadsheet rows, CSV or XML before importing: search, sort and problem cells.", categories: ["data-display"] },
  "profit-breakdown": { description: "Revenue to net profit: one bar, a cost table, and missing costs called out.", categories: ["data-display", "charts"] },
  "experiment-verdict": { description: "Turns A/B test numbers into a decision and holds back until the result is reliable.", categories: ["data-display", "feedback"] },
  "delivery-capacity": { description: "Daily delivery capacity with bookings, open days and the first day customers can pick.", categories: ["forms", "data-display"] },
  "odds-editor": { description: "Prize weights for wheels and scratch cards, with chances, expected cost and a trial run.", categories: ["forms"] },
  "tier-editor": { description: "Cart goal tiers with rewards and a sample cart that shows what customers earn.", categories: ["forms"] },
  "split-layout": { description: "A queue beside the open record, for work done one item after another.", categories: ["layout"] },
  "board-layout": { description: "Work moving through stages: drag, next-stage arrow, stage menu, limits.", categories: ["layout", "data-display"] },
  "wizard-layout": { description: "One task over a few steps: progress, one card, back and next.", categories: ["layout", "navigation"] },
  "report-layout": { description: "Many reports in one frame: navigation beside content that keeps its place.", categories: ["layout", "charts"] },
  "widget-sketch": { description: "Skeleton drawings of storefront widgets, composed from parts, with a short motion.", categories: ["data-display", "motion"] },
  "gallery-layout": { description: "Start screen of ready designs with group filters, live previews and a blank option.", categories: ["layout"] },
  "settings-layout": { description: "Long settings page with a menu that follows scroll and counts unsaved changes.", categories: ["layout", "forms"] },
  "editor-layout": { description: "Settings beside a sticky live preview, with a switch on narrow widths.", categories: ["layout"] },
  "slide-button": { description: "Runs an irreversible action when a knob is slid to the end and released.", categories: ["feedback", "forms"] },
  "storefront-preview": { description: "Neutral store pages with your widget in place; merchants pick its spot by clicking.", categories: ["layout", "forms"] },
  "outside-reviews": { description: "Reviews from an outside source in a store widget, with connection state and display settings.", categories: ["data-display", "forms"] },
  "display-rules": { description: "Sets when, to whom, how often and where a storefront popup shows, in one sentence.", categories: ["forms"] },
  "campaign-popup": { description: "Draws a storefront popup from campaign data for studios, lists, galleries and approvals.", categories: ["data-display"] },
  "studio-kit": { description: "Shared editor parts: undo history, typing on a design, fit to size, request errors.", categories: ["utilities"] },
  "campaign-studio": { description: "Popup editor: type on the popup itself, everything else in one small dock.", categories: ["forms"] },
  "email-editor": { description: "Write an email on the letter itself, with inbox preview, variables, checks and test sending.", categories: ["forms"] },
  "form-builder": { description: "Builds a product personalisation form with conditional questions and a working live preview.", categories: ["forms"] },
  "version-history": { description: "Shows earlier versions of a design beside the current one and restores them.", categories: ["data-display"] },
  "template-editor": { description: "Edits SMS and e-mail templates with variables, a live preview and SMS count.", categories: ["forms"] },
  "document-designer": { description: "Designs order receipts, packing slips and shipping labels, with an export dialog.", categories: ["layout", "forms"] },
  "rule-builder": { description: "And/or conditions with a plain-sentence summary and a count of matching records.", categories: ["forms"] },
  "run-history": { description: "Who went through an automation, where each one stopped, and a retry.", categories: ["data-display", "feedback"] },
  "flow-canvas": { description: "Automation builder on a canvas: steps, branches, trying a customer, publishing.", categories: ["forms", "data-display"] },
  meter: { description: "Usage against a limit as a bar or ring, with warning and danger states.", categories: ["data-display", "feedback"] },
  "number-stepper": { description: "Number input with minus and plus buttons; click the value to type it.", categories: ["forms"] },
  page: { title: "Page", description: "Screen wrapper with width presets and a PageHeader with back link, badges and actions.", categories: ["layout"] },
  "page-nav": { title: "Page Nav", description: "Second-level section bar under the panel's top bar; links or tabs with sliding underline.", categories: ["navigation", "layout"] },
  "record-table": { title: "Record Table", description: "Table for lists of records with selection, bulk actions, loading, empty, error and pagination.", categories: ["data-display"] },
  "unsaved-bar": { title: "Unsaved Bar", description: "Bar with save and discard that appears while a form has unsaved changes.", categories: ["forms", "feedback"] },
  "script-installer": { description: "Installs, updates and removes the app's storefront script, one row per storefront.", categories: ["forms"] },
  "segmented-control": { description: "Pick one of two to five options, as view tabs or a radio choice.", categories: ["forms", "navigation"] },
  "setting-row": { title: "Setting Row", description: "One setting row: title, description and its control aligned right.", categories: ["forms", "layout"] },
  "progress-bar": { title: "Progress Bar", description: "Progress of a known-size task as a bar or segments, with indeterminate start and status.", categories: ["feedback", "motion"] },
  "step-kit": { description: "Shared step parts: marker shapes, connectors, drawn check and travel timing for steppers.", categories: ["motion", "utilities"] },
  steps: { title: "Steps", description: "Where the user is in an ordered flow: horizontal, vertical or compact, with errors.", categories: ["navigation", "motion"] },
  "swap-text": { title: "Swap Text", description: "Text that changes in place: the new line rises out of a soft blur.", categories: ["motion"] },
  "sortable-stack": { title: "Sortable Stack", description: "Vertical list reordered by drag handle or keyboard, with spring motion and undo.", categories: ["motion", "data-display"] },
  sparkline: { description: "Tiny trend line without axes for stat cards and table cells.", categories: ["charts"] },
  "stat-card": { title: "Stat Card", description: "KPI card: label, value and change against the previous period.", categories: ["data-display"] },
  "theme-switch": { description: "Light and dark toggle with sun-moon icon swap and four page transitions.", categories: ["motion", "theme"] },
  "toggle-section": { description: "Feature section with an on/off switch that reveals its settings when on.", categories: ["forms", "layout"] },
}

const IGNORED_PACKAGES = new Set(["react", "react-dom", "next"])

function packageName(spec) {
  if (spec.startsWith("@")) return spec.split("/").slice(0, 2).join("/")
  return spec.split("/")[0]
}

/**
 * Theme pieces that have no fallback: the `@utility` classes (with their keyframes),
 * the placeholder and island colors, and the theme-switch page transitions. An item
 * that uses one depends on @ikas/theme, so installing it also brings them into apps
 * whose theme predates them.
 */
const THEME_PIECES = [
  ...[...read("registry/theme.css").matchAll(/^@utility ([\w-]+)/gm)].map(([, name]) => new RegExp(`(?<![\\w-])${name}(?![\\w-])`)),
  /(?<![\w-])(?:bg|text|border|fill|stroke)-(?:skeleton|island)(?![\w-])|--(?:skeleton|island)(?![\w-])/,
  /themeTransition|data-theme-transition/,
]

function analyze(file) {
  const source = read(file)
  const dependencies = new Set()
  const registryDependencies = new Set()
  if (THEME_PIECES.some((piece) => piece.test(source))) registryDependencies.add(`${NAMESPACE}/theme`)
  for (const [, spec] of source.matchAll(/(?:from|import)\s+["']([^"'\s]+)["']/g)) {
    if (spec.startsWith("@/lib/")) registryDependencies.add(`${NAMESPACE}/${path.basename(spec)}`)
    else if (spec.startsWith("@/components/ui/") || spec.startsWith("@/components/ikas/") || spec.startsWith("@/hooks/"))
      registryDependencies.add(`${NAMESPACE}/${path.basename(spec)}`)
    else if (!spec.startsWith(".") && !spec.startsWith("@/")) {
      const pkg = packageName(spec)
      if (!IGNORED_PACKAGES.has(pkg)) dependencies.add(pkg)
    }
  }
  return { dependencies: [...dependencies].sort(), registryDependencies: [...registryDependencies].sort() }
}

function titleCase(name) {
  return name.replace(/(^|-)(\w)/g, (_, sep, c) => (sep ? " " : "") + c.toUpperCase())
}

function itemsFrom(dir, type, targetDir) {
  const abs = path.join(root, dir)
  if (!fs.existsSync(abs)) return []
  return fs
    .readdirSync(abs)
    .filter((f) => /\.(tsx?|jsx?)$/.test(f))
    .sort()
    .map((f) => {
      const name = f.replace(/\.\w+$/, "")
      const file = `${dir}/${f}`
      return {
        name,
        type,
        title: meta[name]?.title ?? titleCase(name),
        description: meta[name]?.description,
        categories: meta[name]?.categories,
        docs: docsUrl(name),
        ...analyze(file),
        files: [{ path: file, type, ...(targetDir ? { target: `${targetDir}/${f}` } : {}) }],
      }
    })
}

/** Parses `selector { --a: b; ... }` blocks out of globals.css. */
function cssBlock(css, selector) {
  const start = css.indexOf(`${selector} {`)
  if (start === -1) throw new Error(`Missing ${selector} block in registry/theme.css`)
  const body = css.slice(css.indexOf("{", start) + 1, css.indexOf("\n}", start))
  const vars = {}
  for (const [, key, value] of body.matchAll(/--([\w-]+):\s*([^;]+);/g)) vars[key] = value.trim()
  return vars
}

/**
 * Turns the CSS between the @registry:css markers into the nested object the
 * registry `css` field expects: `{ "@keyframes x": { from: { opacity: "0" } } }`.
 */
function cssToObject(css) {
  let i = 0
  function block() {
    const out = {}
    while (i < css.length) {
      const close = css.indexOf("}", i)
      const open = css.indexOf("{", i)
      const semi = css.indexOf(";", i)
      if (close !== -1 && (open === -1 || close < open) && (semi === -1 || close < semi)) {
        i = close + 1
        return out
      }
      if (open !== -1 && (semi === -1 || open < semi)) {
        const selector = css.slice(i, open).trim().replace(/\s+/g, " ")
        i = open + 1
        out[selector] = { ...(out[selector] ?? {}), ...block() }
      } else if (semi !== -1) {
        const decl = css.slice(i, semi).trim()
        i = semi + 1
        // shadcn expects at-rule declarations as empty objects: { "@apply border-border": {} }
        if (decl.startsWith("@apply ")) {
          out[decl.replace(/\s+/g, " ")] = {}
          continue
        }
        const colon = decl.indexOf(":")
        if (colon > 0) out[decl.slice(0, colon).trim()] = decl.slice(colon + 1).trim().replace(/\s+/g, " ")
      } else break
    }
    return out
  }
  return block()
}

function registryCss(css) {
  const start = css.indexOf("/* @registry:css:start */")
  const end = css.indexOf("/* @registry:css:end */")
  if (start === -1 || end === -1) return {}
  const body = css.slice(start + "/* @registry:css:start */".length, end).replace(/\/\*[\s\S]*?\*\//g, "")
  return cssToObject(body)
}

function themeItem() {
  const css = read("registry/theme.css")
  const theme = cssBlock(css, "@theme inline")
  const light = cssBlock(css, ":root")
  return {
    name: "theme",
    type: "registry:theme",
    title: meta.theme?.title,
    description: meta.theme?.description,
    categories: meta.theme?.categories,
    docs: docsUrl("theme"),
    dependencies: ["shadcn", "tw-animate-css"],
    css: {
      '@import "tw-animate-css"': {},
      '@import "shadcn/tailwind.css"': {},
      ...registryCss(css),
      // The light values again under .light, so a subtree can stay light inside a dark page.
      ".light": Object.fromEntries(Object.entries(light).map(([key, value]) => [`--${key}`, value])),
    },
    cssVars: {
      theme,
      light,
      dark: cssBlock(css, ".dark"),
    },
  }
}

const items = [
  themeItem(),
  ...itemsFrom("registry/lib", "registry:lib", "@lib"),
  ...itemsFrom("registry/ui", "registry:ui"),
  ...itemsFrom("registry/ikas", "registry:component", "@components/ikas"),
  ...itemsFrom("registry/hooks", "registry:hook", "@hooks"),
  {
    name: "ui-rules",
    type: "registry:file",
    title: meta["ui-rules"]?.title,
    description: meta["ui-rules"]?.description,
    categories: meta["ui-rules"]?.categories,
    docs: docsUrl("ui-rules"),
    files: [{ path: "registry/rules/ikas-ui.md", type: "registry:file", target: "~/ikas-ui.md" }],
  },
]

// Every item needs a short description and 1–2 categories from CATEGORIES.
const MAX_DESCRIPTION_WORDS = 15
const problems = []
for (const item of items) {
  const fix = `Add it to \`meta\` in scripts/build-registry.mjs.`
  if (!meta[item.name]) {
    problems.push(`"${item.name}" has no entry in \`meta\` (description and categories). ${fix}`)
    continue
  }
  const words = item.description?.trim().split(/\s+/).filter(Boolean).length ?? 0
  if (!words) problems.push(`"${item.name}" has no description. ${fix}`)
  else if (words > MAX_DESCRIPTION_WORDS)
    problems.push(`"${item.name}" description has ${words} words; keep it to ${MAX_DESCRIPTION_WORDS} in \`meta\`.`)
  const cats = item.categories
  if (!Array.isArray(cats) || cats.length < 1 || cats.length > 2)
    problems.push(`"${item.name}" needs 1–2 categories (got ${JSON.stringify(cats)}). ${fix}`)
  else
    for (const c of cats)
      if (!CATEGORIES.includes(c)) problems.push(`"${item.name}" uses unknown category "${c}". Use one of: ${CATEGORIES.join(", ")}.`)
}
for (const name of Object.keys(meta))
  if (!items.some((i) => i.name === name)) problems.push(`\`meta\` has an entry for "${name}", which is not a registry item. Remove it.`)
if (problems.length) {
  console.error(`build-registry: ${problems.length} problem(s):\n${problems.map((p) => `  - ${p}`).join("\n")}`)
  process.exit(1)
}

// Drop empty arrays/undefined to keep the output tidy.
for (const item of items) {
  for (const key of ["dependencies", "registryDependencies"]) if (item[key]?.length === 0) delete item[key]
  for (const key of ["title", "description", "categories"]) if (item[key] === undefined) delete item[key]
}

const registry = {
  $schema: "https://ui.shadcn.com/schema/registry.json",
  name: "ikas",
  homepage: DOCS,
  items,
}

fs.writeFileSync(path.join(root, "registry.json"), JSON.stringify(registry, null, 2) + "\n")
console.log(`registry.json: ${items.length} items`)
