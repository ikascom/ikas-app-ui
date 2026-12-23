import { existsSync } from "node:fs"
import { fileURLToPath } from "node:url"
import { defineConfig, type Plugin } from "vitest/config"

const root = fileURLToPath(new URL(".", import.meta.url))

/** The `@/` aliases of tsconfig.json: a file is looked for in its folder, then in `archive/`. */
const aliases: Plugin = {
  name: "registry-aliases",
  enforce: "pre",
  resolveId(id) {
    if (!id.startsWith("@/")) return
    const file = id.slice(2).replace(/^components\//, "registry/").replace(/^(lib|hooks|locales)\//, "registry/$1/")
    for (const base of [root, `${root}archive/`])
      for (const end of ["", ".ts", ".tsx", "/index.ts"]) if (/\.\w+$/.test(file + end) && existsSync(base + file + end)) return base + file + end
  },
}

export default defineConfig({
  plugins: [aliases],
  test: { include: ["tests/**/*.test.{ts,tsx}"] },
})
